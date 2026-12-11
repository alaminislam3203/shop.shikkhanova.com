import { RouteDef } from '../../http/router';

// Ported from merxo-hub-bakend/src/health/health.controller.ts
const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/health',
    handler: () => ({
      status: 'ok',
      env: process.env.NODE_ENV ?? 'unknown',
      uptime: process.uptime(),
      timestamp: Date.now(),
    }),
  },
];

export default routes;
