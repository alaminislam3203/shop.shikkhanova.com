export interface SavedEbookItem {
  workId: string;
  title: string;
  authors: string[];
  coverUrl: string;
  isFreeDownload?: boolean;
  pdfUrl?: string;
  readUrl?: string;
  savedAt: string;
}

const STORAGE_KEY = 'shikkhanova_saved_ebooks_list';
const LEGACY_KEY = 'shikkhanova_saved_ebooks';
export const SAVED_EBOOKS_EVENT = 'shikkhanova-saved-ebooks-changed';

export function getSavedEbooks(): SavedEbookItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export function isEbookSaved(workId: string): boolean {
  return getSavedEbooks().some((b) => b.workId === workId);
}

function persistSavedEbooks(list: SavedEbookItem[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    window.localStorage.setItem(
      LEGACY_KEY,
      JSON.stringify(list.map((b) => b.workId)),
    );
    window.dispatchEvent(new CustomEvent(SAVED_EBOOKS_EVENT));
  } catch {}
}

export function toggleSavedEbook(
  book: Omit<SavedEbookItem, 'savedAt'>,
): { saved: boolean; list: SavedEbookItem[] } {
  const current = getSavedEbooks();
  const exists = current.some((b) => b.workId === book.workId);
  const next = exists
    ? current.filter((b) => b.workId !== book.workId)
    : [{ ...book, savedAt: new Date().toISOString() }, ...current];
  persistSavedEbooks(next);
  return { saved: !exists, list: next };
}

export function removeSavedEbook(workId: string): SavedEbookItem[] {
  const next = getSavedEbooks().filter((b) => b.workId !== workId);
  persistSavedEbooks(next);
  return next;
}
