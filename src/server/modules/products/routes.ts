import * as XLSX from 'xlsx';
import { authGuard, intParam } from '@/server/auth/guards';
import { ProductEntity, SystemUserRole } from '@/server/entities';
import { BadRequest } from '@/server/http/errors';
import type { RouteDef } from '@/server/http/router';
import { getFile, readUploadedFile } from '@/server/upload/storage';
import { getProductStats } from '../dashboard/service';
import * as productService from './service';

function toPublicProduct(p: ProductEntity): any {
  return {
    id: p.id,
    name: p.name,
    sku: p.sku,
    price: p.price,
    discountPrice: p.discountPrice,
    thumbnail: p.thumbnail,
    images: p.images,
    category: p.category
      ? {
          id: p.category.id,
          name: p.category.name,
          slug: p.category.slug,
        }
      : undefined,
    isFlashSell: p.isFlashSell,
    flashSellPrice: p.flashSellPrice,
    flashSellStartTime: p.flashSellStartTime,
    flashSellEndTime: p.flashSellEndTime,
    isInStock: (p.stock ?? 0) > 0,
    slug: (p as any).slug,
    productType: p.productType || 'physical',
    bookMeta: p.bookMeta || undefined,
    samplePdfUrl: p.samplePdfUrl || undefined,
  };
}

