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

const globalForDb = globalThis as unknown as {
  __shikkhaNovaDataSource?: DataSource;
  __shikkhaNovaDataSourcePromise?: Promise<DataSource>;
};

function createDataSource(): DataSource {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not configured');
  }
  const useSsl =
    !url.includes('localhost') && !url.includes('127.0.0.1');

  return new DataSource({
    type: 'postgres',
    url,
    synchronize:
      process.env.DB_SYNCHRONIZE === 'true' ||
      process.env.NODE_ENV !== 'production',
    logging: process.env.NODE_ENV !== 'production',
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    entities,
  });
}

export async function getDataSource(): Promise<DataSource> {
  if (globalForDb.__shikkhaNovaDataSource?.isInitialized) {
    return globalForDb.__shikkhaNovaDataSource;
  }

  if (!globalForDb.__shikkhaNovaDataSourcePromise) {
    const ds = createDataSource();
    globalForDb.__shikkhaNovaDataSourcePromise = ds
      .initialize()
      .then((initialized) => {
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
  const ds = await getDataSource();
  return ds.getRepository(entity);
}
