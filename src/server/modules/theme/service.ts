import { getRepo } from '@/server/db/data-source';
import { Theme } from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';

export interface CreateThemeInput {
  domainUrl?: string;
}

export type UpdateThemeInput = Partial<CreateThemeInput>;

export async function createTheme(dto: CreateThemeInput): Promise<Theme> {
  const repo = await getRepo(Theme);
  const theme = repo.create(dto);
  return repo.save(theme);
}

export async function findAllThemes(): Promise<Theme[]> {
  const repo = await getRepo(Theme);
  return repo.find({ order: { createdAt: 'DESC' } });
}

export async function findOneTheme(id: number): Promise<Theme> {
  if (!id || Number.isNaN(id)) throw BadRequest('Invalid theme ID');
  const repo = await getRepo(Theme);
  const theme = await repo.findOne({ where: { id } });
  if (!theme) throw NotFound(`Theme with ID ${id} not found`);
  return theme;
}

export async function updateTheme(
  id: number,
  dto: UpdateThemeInput,
): Promise<Theme> {
  const repo = await getRepo(Theme);
  const theme = await findOneTheme(id);
  Object.assign(theme, dto);
  return repo.save(theme);
}

export async function removeTheme(id: number): Promise<void> {
  const repo = await getRepo(Theme);
  const theme = await findOneTheme(id);
  await repo.remove(theme);
}
