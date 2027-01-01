import { authGuard, intParam, requireCompanyId } from '@/server/auth/guards';
import { BadRequest } from '@/server/http/errors';
import type { RouteDef } from '@/server/http/router';
import { formFields, getFile, saveUploadedFile } from '@/server/upload/storage';
import * as usersService from './service';

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/users/register',
    status: 201,
    handler: async (ctx) => {
      const body = await ctx.body<usersService.CreateUserInput & { companyId?: string }>();
      const companyId = body.companyId || ctx.query.get('companyId') || undefined;
      if (!companyId) throw BadRequest('CompanyId is required');
      if (!body.password) throw BadRequest('Password is required');
      const { companyId: _ignored, ...createUserDto } = body;

      const user = await usersService.createUser(createUserDto, companyId);

      let accessToken: string | undefined;
      let safeUser: any = user;
      try {
        const loginResult = await usersService.loginUser(
          createUserDto.email,
          createUserDto.password,
          companyId,
        );
        accessToken = loginResult.accessToken;
        safeUser = loginResult.user;
      } catch (e) {
        console.error('Auto-login after register failed:', e);
      }

      return {
        statusCode: 201,
        message: 'User registered successfully',
        data: user,
        ...(accessToken && safeUser ? { accessToken, user: safeUser } : {}),
      };
    },
  },
  {
    method: 'POST',
    path: '/users/login',
    status: 200,
    handler: async (ctx) => {
      const body = await ctx.body<{ email: string; password: string; companyId: string }>();
      const companyId = body.companyId || ctx.query.get('companyId') || '';
      if (!body.email || !body.password || !companyId) {
        throw BadRequest('email, password and companyId are required');
      }
      const { accessToken, user } = await usersService.loginUser(
        body.email,
        body.password,
        companyId,
      );
      return {
        statusCode: 200,
        message: 'Login successful',
        accessToken,
        user,
      };
    },
  },
  {
    method: 'POST',
    path: '/users/forgot-password',
    status: 200,
    handler: async (ctx) => {
      const body = await ctx.body<{ email: string; companyId?: string }>();
      const companyId = body.companyId || ctx.query.get('companyId') || undefined;
      if (!companyId) throw BadRequest('CompanyId is required');
      const result = await usersService.requestPasswordReset(body.email, companyId);
      return {
        statusCode: 200,
        message: result.message,
        data: { success: result.success, message: result.message },
      };
    },
  },
  {
    method: 'POST',
    path: '/users/verify-reset-otp',
    status: 200,
    handler: async (ctx) => {
      const body = await ctx.body<{
        email: string;
        code: string;
        companyId?: string;
      }>();
      const companyId = body.companyId || ctx.query.get('companyId') || undefined;
      if (!companyId) throw BadRequest('CompanyId is required');
      const result = await usersService.verifyResetOtp(
        body.email,
        body.code,
        companyId,
      );
      return {
        statusCode: 200,
        message: result.message,
        data: result,
      };
    },
  },
  {
    method: 'POST',
    path: '/users/reset-password-otp',
    status: 200,
    handler: async (ctx) => {
      const body = await ctx.body<{
        email: string;
        code: string;
        password: string;
        confirmPassword: string;
        companyId?: string;
      }>();
      const companyId = body.companyId || ctx.query.get('companyId') || undefined;
      if (!companyId) throw BadRequest('CompanyId is required');
      const result = await usersService.resetPasswordWithOtp(
        body.email,
        body.code,
        body.password,
        body.confirmPassword,
        companyId,
      );
      return {
        statusCode: 200,
        message: result.message,
        data: result,
      };
    },
  },
  {
    method: 'POST',
    path: '/users/reset-password/:userId/:token',
    status: 200,
    handler: async (ctx) => {
      const userId = intParam(ctx, 'userId');
      const token = ctx.params.token;
      const body = await ctx.body<{
        password: string;
        confirmPassword: string;
        companyId?: string;
      }>();
      const companyId = body.companyId || ctx.query.get('companyId') || undefined;
      if (!companyId) throw BadRequest('CompanyId is required');
      const result = await usersService.resetPassword(
        userId,
        token,
        body.password,
        body.confirmPassword,
        companyId,
      );
      return {
        statusCode: 200,
        message: result.message,
        data: result,
      };
    },
  },
  {
    method: 'POST',
    path: '/users/initial-set-password',
    status: 200,
    handler: async (ctx) => {
      const body = await ctx.body<{
        email: string;
        password: string;
        confirmPassword: string;
        orderId?: number;
        companyId?: string;
      }>();
      const companyId = body.companyId || ctx.query.get('companyId') || undefined;
      if (!companyId) throw BadRequest('CompanyId is required');
      const result = await usersService.initialSetPassword({
        email: body.email,
        companyId,
        password: body.password,
        confirmPassword: body.confirmPassword,
        orderId: body.orderId,
      });
      return {
        statusCode: 200,
        message: result.message,
        data: result,
      };
    },
  },
  {
    method: 'POST',
    path: '/users',
    status: 201,
    handler: async (ctx) => {
      const body = await ctx.body<usersService.CreateUserInput & { companyId?: string }>();
      const companyId = body.companyId || ctx.query.get('companyId') || undefined;
      if (!companyId) throw BadRequest('CompanyId is required');
      const { companyId: _ignored, ...createUserDto } = body;

      const user = await usersService.createUser(createUserDto, companyId);

      let accessToken: string | undefined;
      let safeUser: any = user;
      if (createUserDto.password) {
        try {
          const loginResult = await usersService.loginUser(
            createUserDto.email,
            createUserDto.password,
            companyId,
          );
          accessToken = loginResult.accessToken;
          safeUser = loginResult.user;
        } catch (e) {
          console.error('Auto-login after user create failed:', e);
        }
      }

      return {
        statusCode: 201,
        message: 'User created',
        data: user,
        ...(accessToken && safeUser ? { accessToken, user: safeUser } : {}),
      };
    },
  },
  {
    method: 'GET',
    path: '/users/me',
    status: 200,
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const user =
        auth.userEntity && auth.userEntity.companyId === companyId
          ? auth.userEntity
          : await usersService.findOneUser(auth.userId, companyId);
      return {
        statusCode: 200,
        message: 'Current user fetched',
        data: user,
      };
    },
  },
  {
    method: 'PATCH',
    path: '/users/me',
    status: 200,
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const contentType = ctx.req.headers.get('content-type') || '';
      let dto: usersService.UpdateUserInput = {};
      if (contentType.includes('multipart/form-data')) {
        const form = await ctx.formData();
        dto = formFields(form) as usersService.UpdateUserInput;
        const file = getFile(form, 'avatar');
        if (file) {
          const saved = await saveUploadedFile(file, 'avatars', 'avatar');
          dto.avatar = saved.url;
        }
      } else {
        dto = await ctx.body<usersService.UpdateUserInput>();
      }

      const updated = await usersService.updateUser(auth.userId, dto, companyId);
      return {
        statusCode: 200,
        message: 'Profile updated',
        data: updated,
      };
    },
  },
  {
    method: 'GET',
    path: '/users',
    status: 200,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const filters: usersService.UserFilters = {};
      const isBanned = ctx.query.get('isBanned');
      const isActive = ctx.query.get('isActive');
      const successfulOrders = ctx.query.get('successfulOrders');
      const cancelledOrders = ctx.query.get('cancelledOrders');
      if (isBanned !== null) filters.isBanned = isBanned === 'true';
      if (isActive !== null) filters.isActive = isActive === 'true';
      if (successfulOrders === 'has' || successfulOrders === 'none') {
        filters.successfulOrders = successfulOrders;
      }
      if (cancelledOrders === 'has' || cancelledOrders === 'none') {
        filters.cancelledOrders = cancelledOrders;
      }
      const users = await usersService.findAllUsers(
        companyId,
        Object.keys(filters).length ? filters : undefined,
      );
      return {
        statusCode: 200,
        message: 'Users list fetched',
        data: users,
      };
    },
  },
  {
    method: 'GET',
    path: '/users/:id',
    status: 200,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const user = await usersService.findOneUser(id, companyId);
      return { statusCode: 200, message: 'User fetched', data: user };
    },
  },
  {
    method: 'PATCH',
    path: '/users/:id',
    status: 200,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const dto = await ctx.body<usersService.UpdateUserInput>();
      const updated = await usersService.updateUser(id, dto, companyId);
      return {
        statusCode: 200,
        message: 'User updated',
        data: updated,
      };
    },
  },
  {
    method: 'PATCH',
    path: '/users/:id/ban',
    status: 200,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const dto = await ctx.body<{ reason?: string }>();
      const banned = await usersService.banUser(id, companyId, dto?.reason);
      return { statusCode: 200, message: 'User banned', data: banned };
    },
  },
  {
    method: 'PATCH',
    path: '/users/:id/unban',
    status: 200,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const unbanned = await usersService.unbanUser(id, companyId);
      return {
        statusCode: 200,
        message: 'User unbanned',
        data: unbanned,
      };
    },
  },
  {
    method: 'DELETE',
    path: '/users/:id',
    status: 200,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      await usersService.removeUser(id, companyId);
      return { statusCode: 200, message: 'User removed' };
    },
  },
];

export default routes;
