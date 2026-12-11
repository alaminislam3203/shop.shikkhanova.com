import { authGuard } from '@/server/auth/guards';
import type { RouteDef } from '@/server/http/router';
import { getEarningsOverview } from './service';

const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/earnings',
    handler: async (ctx) => {
      await authGuard(ctx);
      return getEarningsOverview();
    },
  },
];

export default routes;
