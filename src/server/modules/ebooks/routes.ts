import axios from 'axios';
import { HttpError } from '@/server/http/errors';
import type { RouteDef } from '@/server/http/router';
import {
  isBengaliBook,
  isBlockedBook,
  isBlockedQuery,
} from '@/lib/ebookFilter';

const OPEN_LIBRARY_BASE = 'https://openlibrary.org';

function coverUrlFromId(coverId?: number | string, size: 'S' | 'M' | 'L' = 'L'): string {
  if (!coverId) return '/images/demo/book-placeholder.jpg';
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

function normalizeWorkKey(key?: string): string {
  if (!key) return '';
  return key.replace(/^\/works\//, '').trim();
}

export interface OpenLibraryBookItem {
  workId: string;
  title: string;
  authors: string[];
  firstPublishYear?: number;
  coverUrl: string;
  ia?: string;
  hasFulltext: boolean;
  isFreeDownload: boolean;
  readUrl?: string;
  pdfUrl?: string;
  epubUrl?: string;
  subjects: string[];
  languages?: string[];
  isBengali?: boolean;
  editionCount?: number;
}

function mapSearchDoc(doc: any): OpenLibraryBookItem | null {
  const workId = normalizeWorkKey(doc.key);
  if (!workId) return null;
  const iaList = Array.isArray(doc.ia) ? doc.ia : [];
  const ia = iaList[0] ? String(iaList[0]) : undefined;
  const isPublic =
    doc.ebook_access === 'public' || Boolean(doc.public_scan_b && ia);
  const languages = Array.isArray(doc.language) ? doc.language : [];
  const authors = Array.isArray(doc.author_name) ? doc.author_name.slice(0, 3) : [];
  const subjects = Array.isArray(doc.subject) ? doc.subject.slice(0, 8) : [];
  const title = doc.title || 'Untitled Book';

  if (isBlockedBook({ title, subjects })) {
    return null;
  }

  return {
    workId,
    title,
    authors,
    firstPublishYear: doc.first_publish_year,
    coverUrl: coverUrlFromId(doc.cover_i, 'L'),
    ia,
    hasFulltext: Boolean(doc.has_fulltext || ia),
    isFreeDownload: isPublic && Boolean(ia),
    readUrl: ia ? `https://archive.org/details/${encodeURIComponent(ia)}` : `${OPEN_LIBRARY_BASE}/works/${workId}`,
    pdfUrl: isPublic && ia ? `https://archive.org/download/${encodeURIComponent(ia)}/${encodeURIComponent(ia)}.pdf` : undefined,
    epubUrl: isPublic && ia ? `https://archive.org/download/${encodeURIComponent(ia)}/${encodeURIComponent(ia)}.epub` : undefined,
    subjects: subjects.slice(0, 5),
    languages,
    isBengali: isBengaliBook({ title, authors, languages }),
    editionCount: doc.edition_count,
  };
}

function mapSubjectWork(work: any): OpenLibraryBookItem | null {
  const workId = normalizeWorkKey(work.key);
  if (!workId) return null;
  const ia = work.ia ? String(work.ia) : undefined;
  const isPublic = work.availability?.status === 'open' || Boolean(work.has_fulltext && ia);
  const authors = Array.isArray(work.authors)
    ? work.authors.map((a: any) => a?.name).filter(Boolean).slice(0, 3)
    : [];
  const subjects = Array.isArray(work.subject) ? work.subject.slice(0, 8) : [];
  const title = work.title || 'Untitled Book';

  if (isBlockedBook({ title, subjects })) {
    return null;
  }

  return {
    workId,
    title,
    authors,
    firstPublishYear: work.first_publish_year,
    coverUrl: coverUrlFromId(work.cover_id, 'L'),
    ia,
    hasFulltext: Boolean(work.has_fulltext || ia),
    isFreeDownload: isPublic && Boolean(ia),
    readUrl: ia ? `https://archive.org/details/${encodeURIComponent(ia)}` : `${OPEN_LIBRARY_BASE}/works/${workId}`,
    pdfUrl: isPublic && ia ? `https://archive.org/download/${encodeURIComponent(ia)}/${encodeURIComponent(ia)}.pdf` : undefined,
    epubUrl: isPublic && ia ? `https://archive.org/download/${encodeURIComponent(ia)}/${encodeURIComponent(ia)}.epub` : undefined,
    subjects: subjects.slice(0, 5),
    isBengali: isBengaliBook({ title, authors }),
    editionCount: work.edition_count,
  };
}

function sortBengaliFirst(books: OpenLibraryBookItem[]): OpenLibraryBookItem[] {
  return [...books].sort((a, b) => {
    const benDiff = Number(Boolean(b.isBengali)) - Number(Boolean(a.isBengali));
    if (benDiff !== 0) return benDiff;
    const aHasCover = !a.coverUrl.includes('book-placeholder');
    const bHasCover = !b.coverUrl.includes('book-placeholder');
    return Number(bHasCover) - Number(aHasCover);
  });
}

const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/ebooks/openlibrary/search',
    handler: async (ctx) => {
      const q = ctx.query.get('q')?.trim() || '';
      const subject = ctx.query.get('subject')?.trim() || 'bengali';
      const sort = ctx.query.get('sort')?.trim() || '';
      const page = Math.max(1, Number(ctx.query.get('page') || 1));
      const limit = Math.min(40, Math.max(6, Number(ctx.query.get('limit') || 24)));
      const offset = (page - 1) * limit;

      if (isBlockedQuery(q) || isBlockedQuery(subject)) {
        return { total: 0, page, limit, books: [], blocked: true };
      }

      try {
        if (q || subject.toLowerCase() === 'bengali') {
          const searchQuery = q || 'language:ben';
          const isTop = sort === 'top' || (!q && subject.toLowerCase() === 'bengali');
          const res = await axios.get(`${OPEN_LIBRARY_BASE}/search.json`, {
            params: {
              q: searchQuery,
              ...(isTop ? { sort: 'readinglog' } : {}),
              page,
              limit,
              fields:
                'key,title,author_name,first_publish_year,cover_i,ia,has_fulltext,ebook_access,public_scan_b,subject,language,edition_count',
            },
            timeout: 15000,
          });
          const docs = Array.isArray(res.data?.docs) ? res.data.docs : [];
          const books = sortBengaliFirst(
            docs.map(mapSearchDoc).filter((b): b is OpenLibraryBookItem => Boolean(b)),
          );
          return {
            total: Number(res.data?.numFound || books.length),
            page,
            limit,
            books,
          };
        }

        const safeSubject = encodeURIComponent(subject.toLowerCase().replace(/\s+/g, '_'));
        const res = await axios.get(`${OPEN_LIBRARY_BASE}/subjects/${safeSubject}.json`, {
          params: { limit, offset },
          timeout: 15000,
        });
        const works = Array.isArray(res.data?.works) ? res.data.works : [];
        const books = sortBengaliFirst(
          works.map(mapSubjectWork).filter((b): b is OpenLibraryBookItem => Boolean(b)),
        );
        return {
          total: Number(res.data?.work_count || books.length),
          page,
          limit,
          books,
        };
      } catch (err: any) {
        console.error('OpenLibrary search error:', err?.message);
        return { total: 0, page, limit, books: [] };
      }
    },
  },
  {
    method: 'GET',
    path: '/ebooks/openlibrary/work/:workId',
    handler: async (ctx) => {
      const workId = ctx.params.workId?.replace(/^\/works\//, '').trim();
      if (!workId) {
        throw new HttpError(400, 'workId is required');
      }

      try {
        const [workRes, editionsRes] = await Promise.all([
          axios.get(`${OPEN_LIBRARY_BASE}/works/${encodeURIComponent(workId)}.json`, {
            timeout: 15000,
          }),
          axios
            .get(`${OPEN_LIBRARY_BASE}/works/${encodeURIComponent(workId)}/editions.json`, {
              params: { limit: 10 },
              timeout: 15000,
            })
            .catch(() => ({ data: { entries: [] } })),
        ]);

        const work = workRes.data || {};
        const entries = Array.isArray(editionsRes.data?.entries) ? editionsRes.data.entries : [];

        // Resolve author names (top 3)
        const authorRefs = Array.isArray(work.authors) ? work.authors.slice(0, 3) : [];
        const authorNames = await Promise.all(
          authorRefs.map(async (ref: any) => {
            const authorKey = ref?.author?.key;
            if (!authorKey) return null;
            try {
              const aRes = await axios.get(`${OPEN_LIBRARY_BASE}${authorKey}.json`, {
                timeout: 8000,
              });
              return aRes.data?.name || null;
            } catch {
              return null;
            }
          }),
        );

        const editionWithIa = entries.find((e: any) => e?.ocaid) || entries[0];
        const ia = editionWithIa?.ocaid ? String(editionWithIa.ocaid) : undefined;
        const coverId =
          (Array.isArray(work.covers) && work.covers[0]) ||
          (Array.isArray(editionWithIa?.covers) && editionWithIa.covers[0]);

        const rawDesc =
          typeof work.description === 'string'
            ? work.description
            : work.description?.value || '';

        const subjects = Array.isArray(work.subjects) ? work.subjects.slice(0, 12) : [];
        if (
          isBlockedBook({
            title: work.title,
            subtitle: work.subtitle,
            description: rawDesc,
            subjects,
          })
        ) {
          throw new HttpError(404, 'Book not available');
        }

        return {
          workId,
          title: work.title || 'Untitled Book',
          subtitle: work.subtitle || '',
          description: rawDesc,
          authors: authorNames.filter(Boolean),
          subjects: Array.isArray(work.subjects) ? work.subjects.slice(0, 12) : [],
          coverUrl: coverUrlFromId(coverId, 'L'),
          firstPublishDate: work.first_publish_date || editionWithIa?.publish_date || '',
          publishers: Array.isArray(editionWithIa?.publishers)
            ? editionWithIa.publishers.slice(0, 3)
            : [],
          numberOfPages: editionWithIa?.number_of_pages || undefined,
          isbn:
            editionWithIa?.isbn_13?.[0] ||
            editionWithIa?.isbn_10?.[0] ||
            undefined,
          ia,
          embedReaderUrl: ia
            ? `https://archive.org/embed/${encodeURIComponent(ia)}`
            : undefined,
          readUrl: ia
            ? `https://archive.org/details/${encodeURIComponent(ia)}`
            : `${OPEN_LIBRARY_BASE}/works/${encodeURIComponent(workId)}`,
          pdfUrl: ia
            ? `https://archive.org/download/${encodeURIComponent(ia)}/${encodeURIComponent(ia)}.pdf`
            : undefined,
          epubUrl: ia
            ? `https://archive.org/download/${encodeURIComponent(ia)}/${encodeURIComponent(ia)}.epub`
            : undefined,
        };
      } catch (err: any) {
        const status = err?.response?.status || 502;
        throw new HttpError(status, err?.message || 'Failed to load book details');
      }
    },
  },
  {
    method: 'POST',
    path: '/ebooks/ai-summary',
    status: 200,
    handler: async (ctx) => {
      const body = await ctx.body<{
        title?: string;
        authors?: string[];
        description?: string;
        subjects?: string[];
        lang?: 'bn' | 'en';
      }>();

      if (!body.title) {
        throw new HttpError(400, 'Book title is required');
      }

      const apiKey =
        process.env.GROQ_API_KEY ||
        process.env.AIDAILYREPORT ||
        process.env.AINESSAGE ||
        '';
      if (!apiKey) {
        throw new HttpError(503, 'AI summary service is not configured');
      }

      const isBn = body.lang !== 'en';
      const prompt = isBn
        ? `নিচের বইটির একটি সহজ, শিক্ষার্থী-বান্ধব ও তথ্যবহুল সারসংক্ষেপ বাংলায় লিখে দাও (৩টি মূল শিক্ষা/টপিক বুলেট পয়েন্টসহ):\nবইয়ের নাম: ${body.title}\nলেখক: ${(body.authors || []).join(', ') || 'Unknown'}\nবিষয়: ${(body.subjects || []).slice(0, 5).join(', ') || 'General'}\nবিবরণ: ${(body.description || '').slice(0, 800)}`
        : `Write a concise, student-friendly summary and 3 key takeaways in English for this book:\nTitle: ${body.title}\nAuthor: ${(body.authors || []).join(', ') || 'Unknown'}\nSubjects: ${(body.subjects || []).slice(0, 5).join(', ') || 'General'}\nDescription: ${(body.description || '').slice(0, 800)}`;

      const res = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: 'llama-3.1-8b-instant',
          messages: [
            {
              role: 'system',
              content: isBn
                ? 'You are a helpful academic librarian at Shikkha Nova Shop. Respond clearly in natural Bengali.'
                : 'You are a helpful academic librarian at Shikkha Nova Shop. Respond clearly in English.',
            },
            { role: 'user', content: prompt },
          ],
          temperature: 0.5,
          max_tokens: 450,
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 20000,
        },
      );

      const summary = res.data?.choices?.[0]?.message?.content?.trim() || '';
      return { summary };
    },
  },
  {
    method: 'POST',
    path: '/ebooks/request',
    status: 201,
    handler: async (ctx) => {
      const body = await ctx.body<{
        bookTitle?: string;
        authorName?: string;
        requesterName?: string;
        requesterPhone?: string;
      }>();
      if (!body.bookTitle?.trim()) {
        throw new HttpError(400, 'Book title is required');
      }
      return {
        status: 'success',
        message: 'Book request submitted successfully',
        data: {
          bookTitle: body.bookTitle.trim(),
          authorName: body.authorName?.trim() || '',
          createdAt: new Date().toISOString(),
        },
      };
    },
  },
];

export default routes;
