import type { RouteDef } from '@/server/http/router';
import * as trackingService from './service';

const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/track/:trackingId',
    handler: async (ctx) => {
      const data = await trackingService.trackAnywhere(ctx.params.trackingId);
      return {
        statusCode: 200,
        message:
          data.courier !== 'Unknown' ? 'Tracking found' : 'Tracking not found',
        data,
      };
    },
  },
];

export default routes;
