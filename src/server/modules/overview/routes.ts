import { authGuard } from '@/server/auth/guards';
import type { RouteDef } from '@/server/http/router';
import { getOverview } from './service';

const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/overview',
    handler: async (ctx) => {
      await authGuard(ctx);
      return getOverview();
    },
  },
];

export default routes;
