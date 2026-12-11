import { getRepo } from '@/server/db/data-source';
import { Setting } from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';

export interface CreateSettingInput {
  companyName: string;
  logo?: string;
  email: string;
  phone?: string;
  location?: string;
  companyId?: string;
}

export type UpdateSettingInput = Partial<CreateSettingInput>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateStringField(
  value: unknown,
  field: string,
  maxLength: number,
  required: boolean,
): string | undefined {
  if (value === undefined || value === null) {
    if (required) {
      throw BadRequest(`${field} must be a string`);
    }
    return undefined;
  }
  if (typeof value !== 'string') {
    throw BadRequest(`${field} must be a string`);
  }
  if (value.length > maxLength) {
    throw BadRequest(
      `${field} must be shorter than or equal to ${maxLength} characters`,
    );
  }
  return value;
}

function validateEmailField(
  value: unknown,
  required: boolean,
): string | undefined {
  if (value === undefined || value === null) {
    if (required) {
      throw BadRequest('email must be an email');
    }
    return undefined;
  }
  if (typeof value !== 'string' || !EMAIL_REGEX.test(value)) {
    throw BadRequest('email must be an email');
  }
  if (value.length > 150) {
    throw BadRequest(
      'email must be shorter than or equal to 150 characters',
    );
  }
  return value;
}

/** Validate and pick whitelisted fields for creating a setting. */
export function parseCreateSettingInput(
  body: Record<string, unknown>,
): CreateSettingInput {
  const companyName = validateStringField(
    body?.companyName,
    'companyName',
    150,
    true,
  )!;
  const email = validateEmailField(body?.email, true)!;
  const logo = validateStringField(body?.logo, 'logo', 255, false);
  const phone = validateStringField(body?.phone, 'phone', 50, false);
  const location = validateStringField(body?.location, 'location', 255, false);

  return {
    companyName,
    email,
    ...(logo !== undefined ? { logo } : {}),
    ...(phone !== undefined ? { phone } : {}),
    ...(location !== undefined ? { location } : {}),
  };
}

/** Validate and pick whitelisted fields for updating a setting. */
export function parseUpdateSettingInput(
  body: Record<string, unknown>,
): UpdateSettingInput {
  const out: UpdateSettingInput = {};

  if (body?.companyName !== undefined) {
    const companyName = validateStringField(
      body.companyName,
      'companyName',
      150,
      true,
    );
    if (companyName !== undefined) out.companyName = companyName;
  }
  if (body?.email !== undefined) {
    const email = validateEmailField(body.email, true);
    if (email !== undefined) out.email = email;
  }
  if (body?.logo !== undefined && body.logo !== null) {
    const logo = validateStringField(body.logo, 'logo', 255, false);
    if (logo !== undefined) out.logo = logo;
  }
  if (body?.phone !== undefined && body.phone !== null) {
    const phone = validateStringField(body.phone, 'phone', 50, false);
    if (phone !== undefined) out.phone = phone;
  }
  if (body?.location !== undefined && body.location !== null) {
    const location = validateStringField(body.location, 'location', 255, false);
    if (location !== undefined) out.location = location;
  }

  return out;
}

/** Create a new setting record. */
export async function createSetting(
  input: CreateSettingInput,
  fallbackCompanyId?: string,
): Promise<Setting> {
  const settingRepo = await getRepo(Setting);
  const companyId = input.companyId || fallbackCompanyId;
  const entity = settingRepo.create({
    ...input,
    ...(companyId ? { companyId } : {}),
  });
  return settingRepo.save(entity);
}

/** Fetch all settings. */
export async function findAllSettings(): Promise<Setting[]> {
  const settingRepo = await getRepo(Setting);
  return settingRepo.find();
}

/** Fetch a single setting by id or throw 404. */
export async function findOneSetting(id: number): Promise<Setting> {
  const settingRepo = await getRepo(Setting);
  const entity = await settingRepo.findOne({ where: { id } });
  if (!entity) {
    throw NotFound(`Setting ${id} not found`);
  }
  return entity;
}

/** Update an existing setting by id. */
export async function updateSetting(
  id: number,
  input: UpdateSettingInput,
): Promise<Setting> {
  const settingRepo = await getRepo(Setting);
  const entity = await findOneSetting(id);
  const merged = settingRepo.merge(entity, input);
  return settingRepo.save(merged);
}

/** Soft-delete a setting by id. */
export async function removeSetting(id: number): Promise<{ success: boolean }> {
  const settingRepo = await getRepo(Setting);
  const entity = await findOneSetting(id);
  await settingRepo.softRemove(entity);
  return { success: true };
}
