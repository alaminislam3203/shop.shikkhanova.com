import { authGuard } from '@/server/auth/guards';
import {
  ActivityAction,
  ActivityEntity,
  SystemUserRole,
} from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';
import type { RouteDef } from '@/server/http/router';
import { formFields, getFile, saveUploadedFile } from '@/server/upload/storage';
import { findOneSuperadmin, loginSuperadmin } from '../superadmin/service';
import * as systemuserService from './service';

const routes: RouteDef[] = [
  // ======================== AuthController (/auth/*) ========================
  {
    method: 'POST',
    path: '/auth/login',
    status: 200,
    handler: async (ctx) => {
      const dto = await ctx.body<{ email: string; password: string }>();
      return systemuserService.loginSystemuser(dto);
    },
  },
  {
    method: 'POST',
    path: '/auth/superadmin/login',
    status: 200,
    handler: async (ctx) => {
      const dto = await ctx.body<{ email: string; password: string }>();
      return loginSuperadmin(dto);
    },
  },
  {
    method: 'GET',
    path: '/auth/me',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (!user.userId || Number.isNaN(Number(user.userId))) {
        return { success: false, message: 'User not found - invalid user ID' };
      }
      if (user.role === 'SUPER_ADMIN' || user.isSuperAdmin) {
        const superadmin = await findOneSuperadmin(user.userId);
        return { success: true, data: superadmin };
      }
      const sysUser = await systemuserService.findOneSystemuser(user.userId);
      return { success: true, data: sysUser };
    },
  },
  {
    method: 'PATCH',
    path: '/auth/me',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (!user.userId || Number.isNaN(Number(user.userId))) {
        return { success: false, message: 'User not found - invalid user ID' };
      }

      const contentType = ctx.req.headers.get('content-type') || '';
      let dto: Record<string, any> = {};
      if (contentType.includes('multipart/form-data')) {
        const form = await ctx.formData();
        dto = formFields(form);
        const file = getFile(form, 'avatar');
        if (file) {
          const saved = await saveUploadedFile(file, 'avatars', 'avatar');
          dto.photo = saved.url;
          dto.avatar = saved.url;
        }
      } else {
        dto = await ctx.body<Record<string, any>>();
      }

      const updated = await systemuserService.updateSystemuser(
        user.userId,
        dto,
      );
      return { success: true, data: updated };
    },
  },
  {
    method: 'POST',
    path: '/auth/forget-password',
    status: 200,
    handler: async (ctx) => {
      const dto = await ctx.body<{ email: string }>();
      return systemuserService.forgotSystemuserPassword(dto.email);
    },
  },
  {
    method: 'POST',
    path: '/auth/forget-password/:userId/:token',
    status: 200,
    handler: async (ctx) => {
      const dto = await ctx.body<{
        password: string;
        confirmPassword: string;
      }>();
      return systemuserService.resetSystemuserPassword(
        +ctx.params.userId,
        ctx.params.token,
        dto,
      );
    },
  },
  {
    method: 'POST',
    path: '/auth/refresh-token',
    status: 200,
    handler: async (ctx) => {
      const body = await ctx.body<{ refreshToken: string }>();
      if (!body.refreshToken) {
        return { success: false, message: 'Refresh token is required' };
      }
      try {
        const tokens = await systemuserService.refreshSystemuserToken(
          body.refreshToken,
        );
        return { success: true, data: tokens };
      } catch (error) {
        return {
          success: false,
          message:
            error instanceof Error ? error.message : 'Failed to refresh token',
        };
      }
    },
  },

  // ==================== SystemuserController (/systemuser/*) ====================
  {
    method: 'POST',
    path: '/systemuser/create-system-owner',
    status: 201,
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      const dto = await ctx.body<Record<string, any>>();
      dto.role = SystemUserRole.SYSTEM_OWNER;
      const creatorCompanyId = await ctx.companyId();
      return systemuserService.createSystemuser(
        dto,
        creatorCompanyId,
        user.role as SystemUserRole,
        user.userId,
      );
    },
  },
  {
    method: 'POST',
    path: '/systemuser',
    status: 201,
    handler: async (ctx) => {
      const auth = await ctx.auth();
      const dto = await ctx.body<Record<string, any>>();
      const creatorCompanyId = await ctx.companyId();
      return systemuserService.createSystemuser(
        dto,
        creatorCompanyId,
        auth?.role as SystemUserRole | undefined,
        auth?.userId,
      );
    },
  },
  {
    method: 'POST',
    path: '/systemuser/login',
    status: 200,
    handler: async (ctx) => {
      const dto = await ctx.body<{ email: string; password: string }>();
      return systemuserService.loginSystemuser(dto);
    },
  },
  {
    method: 'GET',
    path: '/systemuser',
    handler: async (ctx) => {
      const auth = await ctx.auth();
      if (
        auth?.role === 'SUPER_ADMIN' ||
        auth?.role === SystemUserRole.SUPER_ADMIN
      ) {
        return systemuserService.findAllSystemusers(undefined);
      }
      const companyId = await ctx.companyId();
      return systemuserService.findAllSystemusers(companyId);
    },
  },
  {
    method: 'GET',
    path: '/systemuser/activity-logs',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      const isPrivileged =
        user.role === SystemUserRole.SYSTEM_OWNER ||
        user.role === SystemUserRole.SUPER_ADMIN ||
        user.role === 'SUPER_ADMIN';

      const filters: any = {};
      if (!isPrivileged) {
        filters.performedByUserId = user.userId;
        filters.targetUserId = user.userId;
      } else {
        const performedBy = ctx.query.get('performedByUserId');
        const targetUser = ctx.query.get('targetUserId');
        if (performedBy) filters.performedByUserId = +performedBy;
        if (targetUser) filters.targetUserId = +targetUser;
      }

      const action = ctx.query.get('action');
      const entity = ctx.query.get('entity');
      const startDate = ctx.query.get('startDate');
      const endDate = ctx.query.get('endDate');
      const limit = ctx.query.get('limit');
      const offset = ctx.query.get('offset');

      if (action) filters.action = action as ActivityAction;
      if (entity) filters.entity = entity as ActivityEntity;
      if (startDate) filters.startDate = new Date(startDate);
      if (endDate) filters.endDate = new Date(endDate);
      if (limit) filters.limit = +limit;
      if (offset) filters.offset = +offset;

      const filterCompanyId =
        user.role === 'SUPER_ADMIN' || user.role === SystemUserRole.SUPER_ADMIN
          ? undefined
          : (await ctx.companyId()) || '';

      return systemuserService.getActivityLogs(filterCompanyId, filters);
    },
  },
  {
    method: 'GET',
    path: '/systemuser/activity-logs/:id',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      const filterCompanyId =
        user.role === 'SUPER_ADMIN' || user.role === SystemUserRole.SUPER_ADMIN
          ? undefined
          : (await ctx.companyId()) || '';

      const activityLog = await systemuserService.getActivityLogById(
        +ctx.params.id,
        filterCompanyId,
      );
      if (!activityLog) throw NotFound('Activity log not found');

      if (
        user.role !== SystemUserRole.SYSTEM_OWNER &&
        user.role !== SystemUserRole.SUPER_ADMIN &&
        user.role !== 'SUPER_ADMIN'
      ) {
        if (
          activityLog.performedByUserId !== user.userId &&
          activityLog.targetUserId !== user.userId
        ) {
          throw BadRequest('You can only view your own activity logs');
        }
      }
      return activityLog;
    },
  },
  {
    method: 'GET',
    path: '/systemuser/:id',
    handler: async (ctx) => {
      const auth = await ctx.auth();
      if (
        auth?.role === 'SUPER_ADMIN' ||
        auth?.role === SystemUserRole.SUPER_ADMIN
      ) {
        return systemuserService.findOneSystemuser(+ctx.params.id, undefined);
      }
      const companyId = await ctx.companyId();
      return systemuserService.findOneSystemuser(+ctx.params.id, companyId);
    },
  },
  {
    method: 'PATCH',
    path: '/systemuser/:id/revert-package',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      const id = +ctx.params.id;
      if (
        user.userId !== id &&
        user.role !== 'SUPER_ADMIN' &&
        user.role !== SystemUserRole.SUPER_ADMIN
      ) {
        throw BadRequest('You can only revert your own package');
      }
      const filterCompanyId =
        user.role === 'SUPER_ADMIN' || user.role === SystemUserRole.SUPER_ADMIN
          ? undefined
          : await ctx.companyId();
      return systemuserService.revertToPreviousPackage(
        id,
        filterCompanyId,
        user.userId,
      );
    },
  },
  {
    method: 'PATCH',
    path: '/systemuser/:id',
    handler: async (ctx) => {
      const auth = await ctx.auth();
      const dto = await ctx.body<Record<string, any>>();
      const filterCompanyId =
        auth?.role === 'SUPER_ADMIN' || auth?.role === SystemUserRole.SUPER_ADMIN
          ? undefined
          : await ctx.companyId();
      return systemuserService.updateSystemuser(
        +ctx.params.id,
        dto,
        filterCompanyId,
        auth?.userId,
      );
    },
  },
  {
    method: 'DELETE',
    path: '/systemuser/:id',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      const filterCompanyId =
        user.role === 'SUPER_ADMIN' || user.role === SystemUserRole.SUPER_ADMIN
          ? undefined
          : await ctx.companyId();
      return systemuserService.removeSystemuser(
        +ctx.params.id,
        filterCompanyId,
        user.userId,
      );
    },
  },
  {
    method: 'PATCH',
    path: '/systemuser/:id/permissions',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (
        user.role !== SystemUserRole.SYSTEM_OWNER &&
        user.role !== SystemUserRole.SUPER_ADMIN &&
        user.role !== 'SUPER_ADMIN'
      ) {
        throw BadRequest(
          'Only System Owners and Super Admins can assign permissions',
        );
      }
      const dto = await ctx.body<{ permissions: string[] }>();
      const filterCompanyId =
        user.role === 'SUPER_ADMIN' || user.role === SystemUserRole.SUPER_ADMIN
          ? undefined
          : await ctx.companyId();
      return systemuserService.assignPermissions(
        +ctx.params.id,
        dto.permissions,
        filterCompanyId,
        user.permissions || [],
        user.userId,
      );
    },
  },
  {
    method: 'GET',
    path: '/systemuser/:id/permissions',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      const id = +ctx.params.id;
      if (
        user.role !== SystemUserRole.SYSTEM_OWNER &&
        user.role !== SystemUserRole.SUPER_ADMIN &&
        user.role !== 'SUPER_ADMIN'
      ) {
        if (user.userId !== id) {
          throw BadRequest('You can only view your own permissions');
        }
      }
      const filterCompanyId =
        user.role === 'SUPER_ADMIN' || user.role === SystemUserRole.SUPER_ADMIN
          ? undefined
          : await ctx.companyId();
      const target = await systemuserService.findOneSystemuser(
        id,
        filterCompanyId,
      );
      return {
        statusCode: 200,
        data: {
          userId: target.id,
          permissions: target.permissions || [],
        },
      };
    },
  },

  // ==================== DomainController (/settings/domain/*) ====================
  {
    method: 'POST',
    path: '/settings/domain',
    status: 200,
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      const body = await ctx.body<{ customDomain: string }>();
      const domain = body.customDomain
        ? systemuserService.normalizeCustomDomain(body.customDomain)
        : '';

      const updated = await systemuserService.updateSystemuser(user.userId, {
        customDomain: domain || null,
      });

      systemuserService
        .provisionCustomDomainInRailway(user.userId)
        .catch((err) => console.error('provisionCustomDomainInRailway:', err));

      const cnameTarget =
        process.env.MAIN_DOMAIN || 'console.innowavecart.app';

      return {
        success: true,
        message:
          'Custom domain saved. Add the DNS records below; verification and SSL will run automatically.',
        data: {
          customDomain: updated.customDomain,
          status: updated.customDomainStatus,
          verificationRequired: {
            cname: { host: 'www', target: cnameTarget },
            txt: updated.customDomain
              ? {
                  name: systemuserService.TXT_VERIFICATION_PREFIX,
                  value: updated.customDomainVerificationCode,
                  fullName: `_innowavecart-verify.${updated.customDomain}`,
                }
              : null,
          },
        },
      };
    },
  },
  {
    method: 'GET',
    path: '/settings/domain',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const user = await systemuserService.findOneSystemuser(auth.userId);
      const mainDomain = process.env.MAIN_DOMAIN || 'console.innowavecart.app';
      const platformSubdomain = user.subdomain
        ? `${user.subdomain}.${mainDomain}`
        : null;
      const status = user.customDomainStatus ?? 'pending_dns';
      const needsTxt = status === 'pending_dns' || status === 'pending';

      return {
        subdomain: user.subdomain,
        subdomainEnabled: user.subdomainEnabled ?? true,
        customDomain: user.customDomain,
        customDomainStatus: status,
        customDomainVerifiedAt: user.customDomainVerifiedAt ?? null,
        platformSubdomain,
        verificationRequired: {
          type: 'CNAME',
          value: mainDomain,
          host: '@',
          hostForWww: 'www',
          note: 'Point www (and optionally root) to our storefront. Then add the TXT record for automatic verification.',
          rootNote:
            'For root domain use CNAME flattening or A/ALIAS if your DNS provider supports it.',
        },
        txtVerification:
          needsTxt && user.customDomain && user.customDomainVerificationCode
            ? {
                name: systemuserService.TXT_VERIFICATION_PREFIX,
                value: user.customDomainVerificationCode,
                fullName: `_innowavecart-verify.${user.customDomain}`,
                note: 'Add this TXT record to prove domain ownership. Verification runs automatically every few minutes.',
              }
            : null,
      };
    },
  },
  {
    method: 'POST',
    path: '/settings/domain/subdomain/toggle',
    status: 200,
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      const body = await ctx.body<{ enabled: boolean }>();
      const updated = await systemuserService.updateSystemuser(user.userId, {
        subdomainEnabled: body.enabled,
      });
      return {
        success: true,
        message: 'Platform subdomain preference updated',
        data: {
          subdomain: updated.subdomain,
          subdomainEnabled: updated.subdomainEnabled,
        },
      };
    },
  },
  {
    method: 'POST',
    path: '/settings/domain/verify',
    status: 200,
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const user = await systemuserService.findOneSystemuser(auth.userId);
      if (!user.customDomain) throw BadRequest('No custom domain set');

      const status = user.customDomainStatus;
      if (status === 'active') {
        return {
          success: true,
          status: 'active',
          message: 'Domain is already active.',
        };
      }

      const token = user.customDomainVerificationCode;
      if (!token) {
        throw BadRequest(
          'Verification token missing; try saving the domain again.',
        );
      }

      const verified = await systemuserService.verifyTxtOwnership(
        user.customDomain,
        token,
      );
      if (!verified) {
        return {
          success: false,
          status: status || 'pending_dns',
          message:
            'TXT record not found or value does not match. Add the TXT record and try again, or wait for automatic verification.',
        };
      }

      await systemuserService.setCustomDomainVerified(auth.userId);

      if (systemuserService.isCloudflareConfigured()) {
        const result = await systemuserService.addCloudflareCustomHostname(
          user.customDomain,
        );
        await systemuserService.setCustomDomainSslProvisioning(
          auth.userId,
          result?.id ?? null,
        );
        if (result?.id) {
          await systemuserService.setCloudflareHostnameId(
            auth.userId,
            result.id,
          );
        }
        return {
          success: true,
          status: 'ssl_provisioning',
          message:
            'Domain verified. SSL is being provisioned; the domain will become active shortly.',
        };
      }

      await systemuserService.setCustomDomainActive(auth.userId);
      return {
        success: true,
        status: 'active',
        message: 'Domain verified and activated.',
      };
    },
  },
];

export default routes;
