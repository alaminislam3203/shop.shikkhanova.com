import { IsNull } from 'typeorm';
import type { DeepPartial, EntityTarget, FindOptionsWhere } from 'typeorm';
import { getRepo } from '@/server/db/data-source';
import { BadRequest, NotFound } from '@/server/http/errors';

export interface PolicyEntity {
  id: number;
  content: string;
  companyId: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

export interface CreatePolicyInput {
  content: string;
}

export interface UpdatePolicyInput {
  content?: string;
}

/** Validate and pick fields for creating a policy. */
export function parseCreatePolicyInput(
  body: Record<string, unknown>,
): CreatePolicyInput {
  if (typeof body?.content !== 'string' || body.content.length === 0) {
    throw BadRequest('content should not be empty');
  }
  return { content: body.content };
}

/** Validate and pick fields for updating a policy. */
export function parseUpdatePolicyInput(
  body: Record<string, unknown>,
): UpdatePolicyInput {
  if (body?.content === undefined || body?.content === null) {
    return {};
  }
  if (typeof body.content !== 'string' || body.content.length === 0) {
    throw BadRequest('content should not be empty');
  }
  return { content: body.content };
}

/** Create a new policy record for a company. */
export async function createPolicy<T extends PolicyEntity>(
  entityClass: EntityTarget<T>,
  input: CreatePolicyInput,
  companyId: string | undefined,
): Promise<T> {
  if (!companyId) {
    throw NotFound('CompanyId is required');
  }
  const repo = await getRepo(entityClass);
  const entity = repo.create({
    content: input.content,
    companyId,
  } as DeepPartial<T>);
  return repo.save(entity);
}

/** Fetch all policy records for a company ordered newest first. */
export async function findAllPolicies<T extends PolicyEntity>(
  entityClass: EntityTarget<T>,
  companyId: string | undefined,
): Promise<T[]> {
  const repo = await getRepo(entityClass);
  const where: FindOptionsWhere<T> = (
    companyId !== undefined
      ? { companyId, deletedAt: IsNull() }
      : { deletedAt: IsNull() }
  ) as FindOptionsWhere<T>;

  return repo.find({
    where,
    order: { createdAt: 'DESC' } as any,
  });
}

/** Fetch a single policy record by id and optional companyId, or throw 404. */
export async function findOnePolicy<T extends PolicyEntity>(
  entityClass: EntityTarget<T>,
  label: string,
  id: number,
  companyId: string | undefined,
): Promise<T> {
  const repo = await getRepo(entityClass);
  const where: FindOptionsWhere<T> = (
    companyId !== undefined
      ? { id, companyId, deletedAt: IsNull() }
      : { id, deletedAt: IsNull() }
  ) as FindOptionsWhere<T>;

  const entity = await repo.findOne({ where });
  if (!entity) {
    throw NotFound(`${label} ${id} not found`);
  }
  return entity;
}

/** Update an existing policy record. */
export async function updatePolicy<T extends PolicyEntity>(
  entityClass: EntityTarget<T>,
  label: string,
  id: number,
  input: UpdatePolicyInput,
  companyId: string | undefined,
): Promise<T> {
  const repo = await getRepo(entityClass);
  const entity = await findOnePolicy(entityClass, label, id, companyId);
  const merged = repo.merge(entity, input as DeepPartial<T>);
  if (companyId !== undefined) {
    merged.companyId = companyId;
  }
  return repo.save(merged);
}

/** Soft-delete a policy record. */
export async function removePolicy<T extends PolicyEntity>(
  entityClass: EntityTarget<T>,
  label: string,
  id: number,
  companyId: string | undefined,
): Promise<{ success: boolean }> {
  const repo = await getRepo(entityClass);
  const entity = await findOnePolicy(entityClass, label, id, companyId);
  await repo.softRemove(entity);
  return { success: true };
}
