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
  isWikisource?: boolean;
  readHref?: string;
  editionCount?: number;
}

async function resolveAuthorPortrait(authorBn?: string, authorEn?: string): Promise<string> {
  const cached = [...(cachedAllAuthors || []), ...(cachedPopularAuthors || [])].find(
    (a) =>
      (authorBn && a.nameBn === authorBn) ||
      (authorEn && a.nameEn.toLowerCase() === authorEn.toLowerCase()),
  );
  if (cached?.imageUrl) return cached.imageUrl;

  const target = (authorBn || '').trim().replace(/\s+/g, '_');
  if (!target) return '';
  try {
    const res = await axios.get(
      `https://bn.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(target)}`,
      {
        headers: { 'User-Agent': 'ShikkhaNovaShop/1.0 (https://shop.shikkhanova.com)' },
        timeout: 4000,
      },
    );
    return res.data?.thumbnail?.source || '';
  } catch {
    return '';
  }
}

async function fetchWikisourceAsBooks(
  query: string,
  fallbackAuthor: string,
  limit: number = 12,
  coverImageUrl: string = '',
): Promise<OpenLibraryBookItem[]> {
  if (!query.trim() || isBlockedQuery(query) || !coverImageUrl) return [];
  try {
    const res = await axios.get('https://bn.wikisource.org/w/api.php', {
      params: {
        action: 'query',
        list: 'search',
        srsearch: query,
        srnamespace: 0,
        srlimit: limit,
        format: 'json',
      },
      headers: {
        'User-Agent': 'ShikkhaNovaShop/1.0 (https://shop.shikkhanova.com)',
      },
      timeout: 8000,
    });
    const list = Array.isArray(res.data?.query?.search) ? res.data.query.search : [];
    return list
      .filter((item: any) => !isBlockedBook({ title: item.title, description: item.snippet }))
      .map((item: any) => {
        const title = String(item.title || '').trim();
        return {
          workId: `ws:${title}`,
          title,
          authors: fallbackAuthor ? [fallbackAuthor] : ['বাংলা সাহিত্য'],
          coverUrl: coverImageUrl,
          hasFulltext: true,
          isFreeDownload: false,
          isBengali: true,
          isWikisource: true,
          readHref: `/ebooks/read?title=${encodeURIComponent(title)}`,
          readUrl: `/ebooks/read?title=${encodeURIComponent(title)}`,
          subjects: ['Bengali Literature'],
        };
      });
  } catch {
    return [];
  }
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
      const author = ctx.query.get('author')?.trim() || '';
      const authorBn = ctx.query.get('authorBn')?.trim() || '';
      const subject = ctx.query.get('subject')?.trim() || 'bengali';
      const sort = ctx.query.get('sort')?.trim() || '';
      const page = Math.max(1, Number(ctx.query.get('page') || 1));
      const limit = Math.min(40, Math.max(6, Number(ctx.query.get('limit') || 24)));
      const offset = (page - 1) * limit;

      if (isBlockedQuery(q) || isBlockedQuery(author) || isBlockedQuery(subject)) {
        return { total: 0, page, limit, books: [], blocked: true };
      }

      try {
        if (q || author || subject.toLowerCase() === 'bengali') {
          const isExplicitSearch = Boolean(q);
          const searchQuery = author
            ? `author:"${author}" language:ben`
            : q || 'language:ben';
          const isTop = sort === 'top' || (!q && !author && subject.toLowerCase() === 'bengali');
          const shouldIncludeWikisource =
            page === 1 &&
            (Boolean(authorBn) || /[\u0980-\u09FF]/.test(q));

          const wsQuery = authorBn || q;
          const wsCoverUrl = shouldIncludeWikisource
            ? await resolveAuthorPortrait(authorBn || 'রবীন্দ্রনাথ ঠাকুর', author)
            : '';

          const [res, wsBooks] = await Promise.all([
            axios.get(`${OPEN_LIBRARY_BASE}/search.json`, {
              params: {
                q: searchQuery,
                ...(isTop ? { sort: 'readinglog' } : {}),
                page,
                limit: Math.min(40, limit * 2),
                fields:
                  'key,title,author_name,first_publish_year,cover_i,ia,has_fulltext,ebook_access,public_scan_b,subject,language,edition_count',
              },
              timeout: 15000,
            }),
            shouldIncludeWikisource && wsCoverUrl
              ? fetchWikisourceAsBooks(wsQuery, authorBn || author, 10, wsCoverUrl)
              : Promise.resolve([]),
          ]);

          const docs = Array.isArray(res.data?.docs) ? res.data.docs : [];
          const olBooks = sortBengaliFirst(
            docs
              .map(mapSearchDoc)
              .filter((b): b is OpenLibraryBookItem => Boolean(b))
              // Always require a real cover photo
              .filter((b) => !b.coverUrl.includes('book-placeholder'))
              // Without explicit search query, only allow Bengali books
              .filter((b) => (isExplicitSearch ? true : Boolean(b.isBengali))),
          );
          const books = [...wsBooks, ...olBooks].slice(0, limit);
          return {
            total: Number(res.data?.numFound || 0) + wsBooks.length,
            page,
            limit,
            books,
          };
        }

        const safeSubject = encodeURIComponent(subject.toLowerCase().replace(/\s+/g, '_'));
        const res = await axios.get(`${OPEN_LIBRARY_BASE}/subjects/${safeSubject}.json`, {
          params: { limit: Math.min(40, limit * 2), offset },
          timeout: 15000,
        });
        const works = Array.isArray(res.data?.works) ? res.data.works : [];
        const books = sortBengaliFirst(
          works
            .map(mapSubjectWork)
            .filter((b): b is OpenLibraryBookItem => Boolean(b))
            .filter((b) => !b.coverUrl.includes('book-placeholder'))
            .filter((b) => Boolean(b.isBengali)),
        ).slice(0, limit);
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
  {
    method: 'GET',
    path: '/ebooks/authors',
    handler: async (ctx) => {
      const showAll = ctx.query.get('all') === 'true';

      if (!showAll && cachedPopularAuthors && Date.now() - cachedAuthorsAt < 6 * 60 * 60 * 1000) {
        return { authors: cachedPopularAuthors };
      }
      if (showAll && cachedAllAuthors && Date.now() - cachedAllAuthorsAt < 6 * 60 * 60 * 1000) {
        return { authors: cachedAllAuthors };
      }

      const sourceList = showAll
        ? [...POPULAR_BENGALI_AUTHORS, ...EXTRA_BENGALI_AND_CLASSIC_AUTHORS]
        : POPULAR_BENGALI_AUTHORS;

      // Batch requests in chunks of 12 to avoid upstream rate limits
      const authors: Array<{
        id: string;
        nameBn: string;
        nameEn: string;
        imageUrl: string;
        bookCount: number;
      }> = [];

      const BATCH_SIZE = 12;
      for (let i = 0; i < sourceList.length; i += BATCH_SIZE) {
        const chunk = sourceList.slice(i, i + BATCH_SIZE);
        const batchResults = await Promise.all(
          chunk.map(async (item) => {
            let imageUrl = '';
            let bookCount = 0;
            try {
              const [bnWikiRes, countRes] = await Promise.all([
                axios
                  .get(
                    `https://bn.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(item.wikiBn)}`,
                    {
                      headers: { 'User-Agent': 'ShikkhaNovaShop/1.0 (https://shop.shikkhanova.com)' },
                      timeout: 5000,
                    },
                  )
                  .catch(() => null),
                showAll
                  ? axios
                      .get(`${OPEN_LIBRARY_BASE}/search.json`, {
                        params: { author: item.nameEn, limit: 1, fields: 'key' },
                        timeout: 5000,
                      })
                      .catch(() => null)
                  : Promise.resolve(null),
              ]);
              imageUrl = bnWikiRes?.data?.thumbnail?.source || '';
              if (!imageUrl) {
                const enWikiRes = await axios
                  .get(
                    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(item.nameEn.replace(/\s+/g, '_'))}`,
                    {
                      headers: { 'User-Agent': 'ShikkhaNovaShop/1.0 (https://shop.shikkhanova.com)' },
                      timeout: 5000,
                    },
                  )
                  .catch(() => null);
                imageUrl = enWikiRes?.data?.thumbnail?.source || '';
              }
              bookCount = Number(countRes?.data?.numFound || 0);
            } catch {
              imageUrl = '';
            }
            return {
              id: item.id,
              nameBn: item.nameBn,
              nameEn: item.nameEn,
              imageUrl,
              bookCount,
            };
          }),
        );
        authors.push(...batchResults);
      }

      if (showAll) {
        cachedAllAuthors = authors;
        cachedAllAuthorsAt = Date.now();
      } else {
        cachedPopularAuthors = authors;
        cachedAuthorsAt = Date.now();
      }
      return { authors };
    },
  },
  {
    method: 'GET',
    path: '/ebooks/wikisource/search',
    handler: async (ctx) => {
      const q = ctx.query.get('q')?.trim() || '';
      const limit = Math.min(30, Math.max(6, Number(ctx.query.get('limit') || 18)));

      if (isBlockedQuery(q)) {
        return { total: 0, books: [], blocked: true };
      }

      const searchTerm = q || 'রবীন্দ্রনাথ ঠাকুর OR কাজী নজরুল ইসলাম OR শরৎচন্দ্র চট্টোপাধ্যায়';
      try {
        const res = await axios.get('https://bn.wikisource.org/w/api.php', {
          params: {
            action: 'query',
            list: 'search',
            srsearch: searchTerm,
            srnamespace: 0,
            srlimit: limit,
            format: 'json',
          },
          headers: {
            'User-Agent': 'ShikkhaNovaShop/1.0 (https://shop.shikkhanova.com)',
          },
          timeout: 12000,
        });

        const list = Array.isArray(res.data?.query?.search)
          ? res.data.query.search
          : [];
        const books = list
          .filter((item: any) => !isBlockedBook({ title: item.title, description: item.snippet }))
          .map((item: any) => ({
            pageId: item.pageid,
            title: String(item.title || ''),
            snippet: String(item.snippet || '').replace(/<[^>]+>/g, ''),
            wordcount: Number(item.wordcount || 0),
          }));

        return {
          total: Number(res.data?.query?.searchinfo?.totalhits || books.length),
          books,
        };
      } catch (err: any) {
        console.error('Wikisource search error:', err?.message);
        return { total: 0, books: [] };
      }
    },
  },
  {
    method: 'GET',
    path: '/ebooks/wikisource/page',
    handler: async (ctx) => {
      const title = ctx.query.get('title')?.trim();
      if (!title) {
        throw new HttpError(400, 'title is required');
      }
      if (isBlockedQuery(title)) {
        throw new HttpError(404, 'Content not available');
      }

      try {
        const res = await axios.get('https://bn.wikisource.org/w/api.php', {
          params: {
            action: 'parse',
            page: title,
            prop: 'text|displaytitle|links|sections',
            redirects: 1,
            disableeditsection: 1,
            format: 'json',
          },
          headers: {
            'User-Agent': 'ShikkhaNovaShop/1.0 (https://shop.shikkhanova.com)',
          },
          timeout: 15000,
        });

        const parsed = res.data?.parse;
        if (!parsed) {
          throw new HttpError(404, 'Page not found');
        }

        let html = String(parsed.text?.['*'] || '');
        // Strip MediaWiki edit/nav/metadata clutter for a clean blog-like reading experience
        html = html
          .replace(/<div[^>]*class="[^"]*(?:ws-noexport|noprint|headerContainer|subpage-header|navbox|catlinks)[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '')
          .replace(/<table[^>]*class="[^"]*(?:ws-noexport|noprint|metadata|ambox|navbox)[^"]*"[^>]*>[\s\S]*?<\/table>/gi, '')
          .replace(/<span[^>]*class="mw-editsection"[^>]*>[\s\S]*?<\/span>/gi, '')
          // Rewrite internal Wikisource links to our in-site reader
          .replace(/href="\/wiki\/([^"#]+)(#[^"]*)?"/gi, (_m, p1) => {
            const decoded = decodeURIComponent(p1).replace(/_/g, ' ');
            return `href="/ebooks/read?title=${encodeURIComponent(decoded)}"`;
          });

        const rawLinks = Array.isArray(parsed.links) ? parsed.links : [];
        const basePrefix = `${parsed.title}/`;
        const chapters = rawLinks
          .filter(
            (l: any) =>
              l.ns === 0 &&
              l.exists !== undefined &&
              String(l['*'] || '').startsWith(basePrefix),
          )
          .map((l: any) => String(l['*']))
          .slice(0, 60);

        return {
          title: String(parsed.title || title),
          displayTitle: String(parsed.displaytitle || parsed.title || title).replace(/<[^>]+>/g, ''),
          html,
          chapters,
        };
      } catch (err: any) {
        if (err instanceof HttpError) throw err;
        throw new HttpError(502, err?.message || 'Failed to load Wikisource page');
      }
    },
  },
];

const POPULAR_BENGALI_AUTHORS = [
  { id: 'rabindranath', nameBn: 'রবীন্দ্রনাথ ঠাকুর', nameEn: 'Rabindranath Tagore', wikiBn: 'রবীন্দ্রনাথ_ঠাকুর' },
  { id: 'nazrul', nameBn: 'কাজী নজরুল ইসলাম', nameEn: 'Kazi Nazrul Islam', wikiBn: 'কাজী_নজরুল_ইসলাম' },
  { id: 'humayun-ahmed', nameBn: 'হুমায়ূন আহমেদ', nameEn: 'Humayun Ahmed', wikiBn: 'হুমায়ূন_আহমেদ' },
  { id: 'satyajit-ray', nameBn: 'সত্যজিৎ রায়', nameEn: 'Satyajit Ray', wikiBn: 'সত্যজিৎ_রায়' },
  { id: 'manik', nameBn: 'মানিক বন্দ্যোপাধ্যায়', nameEn: 'Manik Bandopadhyay', wikiBn: 'মানিক_বন্দ্যোপাধ্যায়' },
  { id: 'bibhutibhushan', nameBn: 'বিভূতিভূষণ বন্দ্যোপাধ্যায়', nameEn: 'Bibhutibhushan Bandyopadhyay', wikiBn: 'বিভূতিভূষণ_বন্দ্যোপাধ্যায়' },
  { id: 'zahir-raihan', nameBn: 'জহির রায়হান', nameEn: 'Zahir Raihan', wikiBn: 'জহির_রায়হান' },
  { id: 'ahmed-sofa', nameBn: 'আহমদ ছফা', nameEn: 'Ahmed Sofa', wikiBn: 'আহমদ_ছফা' },
  { id: 'mujtaba-ali', nameBn: 'সৈয়দ মুজতবা আলী', nameEn: 'Syed Mujtaba Ali', wikiBn: 'সৈয়দ_মুজতবা_আলী' },
  { id: 'shamsul-haq', nameBn: 'সৈয়দ শামসুল হক', nameEn: 'Syed Shamsul Haq', wikiBn: 'সৈয়দ_শামসুল_হক' },
  { id: 'humayun-azad', nameBn: 'হুমায়ূন আজাদ', nameEn: 'Humayun Azad', wikiBn: 'হুমায়ূন_আজাদ' },
  { id: 'samaresh', nameBn: 'সমরেশ মজুমদার', nameEn: 'Samaresh Majumdar', wikiBn: 'সমরেশ_মজুমদার' },
  { id: 'sunil', nameBn: 'সুনীল গঙ্গোপাধ্যায়', nameEn: 'Sunil Gangopadhyay', wikiBn: 'সুনীল_গঙ্গোপাধ্যায়' },
  { id: 'imdadul-haq', nameBn: 'ইমদাদুল হক মিলন', nameEn: 'Imdadul Haq Milan', wikiBn: 'ইমদাদুল_হক_মিলন' },
  { id: 'zafar-iqbal', nameBn: 'মুহম্মদ জাফর ইকবাল', nameEn: 'Muhammed Zafar Iqbal', wikiBn: 'মুহম্মদ_জাফর_ইকবাল' },
  { id: 'shirshendu', nameBn: 'শীর্ষেন্দু মুখোপাধ্যায়', nameEn: 'Shirshendu Mukhopadhyay', wikiBn: 'শীর্ষেন্দু_মুখোপাধ্যায়' },
];

const EXTRA_BENGALI_AND_CLASSIC_AUTHORS = [
  { id: 'atin', nameBn: 'অতীন বন্দ্যোপাধ্যায়', nameEn: 'Atin Bandyopadhyay', wikiBn: 'অতীন_বন্দ্যোপাধ্যায়' },
  { id: 'atul-sur', nameBn: 'অতুল সুর', nameEn: 'Atul Sur', wikiBn: 'অতুল_সুর' },
  { id: 'adwaita', nameBn: 'অদ্বৈত মল্লবর্মণ', nameEn: 'Adwaita Mallabarman', wikiBn: 'অদ্বৈত_মল্লবর্মণ' },
  { id: 'abanindranath', nameBn: 'অবনীন্দ্রনাথ ঠাকুর', nameEn: 'Abanindranath Tagore', wikiBn: 'অবনীন্দ্রনাথ_ঠাকুর' },
  { id: 'annadashankar', nameBn: 'অন্নদাশঙ্কর রায়', nameEn: 'Annada Shankar Ray', wikiBn: 'অন্নদাশঙ্কর_রায়' },
  { id: 'anish-deb', nameBn: 'অনীশ দেব', nameEn: 'Anish Deb', wikiBn: 'অনীশ_দেব' },
  { id: 'amarendra', nameBn: 'অমরেন্দ্র চক্রবর্তী', nameEn: 'Amarendra Chakraborty', wikiBn: 'অমরেন্দ্র_চক্রবর্তী' },
  { id: 'agatha', nameBn: 'আগাথা ক্রিস্টি', nameEn: 'Agatha Christie', wikiBn: 'আগাথা_ক্রিস্টি' },
  { id: 'asimov', nameBn: 'আইজাক আসিমভ', nameEn: 'Isaac Asimov', wikiBn: 'আইজাক_আসিমভ' },
  { id: 'akbar-ali', nameBn: 'আকবর আলি খান', nameEn: 'Akbar Ali Khan', wikiBn: 'আকবর_আলি_খান' },
  { id: 'akhtaruzzaman', nameBn: 'আখতারুজ্জামান ইলিয়াস', nameEn: 'Akhtaruzzaman Elias', wikiBn: 'আখতারুজ্জামান_ইলিয়াস' },
  { id: 'anne-frank', nameBn: 'আনা ফ্রাঙ্ক', nameEn: 'Anne Frank', wikiBn: 'আনা_ফ্রাঙ্ক' },
  { id: 'arthur-conan', nameBn: 'আর্থার কোনান ডয়েল', nameEn: 'Arthur Conan Doyle', wikiBn: 'আর্থার_কোনান_ডয়েল' },
  { id: 'al-mahmud', nameBn: 'আল মাহমুদ', nameEn: 'Al Mahmud', wikiBn: 'আল_মাহমুদ' },
  { id: 'alauddin', nameBn: 'আলাউদ্দিন আল আজাদ', nameEn: 'Alauddin Al-Azad', wikiBn: 'আলাউদ্দিন_আল_আজাদ' },
  { id: 'ahsan-habib', nameBn: 'আহসান হাবীব', nameEn: 'Ahsan Habib', wikiBn: 'আহসান_হাবীব' },
  { id: 'abu-ishaq', nameBn: 'আবু ইসহাক', nameEn: 'Abu Ishaque', wikiBn: 'আবু_ইসহাক' },
  { id: 'abul-mansur', nameBn: 'আবুল মনসুর আহমদ', nameEn: 'Abul Mansur Ahmad', wikiBn: 'আবুল_মনসুর_আহমদ' },
  { id: 'abul-fazal', nameBn: 'আবুল ফজল', nameEn: 'Abul Fazal', wikiBn: 'আবুল_ফজল' },
  { id: 'anisuzzaman', nameBn: 'আনিসুজ্জামান', nameEn: 'Anisuzzaman', wikiBn: 'আনিসুজ্জামান' },
  { id: 'anisul-hoque', nameBn: 'আনিসুল হক', nameEn: 'Anisul Hoque', wikiBn: 'আনিসুল_হক' },
  { id: 'ishwarchandra', nameBn: 'ঈশ্বরচন্দ্র বিদ্যাসাগর', nameEn: 'Ishwar Chandra Vidyasagar', wikiBn: 'ঈশ্বরচন্দ্র_বিদ্যাসাগর' },
  { id: 'kazi-anwar', nameBn: 'কাজী আনোয়ার হোসেন', nameEn: 'Qazi Anwar Husain', wikiBn: 'কাজী_আনোয়ার_হোসেন' },
  { id: 'kamini-roy', nameBn: 'কামিনী রায়', nameEn: 'Kamini Roy', wikiBn: 'কামিনী_রায়' },
  { id: 'kusumkumari', nameBn: 'কুসুমকুমারী দাশ', nameEn: 'Kusumkumari Das', wikiBn: 'কুসুমকুমারী_দাশ' },
  { id: 'girindramohini', nameBn: 'গিরীন্দ্রমোহিনী দাসী', nameEn: 'Girindramohini Dasi', wikiBn: 'গিরীন্দ্রমোহিনী_দাসী' },
  { id: 'jibanananda', nameBn: 'জীবনানন্দ দাশ', nameEn: 'Jibanananda Das', wikiBn: 'জীবনানন্দ_দাশ' },
  { id: 'jasimuddin', nameBn: 'জসীম উদ্‌দীন', nameEn: 'Jasimuddin', wikiBn: 'জসীম_উদ্‌দীন' },
  { id: 'jules-verne', nameBn: 'জুল ভার্ন', nameEn: 'Jules Verne', wikiBn: 'জুল_ভার্ণ' },
  { id: 'taslima', nameBn: 'তসলিমা নাসরিন', nameEn: 'Taslima Nasrin', wikiBn: 'তসলিমা_নাসরিন' },
  { id: 'tarashankar', nameBn: 'তারাশঙ্কর বন্দ্যোপাধ্যায়', nameEn: 'Tarasankar Bandyopadhyay', wikiBn: 'তারাশঙ্কর_বন্দ্যোপাধ্যায়' },
  { id: 'dinabandhu', nameBn: 'দীনবন্ধু মিত্র', nameEn: 'Dinabandhu Mitra', wikiBn: 'দীনবন্ধু_মিত্র' },
  { id: 'dwijendralal', nameBn: 'দ্বিজেন্দ্রলাল রায়', nameEn: 'Dwijendralal Ray', wikiBn: 'দ্বিজেন্দ্রলাল_রায়' },
  { id: 'nabaneeta', nameBn: 'নবনীতা দেবসেন', nameEn: 'Nabaneeta Dev Sen', wikiBn: 'নবনীতা_দেবসেন' },
  { id: 'nirmalendu', nameBn: 'নির্মলেন্দু গুণ', nameEn: 'Nirmalendu Goon', wikiBn: 'নির্মলেন্দু_গুণ' },
  { id: 'pramatha', nameBn: 'প্রমথ চৌধুরী', nameEn: 'Pramatha Chaudhuri', wikiBn: 'প্রমথ_চৌধুরী' },
  { id: 'bankim', nameBn: 'বঙ্কিমচন্দ্র চট্টোপাধ্যায়', nameEn: 'Bankim Chandra Chatterjee', wikiBn: 'বঙ্কিমচন্দ্র_চট্টোপাধ্যায়' },
  { id: 'bande-ali', nameBn: 'বন্দে আলী মিয়া', nameEn: 'Bande Ali Mia', wikiBn: 'বন্দে_আলী_মিয়া' },
  { id: 'buddhadeb', nameBn: 'বুদ্ধদেব বসু', nameEn: 'Buddhadeva Bose', wikiBn: 'বুদ্ধদেব_বসু' },
  { id: 'begum-rokeya', nameBn: 'বেগম রোকেয়া', nameEn: 'Begum Rokeya', wikiBn: 'বেগম_রোকেয়া' },
  { id: 'mir-mosharraf', nameBn: 'মীর মশাররফ হোসেন', nameEn: 'Mir Mosharraf Hossain', wikiBn: 'মীর_মশাররফ_হোসেন' },
  { id: 'michael', nameBn: 'মাইকেল মধুসূদন দত্ত', nameEn: 'Michael Madhusudan Dutt', wikiBn: 'মাইকেল_মধুসূদন_দত্ত' },
  { id: 'shahidullah', nameBn: 'মুহম্মদ শহীদুল্লাহ্', nameEn: 'Muhammad Shahidullah', wikiBn: 'মুহম্মদ_শহীদুল্লাহ' },
  { id: 'munier', nameBn: 'মুনীর চৌধুরী', nameEn: 'Munier Choudhury', wikiBn: 'মুনীর_চৌধুরী' },
  { id: 'mahmudul-haq', nameBn: 'মাহমুদুল হক', nameEn: 'Mahmudul Haque', wikiBn: 'মাহমুদুল_হক' },
  { id: 'rammohan', nameBn: 'রামমোহন রায়', nameEn: 'Ram Mohan Roy', wikiBn: 'রামমোহন_রায়' },
  { id: 'rudra', nameBn: 'রুদ্র মুহম্মদ শহিদুল্লাহ', nameEn: 'Rudra Mohammad Shahidullah', wikiBn: 'রুদ্র_মুহম্মদ_শহিদুল্লাহ' },
  { id: 'lalon', nameBn: 'লালন শাহ', nameEn: 'Lalon', wikiBn: 'লালন_শাহ' },
  { id: 'shawkat-osman', nameBn: 'শওকত ওসমান', nameEn: 'Shawkat Osman', wikiBn: 'শওকত_ওসমান' },
  { id: 'shamsur-rahman', nameBn: 'শামসুর রাহমান', nameEn: 'Shamsur Rahman', wikiBn: 'শামসুর_রাহমান' },
  { id: 'sarat', nameBn: 'শরৎচন্দ্র চট্টোপাধ্যায়', nameEn: 'Sarat Chandra Chattopadhyay', wikiBn: 'শরৎচন্দ্র_চট্টোপাধ্যায়' },
  { id: 'shankha-ghosh', nameBn: 'শঙ্খ ঘোষ', nameEn: 'Sankha Ghosh', wikiBn: 'শঙ্খ_ঘোষ' },
  { id: 'shahidullah-kaiser', nameBn: 'শহীদুল্লাহ কায়সার', nameEn: 'Shahidullah Kaiser', wikiBn: 'শহীদুল্লাহ_কায়সার' },
  { id: 'shahid-qadri', nameBn: 'শহীদ কাদরী', nameEn: 'Shaheed Quaderi', wikiBn: 'শহীদ_কাদরী' },
  { id: 'satyendranath', nameBn: 'সত্যেন্দ্রনাথ দত্ত', nameEn: 'Satyendranath Dutta', wikiBn: 'সত্যেন্দ্রনাথ_দত্ত' },
  { id: 'samaresh-basu', nameBn: 'সমরেশ বসু', nameEn: 'Samaresh Basu', wikiBn: 'সমরেশ_বসু' },
  { id: 'sukumar', nameBn: 'সুকুমার রায়', nameEn: 'Sukumar Ray', wikiBn: 'সুকুমার_রায়' },
  { id: 'sukanta', nameBn: 'সুকান্ত ভট্টাচার্য', nameEn: 'Sukanta Bhattacharya', wikiBn: 'সুকান্ত_ভট্টাচার্য' },
  { id: 'sufia-kamal', nameBn: 'সুফিয়া কামাল', nameEn: 'Sufia Kamal', wikiBn: 'সুফিয়া_কামাল' },
  { id: 'waliullah', nameBn: 'সৈয়দ ওয়ালীউল্লাহ', nameEn: 'Syed Waliullah', wikiBn: 'সৈয়দ_ওয়ালীউল্লাহ' },
  { id: 'hasan-azizul', nameBn: 'হাসান আজিজুল হক', nameEn: 'Hasan Azizul Huq', wikiBn: 'হাসান_আজিজুল_হক' },
  { id: 'helal-hafiz', nameBn: 'হেলাল হাফিজ', nameEn: 'Helal Hafiz', wikiBn: 'হেলাল_হাফিজ' },
  { id: 'humayun-kabir', nameBn: 'হুমায়ুন কবির', nameEn: 'Humayun Kabir', wikiBn: 'হুমায়ুন_কবির' },
];

let cachedPopularAuthors: Array<{ id: string; nameBn: string; nameEn: string; imageUrl: string; bookCount: number }> | null = null;
let cachedAuthorsAt = 0;
let cachedAllAuthors: Array<{ id: string; nameBn: string; nameEn: string; imageUrl: string; bookCount: number }> | null = null;
let cachedAllAuthorsAt = 0;

export default routes;
