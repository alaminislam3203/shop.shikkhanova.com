import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';

/**
 * Local disk storage replacement for multer.diskStorage.
 * Files are written to `<project>/uploads/<subdir>` and served at
 * `/uploads/<subdir>/<file>` (see src/app/api/backend/[...path]/route.ts + next.config rewrite).
 */
export const UPLOAD_ROOT = path.join(process.cwd(), 'uploads');

export interface SavedFile {
  url: string;
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export async function saveUploadedFile(
  file: File,
  subdir = '',
  prefix = 'file',
): Promise<SavedFile> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = path.extname(file.name || '') || '';
  const unique = `${Date.now()}-${crypto.randomInt(1e9)}`;
  const filename = `${prefix}-${unique}${ext}`;
  const dir = path.join(UPLOAD_ROOT, subdir);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, filename), buffer);
  const urlPath = ['/uploads', subdir, filename].filter(Boolean).join('/').replace(/\/+/g, '/');
  return {
    url: urlPath,
    filename,
    originalName: file.name,
    mimetype: file.type,
    size: buffer.length,
    buffer,
  };
}

/** Read a File into memory (multer.memoryStorage replacement). */
export async function readUploadedFile(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  return {
    buffer,
    originalname: file.name,
    mimetype: file.type,
    size: buffer.length,
  };
}

/** Get a single File from form data, or undefined. */
export function getFile(form: FormData, field: string): File | undefined {
  const v = form.get(field);
  return v && typeof v !== 'string' ? (v as File) : undefined;
}

/** Get all Files for a field. */
export function getFiles(form: FormData, field: string): File[] {
  return form.getAll(field).filter((v): v is File => typeof v !== 'string');
}

/** Convert non-file form fields into a plain object (JSON strings are parsed when possible). */
export function formFields(form: FormData): Record<string, any> {
  const out: Record<string, any> = {};
  form.forEach((value, key) => {
    if (typeof value !== 'string') return;
    let v: any = value;
    const t = value.trim();
    if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'))) {
      try { v = JSON.parse(t); } catch { /* keep string */ }
    } else if (t === 'true' || t === 'false') {
      v = t === 'true';
    }
    if (key in out) {
      out[key] = Array.isArray(out[key]) ? [...out[key], v] : [out[key], v];
    } else {
      out[key] = v;
    }
  });
  return out;
}

const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.json': 'application/json',
  '.csv': 'text/csv',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

export async function serveUpload(relPath: string): Promise<Response> {
  const safe = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  const full = path.join(UPLOAD_ROOT, safe);
  if (!full.startsWith(UPLOAD_ROOT)) {
    return new Response('Not found', { status: 404 });
  }
  try {
    const data = await fs.readFile(full);
    const type = MIME[path.extname(full).toLowerCase()] || 'application/octet-stream';
    return new Response(new Uint8Array(data), {
      status: 200,
      headers: {
        'Content-Type': type,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
