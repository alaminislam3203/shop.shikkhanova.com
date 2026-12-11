import React from "react";
import { createBrowserRouter } from "react-router-dom";
import { useSelector } from "react-redux";

// LAYOUTS
import Layout from "./layout/layout";
import SuperAdminLayout from "./layout/superadmin/layout";

import ErrorPage from "./pages/common/errorPage";

const PageLoader = () => (
  <div className="min-h-[60vh] w-full flex items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-violet-600" />
  </div>
);

const lazyPage = (loader) => {
  const LazyComponent = React.lazy(loader);
  return function LazyRouteWrapper(props) {
    return (
      <React.Suspense fallback={<PageLoader />}>
        <LazyComponent {...props} />
      </React.Suspense>
    );
  };
};

const LoginPage = lazyPage(() => import("./pages/auth/login"));
const AdminLoginPage = lazyPage(() => import("./pages/auth/admin-login"));
const SuperAdminLoginPage = lazyPage(() => import("./pages/superadmin/login"));
const UnifiedLoginPage = lazyPage(() => import("./pages/auth/unified-login"));
const ResellerInactiveInfoPage = lazyPage(() => import("./pages/auth/reseller-inactive"));

import PrivateRoute from "./hooks/usePrivateRoute";
import SuperAdminPrivateRoute from "./hooks/useSuperAdminPrivateRoute";
import PermissionRoute from "./hooks/PermissionRoute";
import { FeaturePermission } from "./constants/feature-permission";

const ForgotPasswordRequestPage = lazyPage(() => import("./pages/auth/forgot-password/password-request"));
const ResetPasswordPage = lazyPage(() => import("./pages/auth/forgot-password/reset-password"));
const CheckResetPasswordEmailPage = lazyPage(() => import("./pages/auth/forgot-password/check-email"));
const RegisterPage = lazyPage(() => import("./pages/auth/register"));
const DashboardPage = lazyPage(() => import("./pages/dashboard"));
const AiReportPage = lazyPage(() => import("./pages/ai-report"));
const AiLiveFeedPage = lazyPage(() => import("./pages/ai-live-feed"));
const AiSalesDirectionPage = lazyPage(() => import("./pages/ai-sales-direction"));
const CategoriesPage = lazyPage(() => import("./pages/categories"));
const CreateCategoryPage = lazyPage(() => import("./pages/categories/create"));
const CategoryEditPage = lazyPage(() => import("./pages/categories/_id/edit"));
const ProductsPage = lazyPage(() => import("./pages/products"));
const CreateProductPage = lazyPage(() => import("./pages/products/create"));
const BulkUploadPage = lazyPage(() => import("./pages/products/bulk-upload"));
const ProductViewPage = lazyPage(() => import("./pages/products/_id"));
const ProductEditPage = lazyPage(() => import("./pages/products/_id/edit"));
const InventoryPage = lazyPage(() => import("./pages/inventory"));
const InventoryHistoryPage = lazyPage(() => import("./pages/inventory/history"));
const FlashSellPage = lazyPage(() => import("./pages/flash-sell"));
const CustomersPage = lazyPage(() => import("./pages/customers"));
const CreateCustomerPage = lazyPage(() => import("./pages/customers/create"));
const CustomerDetailsPage = lazyPage(() => import("./pages/customers/details"));
const OrdersPage = lazyPage(() => import("./pages/orders"));
const CreateOrderPage = lazyPage(() => import("./pages/orders/create"));
const OrderTrackPage = lazyPage(() => import("./pages/orders/track"));
const OrderViewPage = lazyPage(() => import("./pages/orders/_id"));

