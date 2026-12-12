import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import axios from 'axios';
import { isBlockedBook } from '@/lib/ebookFilter';
import { SHOP_SITE_NAME, SHOP_SITE_URL } from '@/lib/seoConfig';
import { getServerProducts } from '@/server/storefront-queries';
import { API_CONFIG } from '@/lib/api-config';
import EbookDetailsClient, { type BookWorkDetail } from './EbookDetailsClient';

export const dynamic = 'force-dynamic';

const OPEN_LIBRARY_BASE = 'https://openlibrary.org';

async function fetchOpenLibraryWork(rawId: string): Promise<BookWorkDetail | null> {
  const workId = decodeURIComponent(rawId).replace(/^\/works\//, '').trim();
  if (!workId) return null;

  try {
    const [workRes, editionsRes] = await Promise.all([
      axios.get(`${OPEN_LIBRARY_BASE}/works/${encodeURIComponent(workId)}.json`, {
        timeout: 12000,
      }),
      axios
        .get(`${OPEN_LIBRARY_BASE}/works/${encodeURIComponent(workId)}/editions.json`, {
          params: { limit: 10 },
          timeout: 12000,
        })
        .catch(() => ({ data: { entries: [] } })),
    ]);

    const work = workRes.data || {};
    const entries = Array.isArray(editionsRes.data?.entries) ? editionsRes.data.entries : [];

    const authorRefs = Array.isArray(work.authors) ? work.authors.slice(0, 3) : [];
    const authorNames = await Promise.all(
      authorRefs.map(async (ref: any) => {
        const authorKey = ref?.author?.key;
        if (!authorKey) return null;
        try {
          const aRes = await axios.get(`${OPEN_LIBRARY_BASE}${authorKey}.json`, {
            timeout: 6000,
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

    return {
      workId,
      title: work.title || 'Untitled Book',
      subtitle: work.subtitle || '',
      description: rawDesc,
      authors: authorNames.filter(Boolean) as string[],
      subjects: Array.isArray(work.subjects) ? work.subjects.slice(0, 12) : [],
      coverUrl: coverId
        ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
        : '/images/demo/book-placeholder.jpg',
      firstPublishDate: work.first_publish_date || editionWithIa?.publish_date || '',
      publishers: Array.isArray(editionWithIa?.publishers)
        ? editionWithIa.publishers.slice(0, 3)
        : [],
      numberOfPages: editionWithIa?.number_of_pages || undefined,
      isbn: editionWithIa?.isbn_13?.[0] || editionWithIa?.isbn_10?.[0] || undefined,
      ia,
      embedReaderUrl: ia ? `https://archive.org/embed/${encodeURIComponent(ia)}` : undefined,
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
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const book = await fetchOpenLibraryWork(id);
  if (!book) {
    return { title: 'Book Not Found | Shikkha Nova Shop' };
  }

  const authorText = book.authors.length > 0 ? ` by ${book.authors.join(', ')}` : '';
  const description =
    book.description?.slice(0, 155) ||
    `${book.title}${authorText} — Read online and download free PDF/ePub from Shikkha Nova Shop Free E-Book Library.`;

  return {
    title: `${book.title}${authorText} — Free E-Book & PDF`,
    description,
    alternates: {
      canonical: `${SHOP_SITE_URL}/ebooks/${encodeURIComponent(book.workId)}`,
    },
    openGraph: {
      title: `${book.title} | ${SHOP_SITE_NAME}`,
      description,
      url: `${SHOP_SITE_URL}/ebooks/${encodeURIComponent(book.workId)}`,
      type: 'book',
      images: [book.coverUrl],
    },
  };
}

export default async function EbookDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [book, storeProducts] = await Promise.all([
    fetchOpenLibraryWork(id),
    getServerProducts(API_CONFIG.companyId).catch(() => []),
  ]);

  if (!book || isBlockedBook(book)) {
    notFound();
  }

  const bookJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: book.title,
    url: `${SHOP_SITE_URL}/ebooks/${encodeURIComponent(book.workId)}`,
    image: book.coverUrl,
    description: book.description || book.title,
    ...(book.authors.length > 0
      ? { author: book.authors.map((a) => ({ '@type': 'Person', name: a })) }
      : {}),
    ...(book.isbn ? { isbn: book.isbn } : {}),
    ...(book.numberOfPages ? { numberOfPages: book.numberOfPages } : {}),
    isAccessibleForFree: true,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(bookJsonLd) }}
      />
      <EbookDetailsClient
        book={book}
        relatedStoreProducts={(storeProducts || []).slice(0, 4)}
      />
    </>
  );
}
