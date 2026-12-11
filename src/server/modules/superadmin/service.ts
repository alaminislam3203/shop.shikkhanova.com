import crypto from 'crypto';
import axios from 'axios';
import { getRepo } from '@/server/db/data-source';
import { SuperAdmin } from '@/server/entities';
import { BadRequest, NotFound, Unauthorized } from '@/server/http/errors';
import { signJwt } from '@/server/auth/jwt';
import { sendMail } from '@/server/mailer/mailer';

export interface CreateSuperadminInput {
  name: string;
  email: string;
  password: string;
  designation?: string;
  photo?: string;
  permissions?: string[];
}

export interface SuperadminLoginInput {
  email: string;
  password: string;
}

function hashSuperadminPassword(password: string, salt: string): string {
  return crypto.createHmac('sha256', salt).update(password).digest('hex');
}

export async function createSuperadmin(dto: CreateSuperadminInput) {
  const repo = await getRepo(SuperAdmin);
  const exists = await repo.findOne({ where: { email: dto.email } });
  if (exists) throw BadRequest('Superadmin with this email already exists');

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashSuperadminPassword(dto.password, salt);

  const entity = repo.create({
    name: dto.name,
    email: dto.email,
    designation: dto.designation || undefined,
    photo: dto.photo || undefined,
    passwordSalt: salt,
    passwordHash: hash,
    permissions: dto.permissions || [],
    role: 'SUPER_ADMIN',
    isActive: true,
  });

  await repo.save(entity);

  if (dto.email) {
    const loginUrl =
      process.env.FRONTEND_URL
        ? `${process.env.FRONTEND_URL.replace(/\/+$/, '')}/admin/login`
        : 'http://localhost:3000/admin/login';
    try {
      await sendMail({
        to: dto.email,
        subject: 'Your Shikkha Nova Shop Super Admin account',
        text: `Your Shikkha Nova Shop Super Admin account is ready.\nEmail: ${dto.email}\nPassword: ${dto.password}\nLogin: ${loginUrl}`,
        html: `<p>Hi <strong>${dto.name}</strong>, your Super Admin account is ready.</p><p>Email: ${dto.email}<br/>Temporary password: ${dto.password}</p><p><a href="${loginUrl}">Go to Login</a></p>`,
      });
    } catch (err) {
      console.error('[SuperadminService] Failed to send credentials email:', err);
    }
  }

  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = entity as any;
  return safe;
}

export async function findAllSuperadmins() {
  const repo = await getRepo(SuperAdmin);
  const list = await repo.find({ order: { id: 'DESC' } });
  return list.map(({ passwordHash: _ph, passwordSalt: _ps, ...safe }: any) => safe);
}

export async function findOneSuperadmin(id: number) {
  const repo = await getRepo(SuperAdmin);
  const entity = await repo.findOne({ where: { id } });
  if (!entity) throw NotFound('Superadmin not found');
  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = entity as any;
  return safe;
}

export async function updateSuperadmin(
  id: number,
  dto: Partial<CreateSuperadminInput>,
) {
  const repo = await getRepo(SuperAdmin);
  const entity = await repo.findOne({ where: { id } });
  if (!entity) throw NotFound('Superadmin not found');

  if (dto.name !== undefined) entity.name = dto.name;
  if (dto.email !== undefined && dto.email !== entity.email) {
    const exists = await repo.findOne({ where: { email: dto.email } });
    if (exists) throw BadRequest('Superadmin with this email already exists');
    entity.email = dto.email;
  }
  if (dto.designation !== undefined) entity.designation = dto.designation;
  if (dto.photo !== undefined) entity.photo = dto.photo;
  if (dto.permissions !== undefined) entity.permissions = dto.permissions;

  if (dto.password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSuperadminPassword(dto.password, salt);
    entity.passwordSalt = salt;
    entity.passwordHash = hash;
  }

  await repo.save(entity);
  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = entity as any;
  return safe;
}

export async function removeSuperadmin(id: number) {
  const repo = await getRepo(SuperAdmin);
  const entity = await repo.findOne({ where: { id } });
  if (!entity) throw NotFound('Superadmin not found');
  await repo.softRemove(entity);
  return { success: true };
}

export async function loginSuperadmin(dto: SuperadminLoginInput) {
  const normalizedEmail = dto.email?.trim().toLowerCase();
  if (!normalizedEmail) throw Unauthorized('Email is required');
  if (!dto.password) throw Unauthorized('Password is required');

  const repo = await getRepo(SuperAdmin);
  const superadmin = await repo
    .createQueryBuilder('superadmin')
    .where('LOWER(superadmin.email) = LOWER(:email)', { email: normalizedEmail })
    .getOne();

  if (!superadmin) throw Unauthorized('Invalid credentials');

  const hash = hashSuperadminPassword(dto.password, superadmin.passwordSalt);
  if (hash !== superadmin.passwordHash) {
    throw Unauthorized('Invalid credentials');
  }
  if (!superadmin.isActive) throw BadRequest('Account is inactive');

  const payload = {
    sub: superadmin.id,
    userId: superadmin.id,
    name: superadmin.name,
    email: superadmin.email,
    designation: superadmin.designation,
    photo: superadmin.photo,
    permissions: superadmin.permissions || [],
    role: superadmin.role,
    isActive: superadmin.isActive,
    createdAt: superadmin.createdAt,
    updatedAt: superadmin.updatedAt,
  };

  const accessToken = signJwt(payload, '24d');
  const refreshToken = signJwt(
    { sub: superadmin.id, userId: superadmin.id },
    '24d',
  );

  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = superadmin as any;
  return { accessToken, refreshToken, user: safe };
}