const OrderEditPage = lazyPage(() => import("./pages/orders/_id/edit"));
const InvoicesPage = lazyPage(() => import("./pages/invoices"));
const CreateInvoicePage = lazyPage(() => import("./pages/invoices/create"));
const SaleInvoiceDetailsPage = lazyPage(() => import("./pages/invoices/[id]/details"));
const SaleInvoiceEditPage = lazyPage(() => import("./pages/invoices/[id]/edit"));
const CreditNotesPage = lazyPage(() => import("./pages/credit-notes"));
const CreateCreditNotePage = lazyPage(() => import("./pages/credit-notes/create"));
const CreditNoteDetailsPage = lazyPage(() => import("./pages/credit-notes/_id"));
const FraudPage = lazyPage(() => import("./pages/fraud"));
const BannerPage = lazyPage(() => import("./pages/banner"));
const CreateBannerPage = lazyPage(() => import("./pages/banner/create"));
const BannerEditPage = lazyPage(() => import("./pages/banner/_id/edit"));
const PromocodePage = lazyPage(() => import("./pages/promocode"));
const CreatePromocodePage = lazyPage(() => import("./pages/promocode/create"));
const PromocodeEditPage = lazyPage(() => import("./pages/promocode/_id/edit"));
const HelpPage = lazyPage(() => import("./pages/help"));
const CreateHelpPage = lazyPage(() => import("./pages/help/create"));
const HelpDetailPage = lazyPage(() => import("./pages/help/_id"));
const ReviewsPage = lazyPage(() => import("./pages/reviews"));
const ReviewDetailPage = lazyPage(() => import("./pages/reviews/_id"));
const SettingsPage = lazyPage(() => import("./pages/settings")); // settings
const ManageUsersPage = lazyPage(() => import("./pages/manageuser")); // manage users
const CreateUserPage = lazyPage(() => import("./pages/manageuser/create"));
const EditUserPage = lazyPage(() => import("./pages/manageuser/edit"));
const PermissionManagerPage = lazyPage(() => import("./pages/manageuser/permissions"));
const ActivityLogsPage = lazyPage(() => import("./pages/manageuser/activity-logs"));
const SuperAdminOverviewPage = lazyPage(() => import("./pages/superadmin")); // super admin overview
const SuperAdminEarningsPage = lazyPage(() => import("./pages/superadmin/earnings"));
const SuperAdminCustomersPage = lazyPage(() => import("./pages/superadmin/customers"));
const SuperAdminCustomerDetailPage = lazyPage(() => import("./pages/superadmin/customer-detail"));
const SuperAdminCustomerEditPage = lazyPage(() => import("./pages/superadmin/customer-edit"));
const SuperAdminCustomerCreatePage = lazyPage(() => import("./pages/superadmin/customer-create"));
const SuperAdminSupportPage = lazyPage(() => import("./pages/superadmin/support"));
const SuperAdminSupportDetailPage = lazyPage(() => import("./pages/superadmin/support-detail"));
const PackageManagementPage = lazyPage(() => import("./pages/superadmin/packagemanagement"));
const PackageDetailPage = lazyPage(() => import("./pages/superadmin/package-detail"));
const PackageEditPage = lazyPage(() => import("./pages/superadmin/package-edit"));
const PackageCreatePage = lazyPage(() => import("./pages/superadmin/package-create"));
const ThemeManagementPage = lazyPage(() => import("./pages/superadmin/thememanagement"));
const ThemeCreatePage = lazyPage(() => import("./pages/superadmin/theme-create"));
const ThemeDetailPage = lazyPage(() => import("./pages/superadmin/theme-detail"));
const ThemeEditPage = lazyPage(() => import("./pages/superadmin/theme-edit"));
const InvoiceManagementPage = lazyPage(() => import("./pages/superadmin/invoice"));
const SuperAdminSuperadminsPage = lazyPage(() => import("./pages/superadmin/superadmins"));
const SuperAdminSuperadminDetailPage = lazyPage(() => import("./pages/superadmin/superadmin-components/superadmin-detail"));
const SuperAdminProfilePage = lazyPage(() => import("./pages/superadmin/profile"));
const PrivacyPolicyPage = lazyPage(() => import("./pages/privacy-policy"));
const CreatePrivacyPolicyPage = lazyPage(() => import("./pages/privacy-policy/create"));
const EditPrivacyPolicyPage = lazyPage(() => import("./pages/privacy-policy/edit"));
const TermsConditionsPage = lazyPage(() => import("./pages/terms-conditions"));
const CreateTermsConditionsPage = lazyPage(() => import("./pages/terms-conditions/create"));
const EditTermsConditionsPage = lazyPage(() => import("./pages/terms-conditions/edit"));
const RefundPolicyPage = lazyPage(() => import("./pages/refund-policy"));
const DomainFinderPage = lazyPage(() => import("./pages/domain-finder"));
const CreateRefundPolicyPage = lazyPage(() => import("./pages/refund-policy/create"));
const EditRefundPolicyPage = lazyPage(() => import("./pages/refund-policy/edit"));
const SteadfastPage = lazyPage(() => import("./pages/steadfast"));
const PathaoPage = lazyPage(() => import("./pages/pathao"));
const RedXPage = lazyPage(() => import("./pages/redx"));
const UpgradePlanPage = lazyPage(() => import("./pages/upgrade-plan"));
const NotificationsPage = lazyPage(() => import("./pages/notifications"));
const StatisticsPage = lazyPage(() => import("./pages/statistics"));
const ConnectedAppsPage = lazyPage(() => import("./pages/connected-apps"));
const BannersOffersPage = lazyPage(() => import("./pages/marketing/banners-offers"));
const MediaPage = lazyPage(() => import("./pages/media"));
const TopProductsPage = lazyPage(() => import("./pages/top-products"));
const TopProductsCreatePage = lazyPage(() => import("./pages/top-products/create"));
const TopProductsEditPage = lazyPage(() => import("./pages/top-products/_id/edit"));
const RecurringInvoicesPage = lazyPage(() => import("./pages/invoices/recurring"));
const ResellerDashboardPage = lazyPage(() => import("./pages/reseller"));
const ResellerProfilePage = lazyPage(() => import("./pages/reseller/profile"));
const ResellersListPage = lazyPage(() => import("./pages/resellers-list"));
const ResellerDetailPage = lazyPage(() => import("./pages/resellers-list/detail"));

