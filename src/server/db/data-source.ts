import 'reflect-metadata';
import { DataSource, EntityTarget, ObjectLiteral, Repository } from 'typeorm';
import {
  ActivityLog,
  BannerEntity,
  Cartproduct,
  CategoryEntity,
  CreditNote,
  Help,
  Invoice,
  MediaEntity,
  Notification,
  Order,
  OrderStatusHistory,
  Package,
  PrivecyPolicy,
  ProductEntity,
  PromocodeEntity,
  RefundPolicy,
  ResellerPayout,
  Review,
  SaleInvoice,
  SaleInvoiceItem,
  Setting,
  SuperAdmin,
  SystemUser,
  Theme,
  TopProductsItemEntity,
  TopProductsSectionEntity,
  TremsCondetion,
  User,
} from '../entities';

const entities = [
  CategoryEntity,
  ProductEntity,
  User,
  Order,
  OrderStatusHistory,
  Cartproduct,
  SystemUser,
  ActivityLog,
  SuperAdmin,
  Theme,
  Package,
  Invoice,
  BannerEntity,
  PromocodeEntity,
  Setting,
  Review,
  TopProductsSectionEntity,
  TopProductsItemEntity,
  SaleInvoice,
  SaleInvoiceItem,
  CreditNote,
  Notification,
  Help,
  MediaEntity,
  ResellerPayout,
  PrivecyPolicy,
  TremsCondetion,
  RefundPolicy,
];

// Preserve unminified class names in production builds (prevents TypeORM
// SubjectTopologicalSorter false circular-relation collisions when classes minify to the same letter).
const entityNames: Array<[Function, string]> = [
  [CategoryEntity, 'CategoryEntity'],
  [ProductEntity, 'ProductEntity'],
  [User, 'User'],
  [Order, 'Order'],
  [OrderStatusHistory, 'OrderStatusHistory'],
  [Cartproduct, 'Cartproduct'],
  [SystemUser, 'SystemUser'],
  [ActivityLog, 'ActivityLog'],
  [SuperAdmin, 'SuperAdmin'],
  [Theme, 'Theme'],
  [Package, 'Package'],
  [Invoice, 'Invoice'],
  [BannerEntity, 'BannerEntity'],
  [PromocodeEntity, 'PromocodeEntity'],
  [Setting, 'Setting'],
  [Review, 'Review'],
  [TopProductsSectionEntity, 'TopProductsSectionEntity'],
  [TopProductsItemEntity, 'TopProductsItemEntity'],
  [SaleInvoice, 'SaleInvoice'],
  [SaleInvoiceItem, 'SaleInvoiceItem'],
  [CreditNote, 'CreditNote'],
  [Notification, 'Notification'],
  [Help, 'Help'],
  [MediaEntity, 'MediaEntity'],
  [ResellerPayout, 'ResellerPayout'],
  [PrivecyPolicy, 'PrivecyPolicy'],
  [TremsCondetion, 'TremsCondetion'],
  [RefundPolicy, 'RefundPolicy'],
];
for (const [cls, name] of entityNames) {
  if (cls && cls.name !== name) {
    Object.defineProperty(cls, 'name', { value: name, configurable: true });
  }
}

const globalForDb = globalThis as unknown as {
  __shikkhaNovaDataSource?: DataSource;
  __shikkhaNovaDataSourcePromise?: Promise<DataSource>;
};

const isCloudflareWorker =
  typeof navigator !== 'undefined' &&
  navigator.userAgent === 'Cloudflare-Workers';

async function resolveHyperdriveConnectionString(): Promise<string | null> {
  if (!isCloudflareWorker) return null;
  try {
    const mod = await import('@opennextjs/cloudflare');
    const ctx = await mod.getCloudflareContext({ async: true });
    const hd = (ctx?.env as any)?.HYPERDRIVE;
    if (hd && typeof hd.connectionString === 'string' && hd.connectionString) {
      return hd.connectionString;
    }
  } catch {
    // Hyperdrive binding not configured — fall back to DATABASE_URL
  }
  return null;
}

