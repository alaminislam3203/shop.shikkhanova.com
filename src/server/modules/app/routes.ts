import { RouteDef } from '../../http/router';

// Ported from merxo-hub-bakend/src/app.controller.ts
const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/',
    handler: () => 'Hello World!',
  },
];

export default routes;
