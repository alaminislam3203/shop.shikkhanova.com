import { getRepo } from '@/server/db/data-source';
import { CreditNote } from '@/server/entities';
import { NotFound } from '@/server/http/errors';

export async function createCreditNote(
  dto: Record<string, any>,
): Promise<CreditNote> {
  const repo = await getRepo(CreditNote);
  const creditNote = repo.create(dto as Partial<CreditNote>);
  return repo.save(creditNote);
}

export async function findAllCreditNotesByCompany(
  companyId: string,
): Promise<CreditNote[]> {
  const repo = await getRepo(CreditNote);
  return repo.find({
    where: { companyId },
    relations: ['customer', 'relatedInvoice'],
    order: { createdAt: 'DESC' },
  });
}

export async function findOneCreditNote(
  id: number,
  companyId: string,
): Promise<CreditNote> {
  const repo = await getRepo(CreditNote);
  const creditNote = await repo.findOne({
    where: { id, companyId },
    relations: ['customer', 'relatedInvoice'],
  });
  if (!creditNote) throw NotFound(`Credit Note with ID ${id} not found`);
  return creditNote;
}

export async function removeCreditNote(
  id: number,
  companyId: string,
): Promise<void> {
  const repo = await getRepo(CreditNote);
  const creditNote = await findOneCreditNote(id, companyId);
  await repo.softRemove(creditNote);
}