async function createDataSource(): Promise<DataSource> {
  const hyperdriveUrl = await resolveHyperdriveConnectionString();
  const url = hyperdriveUrl || process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not configured');
  }
  const useSsl =
    !hyperdriveUrl &&
    !url.includes('localhost') &&
    !url.includes('127.0.0.1');

  return new DataSource({
    type: 'postgres',
    url,
    synchronize: process.env.DB_SYNCHRONIZE === 'true',
    logging: process.env.DB_LOGGING === 'true',
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    extra: isCloudflareWorker
      ? {
          // Cloudflare Workers forbids reusing a TCP socket across different requests.
          // When Hyperdrive is bound, each connect hits the local edge pool (~1ms) instead of Ohio.
          max: 5,
          maxUses: 1,
          idleTimeoutMillis: 100,
          connectionTimeoutMillis: 10000,
          query_timeout: 15000,
          statement_timeout: 15000,
        }
      : {
          max: 10,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 10000,
          query_timeout: 15000,
          statement_timeout: 15000,
        },
    entities,
  });
}

export async function getDataSource(): Promise<DataSource> {
  const cached = globalForDb.__shikkhaNovaDataSource;
  if (cached && cached.isInitialized) {
    if (entities.every((e) => cached.hasMetadata(e))) {
      return cached;
    }
    // Stale DataSource from Next.js dev HMR (entity class references changed)
    globalForDb.__shikkhaNovaDataSource = undefined;
    globalForDb.__shikkhaNovaDataSourcePromise = undefined;
    try {
      await cached.destroy();
    } catch {
      // ignore destroy errors on stale connection
    }
  }

  if (!globalForDb.__shikkhaNovaDataSourcePromise) {
    globalForDb.__shikkhaNovaDataSourcePromise = createDataSource()
      .then((ds) => ds.initialize())
      .then(async (initialized) => {
        // Only run DDL column checks when explicitly opted in via AUTO_MIGRATE=true.
        // Running ALTER TABLE on every dev HMR reload acquires ACCESS EXCLUSIVE locks
        // on Neon Postgres and can cause 60s request timeouts.
        if (!isCloudflareWorker && process.env.AUTO_MIGRATE === 'true') {
          try {
            await initialized.query(
              `ALTER TABLE "tbl_users"
                ADD COLUMN IF NOT EXISTS "division" character varying,
                ADD COLUMN IF NOT EXISTS "upazila" character varying,
                ADD COLUMN IF NOT EXISTS "thana" character varying,
                ADD COLUMN IF NOT EXISTS "postcode" character varying,
                ADD COLUMN IF NOT EXISTS "dhakaArea" character varying`,
            );
            await initialized.query(
              `ALTER TABLE "tbl_products"
                ADD COLUMN IF NOT EXISTS "productType" character varying DEFAULT 'physical',
                ADD COLUMN IF NOT EXISTS "bookMeta" jsonb,
                ADD COLUMN IF NOT EXISTS "samplePdfUrl" text,
                ADD COLUMN IF NOT EXISTS "ebookUrl" text`,
            );
            await initialized.query(
              `ALTER TABLE "tbl_banners"
                ADD COLUMN IF NOT EXISTS "placement" character varying DEFAULT 'hero',
                ADD COLUMN IF NOT EXISTS "bgColor" character varying`,
            );
            await initialized.query(
              `ALTER TABLE "orders"
                ADD COLUMN IF NOT EXISTS "processingStartedAt" timestamp`,
            );
          } catch (migrationErr) {
            console.warn('Could not auto-ensure location/book columns:', migrationErr);
          }
        }
        globalForDb.__shikkhaNovaDataSource = initialized;
        return initialized;
      })
      .catch((err) => {
        globalForDb.__shikkhaNovaDataSourcePromise = undefined;
        throw err;
      });
  }

  return globalForDb.__shikkhaNovaDataSourcePromise;
}

export async function getRepo<T extends ObjectLiteral>(
  entity: EntityTarget<T>,
): Promise<Repository<T>> {
  let ds = await getDataSource();
  if (!ds.hasMetadata(entity)) {
    if (typeof entity === 'function') {
      const byName = ds.entityMetadatas.find(
        (m) => m.name === entity.name || m.tableName === entity.name,
      );
      if (byName) {
        return ds.getRepository<T>(byName.target as EntityTarget<T>);
      }
    }
    globalForDb.__shikkhaNovaDataSource = undefined;
    globalForDb.__shikkhaNovaDataSourcePromise = undefined;
    try {
      await ds.destroy();
    } catch {
      // ignore
    }
    ds = await getDataSource();
  }
  return ds.getRepository(entity);
}