export async function setupWildcardDomain() {
  const zoneId = process.env.CLOUDFLARE_ZONE_ID ?? null;
  const cloudflareToken = process.env.CLOUDFLARE_API_TOKEN ?? null;
  const railwayToken = process.env.RAILWAY_TOKEN ?? null;
  const railwayProjectId = process.env.RAILWAY_PROJECT_ID ?? null;
  const railwayServiceId = process.env.RAILWAY_SERVICE_ID ?? null;
  const railwayServiceDomain =
    process.env.RAILWAY_SERVICE_DOMAIN ?? process.env.RAILWAY_DOMAIN ?? null;
  const mainDomain = process.env.MAIN_DOMAIN ?? 'shikkhanovashop.com';

  if (
    !zoneId ||
    !cloudflareToken ||
    !railwayToken ||
    !railwayProjectId ||
    !railwayServiceDomain
  ) {
    return {
      success: false,
      errors: [
        'Configure CLOUDFLARE_ZONE_ID, CLOUDFLARE_API_TOKEN, RAILWAY_TOKEN, RAILWAY_PROJECT_ID, RAILWAY_SERVICE_DOMAIN',
      ],
    };
  }

  const errors: string[] = [];
  const result: Record<string, any> = { success: true };

  // Cloudflare wildcard CNAME
  try {
    const baseName = mainDomain.split('.')[0];
    const wildcardName = `*.${baseName}`;
    const listRes = await axios.get(
      `https://api.cloudflare.com/client/v4/zones/${zoneId}/dns_records`,
      {
        headers: { Authorization: `Bearer ${cloudflareToken}` },
        params: { type: 'CNAME' },
      },
    );
    const records = listRes.data?.result ?? [];
    const zoneApex = mainDomain.includes('.')
      ? mainDomain.split('.').slice(-2).join('.')
      : 'innowavecart.app';
    const wildcardFqdn = `${wildcardName}.${zoneApex}`;
    const existing = Array.isArray(records)
      ? records.find((r: any) => r.name === wildcardFqdn)
      : null;

    if (existing) {
      if (existing.content !== railwayServiceDomain) {
        await axios.patch(
          `https://api.cloudflare.com/client/v4/zones/${zoneId}/dns_records/${existing.id}`,
          {
            type: 'CNAME',
            content: railwayServiceDomain,
            ttl: 1,
            proxied: false,
          },
          { headers: { Authorization: `Bearer ${cloudflareToken}` } },
        );
      }
      result.cloudflare = {
        done: true,
        message: 'Wildcard CNAME ready',
        recordId: existing.id,
      };
    } else {
      const createRes = await axios.post(
        `https://api.cloudflare.com/client/v4/zones/${zoneId}/dns_records`,
        {
          type: 'CNAME',
          name: wildcardName,
          content: railwayServiceDomain,
          ttl: 1,
          proxied: false,
        },
        { headers: { Authorization: `Bearer ${cloudflareToken}` } },
      );
      result.cloudflare = {
        done: Boolean(createRes.data?.success),
        message: createRes.data?.success
          ? 'Wildcard CNAME created'
          : createRes.data?.errors?.[0]?.message || 'Cloudflare error',
        recordId: createRes.data?.result?.id,
      };
      if (!createRes.data?.success) {
        errors.push(`Cloudflare: ${result.cloudflare.message}`);
      }
    }
  } catch (err: any) {
    const msg = err?.response?.data?.errors?.[0]?.message || err?.message;
    result.cloudflare = { done: false, message: msg };
    errors.push(`Cloudflare: ${msg}`);
  }

  // Railway wildcard domain
  try {
    const wildcardDomain = `*.${mainDomain}`;
    const variables: Record<string, string> = {
      projectId: railwayProjectId,
      domain: wildcardDomain,
    };
    if (railwayServiceId) variables.serviceId = railwayServiceId;
    const res = await axios.post(
      'https://backboard.railway.app/graphql/v1',
      {
        query: `mutation AddDomain($projectId: String!, $serviceId: String, $domain: String!) { domainCreate(projectId: $projectId, serviceId: $serviceId, domain: $domain) { id domain createdAt } }`,
        variables,
      },
      { headers: { Authorization: `Bearer ${railwayToken}` } },
    );
    const rwErrors = res.data?.errors;
    if (rwErrors?.length) {
      const msg = rwErrors[0]?.message || JSON.stringify(rwErrors);
      if (msg.toLowerCase().includes('already') || msg.toLowerCase().includes('exist')) {
        result.railway = { done: true, message: 'Wildcard domain already in Railway' };
      } else {
        result.railway = { done: false, message: msg };
        errors.push(`Railway: ${msg}`);
      }
    } else {
      result.railway = { done: true, message: 'Wildcard domain added to Railway' };
    }
  } catch (err: any) {
    const msg = err?.response?.data?.errors?.[0]?.message || err?.message;
    result.railway = { done: false, message: msg };
    errors.push(`Railway: ${msg}`);
  }

  result.success = errors.length === 0;
  if (errors.length) result.errors = errors;
  return result;
}