const RoleBasedDashboard = () => {
  const user = useSelector((state) => state.auth.user);

  if (user?.role === "RESELLER") {
    return <ResellerDashboardPage />;
  }

  return (
    <PermissionRoute permission={FeaturePermission.DASHBOARD}>
      <DashboardPage />
    </PermissionRoute>
  );
};

export const routes = createBrowserRouter([
  {
    path: "/",
    element: (
      <PrivateRoute>
        <Layout />
      </PrivateRoute>
    ),
    children: [
      {
        path: "/",
        element: <RoleBasedDashboard />,
      },
      {
        path: "/ai-report",
        element: (
          <PermissionRoute permission={FeaturePermission.AI_REPORT}>
            <AiReportPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/media",
        element: (
          <PermissionRoute permission={FeaturePermission.MEDIA_MANAGEMENT}>
            <MediaPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/ai-live-feed",
        element: (
          <PermissionRoute permission={FeaturePermission.AI_LIVE_FEED}>
            <AiLiveFeedPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/ai-sales-direction",
        element: (
          <PermissionRoute permission={FeaturePermission.AI_SALES_DIRECTION}>
            <AiSalesDirectionPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/statistics",
        element: (
          <PermissionRoute permission={FeaturePermission.STATS}>
            <StatisticsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/connected-apps",
        element: (
          <PermissionRoute permission={FeaturePermission.CONNECTED_APPS}>
            <ConnectedAppsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/banners-offers",
        element: (
          <PermissionRoute
            permission={FeaturePermission.BANNERS_OFFERS_MARKETING}
          >
            <BannersOffersPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/top-products",
        element: (
          <PermissionRoute permission={FeaturePermission.SETTINGS}>
            <TopProductsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/top-products/create",
        element: (
          <PermissionRoute permission={FeaturePermission.SETTINGS}>
            <TopProductsCreatePage />
          </PermissionRoute>
        ),
      },
      {
        path: "/top-products/:id/edit",
        element: (
          <PermissionRoute permission={FeaturePermission.THEME_MANAGEMENT}>
            <TopProductsEditPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/categories",
        element: (
          <PermissionRoute permission={FeaturePermission.CATEGORY}>
            <CategoriesPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/categories/create",
        element: (
          <PermissionRoute permission={FeaturePermission.CATEGORY}>
            <CreateCategoryPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/categories/:id/edit",
        element: (
          <PermissionRoute permission={FeaturePermission.CATEGORY}>
            <CategoryEditPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/products",
        element: (
          <PermissionRoute permission={FeaturePermission.PRODUCTS}>
            <ProductsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/products/create",
        element: (
          <PermissionRoute permission={FeaturePermission.PRODUCTS}>
            <CreateProductPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/products/bulk-upload",
        element: (
          <PermissionRoute permission={FeaturePermission.PRODUCT_BULK_UPLOAD}>
            <BulkUploadPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/products/:id",
        element: (
          <PermissionRoute permission={FeaturePermission.PRODUCTS}>
            <ProductViewPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/products/:id/edit",
        element: (
          <PermissionRoute permission={FeaturePermission.PRODUCTS}>
            <ProductEditPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/inventory",
        element: (
          <PermissionRoute permission={FeaturePermission.INVENTORY_MANAGEMENT}>
            <InventoryPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/inventory/:id/history",
        element: (
          <PermissionRoute permission={FeaturePermission.INVENTORY_HISTORY}>
            <InventoryHistoryPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/flash-sell",
        element: (
          <PermissionRoute permission={FeaturePermission.FLASH_SELL}>
            <FlashSellPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/customers",
        element: (
          <PermissionRoute permission={FeaturePermission.CUSTOMERS}>
            <CustomersPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/customers/create",
        element: (
          <PermissionRoute permission={FeaturePermission.CUSTOMERS}>
            <CreateCustomerPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/customers/:id",
        element: (
          <PermissionRoute permission={FeaturePermission.CUSTOMERS}>
            <CustomerDetailsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/orders",
        element: (
          <PermissionRoute permission={FeaturePermission.ORDERS}>
            <OrdersPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/invoices",
        element: (
          <PermissionRoute permission={FeaturePermission.ORDER_INVOICE_FINANCE}>
            <InvoicesPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/invoices/create",
        element: (
          <PermissionRoute
            permission={FeaturePermission.SALE_INVOICE_MANAGEMENT}
          >
            <CreateInvoicePage />
          </PermissionRoute>
        ),
      },
      {
        path: "/invoices/:id/edit",
        element: (
          <PermissionRoute
            permission={FeaturePermission.SALE_INVOICE_MANAGEMENT}
          >
            <SaleInvoiceEditPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/invoices/:id",
        element: (
          <PermissionRoute
            permission={FeaturePermission.SALE_INVOICE_MANAGEMENT}
          >
            <SaleInvoiceDetailsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/recurring-invoices",
        element: (
          <PermissionRoute
            permission={FeaturePermission.SALE_INVOICE_MANAGEMENT}
          >
            <RecurringInvoicesPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/credit-notes",
        element: (
          <PermissionRoute permission={FeaturePermission.ORDER_INVOICE_FINANCE}>
            <CreditNotesPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/credit-notes/create",
        element: (
          <PermissionRoute permission={FeaturePermission.ORDER_INVOICE_FINANCE}>
            <CreateCreditNotePage />
          </PermissionRoute>
        ),
      },
      {
        path: "/credit-notes/:id",
        element: (
          <PermissionRoute permission={FeaturePermission.ORDER_INVOICE_FINANCE}>
            <CreditNoteDetailsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/orders/create",
        element: (
          <PermissionRoute permission={FeaturePermission.ORDER_CREATION_MANUAL}>
            <CreateOrderPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/orders/track",
        element: (
          <PermissionRoute permission={FeaturePermission.ORDER_TRACKING}>
            <OrderTrackPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/orders/:id",
        element: (
          <PermissionRoute permission={FeaturePermission.ORDERS}>
            <OrderViewPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/orders/:id/edit",
        element: (
          <PermissionRoute permission={FeaturePermission.ORDER_EDIT}>
            <OrderEditPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/fraud",
        element: (
          <PermissionRoute permission={FeaturePermission.FRUAD_CHECKER}>
            <FraudPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/banners",
        element: (
          <PermissionRoute permission={FeaturePermission.BANNERS}>
            <BannerPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/banners/create",
        element: (
          <PermissionRoute permission={FeaturePermission.BANNERS}>
            <CreateBannerPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/banners/:id/edit",
        element: (
          <PermissionRoute permission={FeaturePermission.BANNERS}>
            <BannerEditPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/promocodes",
        element: (
          <PermissionRoute permission={FeaturePermission.PROMOCODES}>
            <PromocodePage />
          </PermissionRoute>
        ),
      },
      {
        path: "/promocodes/create",
        element: (
          <PermissionRoute permission={FeaturePermission.PROMOCODES}>
            <CreatePromocodePage />
          </PermissionRoute>
        ),
      },
      {
        path: "/promocodes/:id/edit",
        element: (
          <PermissionRoute permission={FeaturePermission.PROMOCODES}>
            <PromocodeEditPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/help",
        element: (
          <PermissionRoute permission={FeaturePermission.HELP}>
            <HelpPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/help/create",
        element: (
          <PermissionRoute permission={FeaturePermission.HELP}>
            <CreateHelpPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/help/:id",
        element: (
          <PermissionRoute permission={FeaturePermission.HELP}>
            <HelpDetailPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/reviews",
        element: (
          <PermissionRoute permission={FeaturePermission.REVIEW}>
            <ReviewsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/reviews/:id",
        element: (
          <PermissionRoute permission={FeaturePermission.REVIEW}>
            <ReviewDetailPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/settings",
        element: (
          <PermissionRoute permission={FeaturePermission.SETTINGS}>
            <SettingsPage />
          </PermissionRoute>
        ), // add settings route
      },
      {
        path: "/manage-users",
        element: (
          <PermissionRoute permission={FeaturePermission.STAFF}>
            <ManageUsersPage />
          </PermissionRoute>
        ), // add manage users route
      },
      {
        path: "/manage-users/create",
        element: (
          <PermissionRoute permission={FeaturePermission.STAFF}>
            <CreateUserPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/manage-users/edit/:id",
        element: (
          <PermissionRoute permission={FeaturePermission.STAFF}>
            <EditUserPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/manage-users/permissions/:id",
        element: (
          <PermissionRoute permission={FeaturePermission.STAFF}>
            <PermissionManagerPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/manage-users/activity-logs",
        element: (
          <PermissionRoute permission={FeaturePermission.LOG_ACTIVITY}>
            <ActivityLogsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/resellers",
        element: (
          <PermissionRoute permission={FeaturePermission.STAFF}>
            <ResellersListPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/resellers/:id",
        element: (
          <PermissionRoute permission={FeaturePermission.STAFF}>
            <ResellerDetailPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/reseller",
        element: <ResellerDashboardPage />,
      },
      {
        path: "/reseller/profile",
        element: <ResellerProfilePage />,
      },
      {
        path: "/privacy-policy",
        element: (
          <PermissionRoute
            permission={FeaturePermission.PRIVACY_POLICY_MANAGEMENT}
          >
            <PrivacyPolicyPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/privacy-policy/create",
        element: (
          <PermissionRoute
            permission={FeaturePermission.PRIVACY_POLICY_MANAGEMENT}
          >
            <CreatePrivacyPolicyPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/privacy-policy/edit",
        element: (
          <PermissionRoute
            permission={FeaturePermission.PRIVACY_POLICY_MANAGEMENT}
          >
            <EditPrivacyPolicyPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/terms-conditions",
        element: (
          <PermissionRoute
            permission={FeaturePermission.TERMS_CONDITIONS_MANAGEMENT}
          >
            <TermsConditionsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/terms-conditions/create",
        element: (
          <PermissionRoute
            permission={FeaturePermission.TERMS_CONDITIONS_MANAGEMENT}
          >
            <CreateTermsConditionsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/terms-conditions/edit",
        element: (
          <PermissionRoute
            permission={FeaturePermission.TERMS_CONDITIONS_MANAGEMENT}
          >
            <EditTermsConditionsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/refund-policy",
        element: (
          <PermissionRoute
            permission={FeaturePermission.REFUND_POLICY_MANAGEMENT}
          >
            <RefundPolicyPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/refund-policy/create",
        element: (
          <PermissionRoute
            permission={FeaturePermission.REFUND_POLICY_MANAGEMENT}
          >
            <CreateRefundPolicyPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/refund-policy/edit",
        element: (
          <PermissionRoute
            permission={FeaturePermission.REFUND_POLICY_MANAGEMENT}
          >
            <EditRefundPolicyPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/steadfast",
        element: (
          <PermissionRoute permission={FeaturePermission.STEARDFAST}>
            <SteadfastPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/pathao",
        element: (
          <PermissionRoute permission={FeaturePermission.PATHAO}>
            <PathaoPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/redx",
        element: (
          <PermissionRoute permission={FeaturePermission.REDX}>
            <RedXPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/notifications",
        element: (
          <PermissionRoute permission={FeaturePermission.NOTIFICATION_SETTINGS}>
            <NotificationsPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/upgrade-plan",
        element: (
          <PermissionRoute permission={FeaturePermission.SETTINGS}>
            <UpgradePlanPage />
          </PermissionRoute>
        ),
      },
      {
        path: "/domain-finder",
        element: (
          <PermissionRoute permission={FeaturePermission.CUSTOM_DOMAIN}>
            <DomainFinderPage />
          </PermissionRoute>
        ),
      },
    ],
  },
  {
    path: "/superadmin",
    element: (
      <SuperAdminPrivateRoute>
        <SuperAdminLayout />
      </SuperAdminPrivateRoute>
    ),
    children: [
      {
        path: "/superadmin",
        element: (
          <SuperAdminPrivateRoute>
            <SuperAdminOverviewPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/earnings",
        element: (
          <SuperAdminPrivateRoute>
            <SuperAdminEarningsPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/customers",
        element: (
          <SuperAdminPrivateRoute>
            <SuperAdminCustomersPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/customers/create",
        element: (
          <SuperAdminPrivateRoute>
            <SuperAdminCustomerCreatePage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/customers/:id",
        element: (
          <SuperAdminPrivateRoute>
            <SuperAdminCustomerDetailPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/customers/edit/:id",
        element: (
          <SuperAdminPrivateRoute>
            <SuperAdminCustomerEditPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/support",
        element: (
          <SuperAdminPrivateRoute>
            <SuperAdminSupportPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/support/:id",
        element: (
          <SuperAdminPrivateRoute>
            <SuperAdminSupportDetailPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/packages",
        element: (
          <SuperAdminPrivateRoute>
            <PackageManagementPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/packages/create",
        element: (
          <SuperAdminPrivateRoute>
            <PackageCreatePage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/packages/:id",
        element: (
          <SuperAdminPrivateRoute>
            <PackageDetailPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/packages/:id/edit",
        element: (
          <SuperAdminPrivateRoute>
            <PackageEditPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/themes",
        element: (
          <SuperAdminPrivateRoute>
            <ThemeManagementPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/themes/create",
        element: (
          <SuperAdminPrivateRoute>
            <ThemeCreatePage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/themes/:id",
        element: (
          <SuperAdminPrivateRoute>
            <ThemeDetailPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/themes/:id/edit",
        element: (
          <SuperAdminPrivateRoute>
            <ThemeEditPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/invoices",
        element: (
          <SuperAdminPrivateRoute>
            <InvoiceManagementPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/superadmins",
        element: (
          <SuperAdminPrivateRoute>
            <SuperAdminSuperadminsPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/superadmins/:id",
        element: (
          <SuperAdminPrivateRoute>
            <SuperAdminSuperadminDetailPage />
          </SuperAdminPrivateRoute>
        ),
      },
      {
        path: "/superadmin/profile",
        element: (
          <SuperAdminPrivateRoute>
            <SuperAdminProfilePage />
          </SuperAdminPrivateRoute>
        ),
      },
    ],
  },

  // { path: "/superadmin/login", element: <SuperAdminLoginPage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/reseller-inactive", element: <ResellerInactiveInfoPage /> },
  // { path: "/sign-in", element: <LoginPage /> },
  // { path: "/login", element: <UnifiedLoginPage /> },
  { path: "/register", element: <RegisterPage /> },
  { path: "/forgot-password", element: <ForgotPasswordRequestPage /> },
  {
    path: "/forgot-password/check-email",
    element: <CheckResetPasswordEmailPage />,
  },
  { path: "/reset-password", element: <ResetPasswordPage /> },
  { path: "*", element: <ErrorPage /> },
], { basename: "/admin" });
