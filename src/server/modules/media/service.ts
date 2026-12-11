import * as fs from 'fs';
import * as path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import { getRepo } from '@/server/db/data-source';
import { MediaEntity } from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';

export interface CreateMediaInput {
  title?: string;
  type?: string;
  size?: string;
  url: string;
  filename?: string;
}

export type UpdateMediaInput = Partial<CreateMediaInput>;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function createMedia(
  dto: CreateMediaInput,
  companyId: string,
): Promise<MediaEntity> {
  if (!companyId) throw BadRequest('CompanyId is required');
  const repo = await getRepo(MediaEntity);
  const media = repo.create({ ...dto, companyId });
  return repo.save(media);
}

export async function uploadMediaFile(
  file: {
    buffer: Buffer;
    originalname: string;
    mimetype: string;
    size: number;
  },
  companyId: string,
): Promise<MediaEntity> {
  const effectiveCompanyId = companyId || 'superadmin';
  if (!file) throw BadRequest('File is required');

  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
  ];
  if (!allowedMimeTypes.includes(file.mimetype)) {
    throw BadRequest('Invalid file type. Allowed: JPG, PNG, WEBP, GIF');
  }

  const maxSize = 20 * 1024 * 1024;
  if (file.size > maxSize) {
    throw BadRequest('File size must be less than 20MB');
  }

  const mimeToExt: Record<string, string> = {
    'image/jpeg': 'JPG',
    'image/jpg': 'JPG',
    'image/png': 'PNG',
    'image/webp': 'WEBP',
    'image/gif': 'GIF',
  };
  const type = mimeToExt[file.mimetype];
  const ext = path.extname(file.originalname) || `.${type.toLowerCase()}`;
  const rawName = path.basename(file.originalname, ext);
  const title =
    rawName.replace(/[^a-zA-Z0-9-_]/g, '_') || `image_${Date.now()}`;
  const size = formatFileSize(file.size);

  let cdnUrl: string | undefined;
  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    try {
      const result = await new Promise<any>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'shikkha-nova-shop', resource_type: 'image' },
          (error, res) => {
            if (error) reject(error);
            else resolve(res);
          },
        );
        stream.end(file.buffer);
      });
      cdnUrl = result.secure_url;
    } catch (error) {
      console.warn(
        '[MediaService] Cloudinary CDN upload failed, falling back to local storage:',
        error,
      );
    }
  }

  if (!cdnUrl) {
    try {
      const uploadsDir = path.join(process.cwd(), 'uploads', 'media');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      const fileName = `${Date.now()}_${title}${ext}`;
      const filePath = path.join(uploadsDir, fileName);
      fs.writeFileSync(filePath, file.buffer);
      cdnUrl = `/uploads/media/${fileName}`;
    } catch (err) {
      console.error('[MediaService] Local file upload failed:', err);
      throw BadRequest('Failed to upload image to disk or CDN');
    }
  }

  const repo = await getRepo(MediaEntity);
  const media = repo.create({
    title,
    type,
    size,
    url: cdnUrl,
    companyId: effectiveCompanyId,
    filename: file.originalname,
  });

  return repo.save(media);
}

export async function findAllMedia(
  companyId: string,
  options?: {
    search?: string;
    sortBy?: 'newest' | 'name' | 'size' | 'date';
    page?: number;
    limit?: number;
  },
): Promise<{
  data: MediaEntity[];
  total: number;
  page: number;
  totalPages: number;
}> {
  if (!companyId) throw BadRequest('CompanyId is required');
  const repo = await getRepo(MediaEntity);

  const page = options?.page ?? 1;
  const limit = Math.min(options?.limit ?? 24, 100);
  const skip = (page - 1) * limit;

  const queryBuilder = repo
    .createQueryBuilder('media')
    .where('media.companyId = :companyId', { companyId });

  if (options?.search?.trim()) {
    queryBuilder.andWhere(
      '(media.title ILIKE :search OR media.type ILIKE :search)',
      { search: `%${options.search.trim()}%` },
    );
  }

  const sortBy = options?.sortBy ?? 'newest';
  switch (sortBy) {
    case 'name':
      queryBuilder.orderBy('media.title', 'ASC');
      break;
    case 'size':
      queryBuilder.orderBy('media.size', 'DESC');
      break;
    case 'date':
      queryBuilder.orderBy('media.createdAt', 'ASC');
      break;
    default:
      queryBuilder.orderBy('media.createdAt', 'DESC');
  }

  const [data, total] = await queryBuilder.skip(skip).take(limit).getManyAndCount();
  const totalPages = Math.ceil(total / limit);

  return { data, total, page, totalPages };
}

export async function findOneMedia(
  id: number,
  companyId: string,
): Promise<MediaEntity | null> {
  const repo = await getRepo(MediaEntity);
  return repo.findOne({ where: { id, companyId } });
}

export async function updateMedia(
  id: number,
  dto: UpdateMediaInput,
  companyId: string,
): Promise<MediaEntity> {
  const repo = await getRepo(MediaEntity);
  const media = await findOneMedia(id, companyId);
  if (!media) throw NotFound('Media not found');
  Object.assign(media, dto);
  return repo.save(media);
}

export async function removeMedia(id: number, companyId: string): Promise<void> {
  const repo = await getRepo(MediaEntity);
  const media = await findOneMedia(id, companyId);
  if (!media) throw NotFound('Media not found');

  if (media.filename) {
    const uploadsDir = path.join(process.cwd(), 'uploads', 'media');
    const filePath = path.join(uploadsDir, media.filename);
    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (err) {
      console.warn('Failed to delete file from disk:', err);
    }
  }

  await repo.delete(id);
}
