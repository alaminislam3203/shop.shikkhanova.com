import { ApiRouter, RouteDef } from '../http/router';

import appRoutes from './app/routes';
import healthRoutes from './health/routes';
import systemuserRoutes from './systemuser/routes';
import superadminRoutes from './superadmin/routes';
import packageRoutes from './package/routes';
import themeRoutes from './theme/routes';
import invoiceRoutes from './invoice/routes';
import usersRoutes from './users/routes';
import cartproductsRoutes from './cartproducts/routes';
import reviewsRoutes from './reviews/routes';
import fraudcheckerRoutes from './fraudchecker/routes';
import helpRoutes from './help/routes';
import categoryRoutes from './category/routes';
import productsRoutes from './products/routes';
import mediaRoutes from './media/routes';
import topProductsRoutes from './top-products/routes';
import bannerRoutes from './banner/routes';
import ordersRoutes from './orders/routes';
import trackingRoutes from './tracking/routes';
import paymentsRoutes from './payments/routes';
import promocodeRoutes from './promocode/routes';
import notificationsRoutes from './notifications/routes';
import dashboardRoutes from './dashboard/routes';
import overviewRoutes from './overview/routes';
import earningsRoutes from './earnings/routes';
import resellerRoutes from './reseller/routes';
import saleInvoiceRoutes from './sale-invoice/routes';
import creditNoteRoutes from './credit-note/routes';
import settingRoutes from './setting/routes';
import policiesRoutes from './policies/routes';
import courierRoutes from './courier/routes';
import ebookRoutes from './ebooks/routes';

const allRoutes: RouteDef[][] = [
  appRoutes,
  healthRoutes,
  systemuserRoutes,
  superadminRoutes,
  packageRoutes,
  themeRoutes,
  invoiceRoutes,
  usersRoutes,
  cartproductsRoutes,
  reviewsRoutes,
  fraudcheckerRoutes,
  helpRoutes,
  categoryRoutes,
  productsRoutes,
  mediaRoutes,
  topProductsRoutes,
  bannerRoutes,
  ordersRoutes,
  trackingRoutes,
  paymentsRoutes,
  promocodeRoutes,
  notificationsRoutes,
  dashboardRoutes,
  overviewRoutes,
  earningsRoutes,
  resellerRoutes,
  saleInvoiceRoutes,
  creditNoteRoutes,
  settingRoutes,
  policiesRoutes,
  courierRoutes,
  ebookRoutes,
];

const globalForRouter = globalThis as unknown as { __shikkhaNovaRouter?: ApiRouter };

export function getRouter(): ApiRouter {
  if (!globalForRouter.__shikkhaNovaRouter || process.env.NODE_ENV !== 'production') {
    const router = new ApiRouter();
    for (const group of allRoutes) router.register(group);
    globalForRouter.__shikkhaNovaRouter = router;
  }
  return globalForRouter.__shikkhaNovaRouter;
}
