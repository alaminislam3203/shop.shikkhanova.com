import { getRepo } from '@/server/db/data-source';
import { Help, SupportStatus } from '@/server/entities';
import { NotFound } from '@/server/http/errors';
import { sendMail } from '@/server/mailer/mailer';

export interface CreateHelpInput {
  email: string;
  issue: string;
  status?: SupportStatus;
  priority?: string;
  tags?: string[];
  attachments?: string[];
}

export type UpdateHelpInput = Partial<CreateHelpInput>;

export interface ReplyHelpInput {
  message: string;
  author: string;
}

export async function createHelpTicket(
  dto: CreateHelpInput,
  companyId?: string,
) {
  if (!companyId) throw NotFound('CompanyId is required');
  const repo = await getRepo(Help);
  const entity = repo.create({
    email: dto.email,
    issue: dto.issue,
    status: dto.status ?? SupportStatus.PENDING,
    companyId,
    priority: dto.priority ?? 'medium',
    tags: Array.isArray(dto.tags) ? dto.tags : [],
    attachments: Array.isArray(dto.attachments) ? dto.attachments : [],
  });
  const saved = await repo.save(entity);

  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'ashikurovi2003@gmail.com';
    await sendMail({
      to: adminEmail,
      subject: `New Support Issue from ${saved.email}`,
      html: `<p>Issue from <strong>${saved.email}</strong>:</p><p>${saved.issue}</p><p>Status: ${saved.status} | Ticket ID: ${saved.id}</p>`,
      text: `Issue:\n${saved.issue}\nStatus: ${saved.status}\nTicket ID: ${saved.id}`,
    });
  } catch (e) {
    console.error('Failed to send support email:', e);
  }

  return saved;
}

export async function findAllHelpTickets(companyId?: string) {
  const repo = await getRepo(Help);
  const where = companyId != null ? { companyId } : {};
  return repo.find({ where, order: { id: 'DESC' } });
}

export async function getHelpStats(companyId?: string) {
  const repo = await getRepo(Help);
  const baseWhere = companyId != null ? { companyId } : {};
  const [all, pending, inProgress, resolved] = await Promise.all([
    repo.count({ where: baseWhere }),
    repo.count({ where: { ...baseWhere, status: SupportStatus.PENDING } }),
    repo.count({ where: { ...baseWhere, status: SupportStatus.IN_PROGRESS } }),
    repo.count({ where: { ...baseWhere, status: SupportStatus.RESOLVED } }),
  ]);
  return {
    total: all,
    pending,
    in_progress: inProgress,
    resolved,
    active: pending + inProgress,
  };
}

export async function findOneHelpTicket(id: number, companyId?: string) {
  const repo = await getRepo(Help);
  const where = companyId != null ? { id, companyId } : { id };
  const entity = await repo.findOne({ where });
  if (!entity) throw NotFound(`Help ticket ${id} not found`);
  return entity;
}

export async function updateHelpTicket(
  id: number,
  dto: UpdateHelpInput,
  companyId?: string,
) {
  const repo = await getRepo(Help);
  const entity = await findOneHelpTicket(id, companyId);
  const merged = repo.merge(entity, dto);
  if (companyId != null) merged.companyId = companyId;
  return repo.save(merged);
}

export async function removeHelpTicket(id: number, companyId?: string) {
  const repo = await getRepo(Help);
  const entity = await findOneHelpTicket(id, companyId);
  await repo.softRemove(entity);
  return { success: true };
}

export async function addHelpReply(
  id: number,
  dto: ReplyHelpInput,
  companyId?: string,
) {
  const repo = await getRepo(Help);
  const entity = await findOneHelpTicket(id, companyId);
  const reply = {
    message: dto.message,
    author: dto.author,
    createdAt: new Date().toISOString(),
  };
  const replies = Array.isArray(entity.replies) ? [...entity.replies] : [];
  replies.push(reply);
  entity.replies = replies;
  return repo.save(entity);
}