const routes: RouteDef[] = [
  // PublicProductController: /public/products
  {
    method: 'GET',
    path: '/public/products',
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId');
      if (!companyId) throw BadRequest('companyId is required');
      const categorySlug = ctx.query.get('categorySlug') ?? undefined;
      const limit = ctx.query.get('limit');
      const offset = ctx.query.get('offset');
      const search = ctx.query.get('search') ?? undefined;
      const products = await productService.findPublicProducts(companyId, {
        categorySlug,
        limit: limit ? parseInt(limit, 10) : 20,
        offset: offset ? parseInt(offset, 10) : 0,
        search,
      });
      return { statusCode: 200, data: products.map(toPublicProduct) };
    },
  },
  {
    method: 'GET',
    path: '/public/products/:identifier',
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId');
      if (!companyId) throw BadRequest('companyId is required');
      const product = await productService.findPublicOneProduct(
        companyId,
        ctx.params.identifier,
      );
      return { statusCode: 200, data: toPublicProduct(product) };
    },
  },
  // ProductController: /products/*
  {
    method: 'POST',
    path: '/products',
    status: 201,
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const createDto = await ctx.body<Record<string, any>>();
      const role = auth.role as SystemUserRole;
      const performedByUserId = [
        SystemUserRole.SUPER_ADMIN,
        SystemUserRole.SYSTEM_OWNER,
        SystemUserRole.EMPLOYEE,
      ].includes(role)
        ? auth.userId
        : undefined;
      const resellerId = role === SystemUserRole.RESELLER ? auth.userId : undefined;
      const product = await productService.createProduct(
        createDto,
        companyId,
        performedByUserId,
        resellerId,
      );
      return { statusCode: 201, message: 'Product created', data: product };
    },
  },
  {
    method: 'GET',
    path: '/products',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const status = (ctx.query.get('status') ?? undefined) as
        | 'draft'
        | 'published'
        | 'trashed'
        | undefined;
      const resellerIdFromQuery = ctx.query.get('resellerId');
      const resellerId =
        auth.role === SystemUserRole.RESELLER
          ? auth.userId
          : resellerIdFromQuery
            ? +resellerIdFromQuery
            : undefined;
      const products = await productService.findAllProducts(companyId, {
        status,
        resellerId,
      });
      return { statusCode: 200, data: products };
    },
  },
  {
    method: 'POST',
    path: '/products/seed-demo-books',
    status: 201,
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId') || 'COMP-000001';
      const result = await productService.seedDemoBooks(companyId);
      return {
        statusCode: 201,
        message: 'Demo books seeded',
        data: result,
      };
    },
  },
  {
    method: 'GET',
    path: '/products/all',
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId');
      if (!companyId) throw BadRequest('companyId is required');
      const products = await productService.findAllProducts(companyId);
      return { statusCode: 200, data: products };
    },
  },
  {
    method: 'GET',
    path: '/products/admin',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const status = (ctx.query.get('status') ?? undefined) as
        | 'draft'
        | 'published'
        | 'trashed'
        | undefined;
      const resellerIdFromQuery = ctx.query.get('resellerId');
      const resellerId =
        auth.role === SystemUserRole.RESELLER
          ? auth.userId
          : resellerIdFromQuery
            ? +resellerIdFromQuery
            : undefined;
      const products = await productService.findAllProducts(companyId, {
        status,
        resellerId,
      });
      return { statusCode: 200, data: products };
    },
  },
  {
    method: 'GET',
    path: '/products/drafts',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const resellerIdFromQuery = ctx.query.get('resellerId');
      const resellerId =
        auth.role === SystemUserRole.RESELLER
          ? auth.userId
          : resellerIdFromQuery
            ? +resellerIdFromQuery
            : undefined;
      const products = await productService.getDraftProducts(
        companyId,
        resellerId,
      );
      return { statusCode: 200, data: products };
    },
  },
  {
    method: 'GET',
    path: '/products/trash',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const resellerIdFromQuery = ctx.query.get('resellerId');
      const resellerId =
        auth.role === SystemUserRole.RESELLER
          ? auth.userId
          : resellerIdFromQuery
            ? +resellerIdFromQuery
            : undefined;
      const products = await productService.getTrashedProducts(
        companyId,
        resellerId,
      );
      return { statusCode: 200, data: products };
    },
  },
  {
    method: 'GET',
    path: '/products/:id/stock-history',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const limit = ctx.query.get('limit');
      const history = await productService.getProductStockHistory(
        id,
        companyId,
        limit ? parseInt(limit, 10) : 50,
      );
      return { statusCode: 200, data: history };
    },
  },
  {
    method: 'GET',
    path: '/products/category',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const categories = ctx.query.get('categories') ?? undefined;
      const categoryId = ctx.query.get('categoryId');
      const parsedCategoryId = categoryId ? parseInt(categoryId, 10) : undefined;
      const products = await productService.findProductsByCategory(
        companyId,
        categories,
        parsedCategoryId,
      );
      return { statusCode: 200, data: products };
    },
  },
  {
    method: 'GET',
    path: '/products/public/category',
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId');
      if (!companyId) throw BadRequest('companyId is required');
      const categories = ctx.query.get('categories')?.trim() || undefined;
      const categoryId = ctx.query.get('categoryId');
      const parsedCategoryId = categoryId ? parseInt(categoryId, 10) : undefined;
      if (
        categoryId &&
        (parsedCategoryId === undefined || Number.isNaN(parsedCategoryId))
      ) {
        throw BadRequest('categoryId must be a number');
      }
      const limitNum = ctx.query.get('limit')
        ? parseInt(ctx.query.get('limit')!, 10)
        : 20;
      const offsetNum = ctx.query.get('offset')
        ? parseInt(ctx.query.get('offset')!, 10)
        : 0;
      const safeLimit =
        Number.isFinite(limitNum) && limitNum > 0
          ? Math.min(limitNum, 100)
          : 20;
      const safeOffset =
        Number.isFinite(offsetNum) && offsetNum >= 0 ? offsetNum : 0;

      const products = await productService.findPublicProductsByCategory(
        companyId,
        categories,
        parsedCategoryId,
        { limit: safeLimit, offset: safeOffset },
      );
      return { statusCode: 200, data: products };
    },
  },
  {
    method: 'GET',
    path: '/products/trending',
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId');
      if (!companyId) {
        return {
          statusCode: 400,
          message: 'companyId is required',
          data: [],
        };
      }
      const daysParam = ctx.query.get('days')
        ? parseInt(ctx.query.get('days')!, 10)
        : 30;
      const limitParam = ctx.query.get('limit')
        ? parseInt(ctx.query.get('limit')!, 10)
        : 10;
      const products = await productService.findTrendingProducts(
        companyId,
        daysParam,
        limitParam,
      );
      return { statusCode: 200, data: products };
    },
  },
  {
    method: 'GET',
    path: '/products/public',
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId');
      if (!companyId) throw BadRequest('companyId is required');
      const limitNum = ctx.query.get('limit')
        ? parseInt(ctx.query.get('limit')!, 10)
        : 20;
      const offsetNum = ctx.query.get('offset')
        ? parseInt(ctx.query.get('offset')!, 10)
        : 0;
      const products = await productService.findPublicProducts(companyId, {
        categorySlug: ctx.query.get('categorySlug') ?? undefined,
        limit: limitNum,
        offset: offsetNum,
        search: ctx.query.get('search') ?? undefined,
      });
      return { statusCode: 200, data: products };
    },
  },
  {
    method: 'GET',
    path: '/products/public/:id',
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId');
      if (!companyId) throw BadRequest('companyId is required');
      const product = await productService.findPublicOneProduct(
        companyId,
        ctx.params.id,
      );
      return { statusCode: 200, data: product };
    },
  },
  {
    method: 'GET',
    path: '/products/stats',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const data = await getProductStats(companyId);
      return {
        statusCode: 200,
        message: 'Product stats retrieved successfully',
        data,
      };
    },
  },
  {
    method: 'POST',
    path: '/products/bulk-upload',
    status: 200,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const form = await ctx.formData();
      const rawFile = getFile(form, 'file');
      if (!rawFile) throw BadRequest('File is required');
      const file = await readUploadedFile(rawFile);

      const allowedMimeTypes = [
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ];
      const allowedExtensions = ['.csv', '.xls', '.xlsx'];
      const fileExtension = file.originalname
        .substring(file.originalname.lastIndexOf('.'))
        .toLowerCase();

      if (
        !allowedExtensions.includes(fileExtension) &&
        !allowedMimeTypes.includes(file.mimetype)
      ) {
        throw BadRequest(
          'Invalid file type. Please upload a CSV or Excel file (.csv, .xls, .xlsx)',
        );
      }

      let products: any[] = [];
      if (fileExtension === '.csv') {
        const text = file.buffer.toString('utf-8');
        const lines = text.trim().split('\n');
        if (lines.length < 2) {
          throw BadRequest(
            'CSV file must contain at least a header row and one data row',
          );
        }
        const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
        const requiredHeaders = ['name', 'sku', 'price', 'categoryid'];
        const missingHeaders = requiredHeaders.filter(
          (h) => !headers.includes(h),
        );
        if (missingHeaders.length > 0) {
          throw BadRequest(
            `Missing required columns: ${missingHeaders.join(', ')}`,
          );
        }
        for (let i = 1; i < lines.length; i++) {
          const values = lines[i]
            .split(',')
            .map((v) => v.trim().replace(/^"|"$/g, ''));
          if (values.length < headers.length) continue;
          const product: any = {};
          headers.forEach((header, index) => {
            const value = values[index]?.trim();
            if (value) {
              if (
                ['price', 'discountprice', 'categoryid', 'stock'].includes(
                  header,
                )
              ) {
                product[header] =
                  header === 'stock'
                    ? parseInt(value, 10) || 0
                    : parseFloat(value) || parseInt(value, 10);
              } else if (header === 'isactive') {
                product[header] =
                  value.toLowerCase() === 'true' || value === '1';
              } else {
                product[header] = value;
              }
            }
          });
          const stockVal =
            product.stock ?? product.Stock ?? product['stock quantity'];
          products.push({
            name: product.name || product.Name,
            sku: product.sku || product.SKU,
            price: product.price || product.Price,
            discountPrice:
              product.discountprice ||
              product.discountPrice ||
              product['discount price'],
            categoryId:
              product.categoryid ||
              product.categoryId ||
              product['category id'],
            isActive:
              product.isactive !== undefined
                ? product.isactive
                : product.isActive !== undefined
                  ? product.isActive
                  : true,
            description: product.description || product.Description,
            thumbnail: product.thumbnail || product.Thumbnail,
            images:
              product.images || product.Images || product['image urls'],
            stock:
              stockVal !== undefined
                ? parseInt(String(stockVal), 10) || 0
                : undefined,
          });
        }
      } else {
        const workbook = XLSX.read(file.buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(worksheet, { raw: false });
        if (data.length === 0) throw BadRequest('Excel file is empty');
        const normalizeHeader = (header: string) =>
          header.toLowerCase().replace(/\s+/g, '');
        products = data.map((row: any) => {
          const normalizedRow: any = {};
          Object.keys(row).forEach((key) => {
            normalizedRow[normalizeHeader(key)] = row[key];
          });
          const stockVal =
            normalizedRow.stock ??
            normalizedRow.stockquantity ??
            normalizedRow.inventory;
          return {
            name: normalizedRow.name || normalizedRow.productname || '',
            sku: normalizedRow.sku || '',
            price: parseFloat(normalizedRow.price) || 0,
            discountPrice: normalizedRow.discountprice
              ? parseFloat(normalizedRow.discountprice)
              : undefined,
            categoryId:
              parseInt(normalizedRow.categoryid || normalizedRow.category, 10) ||
              0,
            isActive:
              normalizedRow.isactive !== undefined
                ? normalizedRow.isactive === true ||
                  normalizedRow.isactive === 'true' ||
                  normalizedRow.isactive === '1'
                : true,
            description: normalizedRow.description || '',
            thumbnail: normalizedRow.thumbnail || '',
            images: normalizedRow.images || normalizedRow.imageurls || '',
            stock:
              stockVal !== undefined && stockVal !== ''
                ? parseInt(String(stockVal), 10) || 0
                : undefined,
          };
        });
      }

      if (products.length === 0) {
        throw BadRequest('No products found in file');
      }

      const result = await productService.bulkCreateProducts(
        products,
        companyId,
      );
      return {
        statusCode: 200,
        message: `Bulk upload completed. ${result.success.length} succeeded, ${result.failed.length} failed.`,
        data: {
          success: result.success.length,
          failed: result.failed.length,
          total: products.length,
          details: {
            successful: result.success.map((p) => ({
              id: p.id,
              name: p.name,
              sku: p.sku,
            })),
            failed: result.failed,
          },
        },
      };
    },
  },
  {
    method: 'GET',
    path: '/products/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const product = await productService.findOneProduct(id, companyId);
      return { statusCode: 200, data: product };
    },
  },
  {
    method: 'PATCH',
    path: '/products/:id',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const updateDto = await ctx.body<Record<string, any>>();
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      const product = await productService.updateProduct(
        id,
        updateDto,
        companyId,
        performedByUserId,
      );
      return { statusCode: 200, message: 'Product updated', data: product };
    },
  },
  {
    method: 'DELETE',
    path: '/products/:id',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      await productService.softDeleteProduct(id, companyId, performedByUserId);
      return { statusCode: 200, message: 'Product moved to trash' };
    },
  },
  {
    method: 'PATCH',
    path: '/products/:id/recover',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const product = await productService.recoverProductFromTrash(
        id,
        companyId,
      );
      return {
        statusCode: 200,
        message: 'Product recovered from trash',
        data: product,
      };
    },
  },
  {
    method: 'PATCH',
    path: '/products/:id/publish',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const product = await productService.publishProductDraft(id, companyId);
      return { statusCode: 200, message: 'Product published', data: product };
    },
  },
  {
    method: 'DELETE',
    path: '/products/:id/permanent',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      await productService.permanentDeleteProduct(
        id,
        companyId,
        performedByUserId,
      );
      return { statusCode: 200, message: 'Product permanently deleted' };
    },
  },
  {
    method: 'PATCH',
    path: '/products/:id/toggle-active',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const isActive = ctx.query.get('active') === 'true';
      const product = await productService.toggleProductActive(
        id,
        isActive,
        companyId,
      );
      return {
        statusCode: 200,
        message: `Product ${isActive ? 'activated' : 'disabled'}`,
        data: product,
      };
    },
  },
  {
    method: 'POST',
    path: '/products/flash-sell',
    status: 200,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const body = await ctx.body<{
        productIds: number[];
        flashSellStartTime: string;
        flashSellEndTime: string;
        flashSellPrice?: number;
      }>();
      const products = await productService.setFlashSell(
        body.productIds,
        new Date(body.flashSellStartTime),
        new Date(body.flashSellEndTime),
        body.flashSellPrice,
        companyId,
      );
      return {
        statusCode: 200,
        message: 'Flash sell set for selected products',
        data: products,
      };
    },
  },
  {
    method: 'DELETE',
    path: '/products/flash-sell',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const body = await ctx.body<{ productIds: number[] }>();
      const products = await productService.removeFlashSell(
        body.productIds,
        companyId,
      );
      return {
        statusCode: 200,
        message: 'Flash sell removed from selected products',
        data: products,
      };
    },
  },
  {
    method: 'GET',
    path: '/products/flash-sell/active',
    handler: async (ctx) => {
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const products = await productService.getActiveFlashSellProducts(
        companyId,
      );
      return { statusCode: 200, data: products };
    },
  },
];

export default routes;
