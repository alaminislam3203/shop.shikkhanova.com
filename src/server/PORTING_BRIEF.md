# Backend → Next.js Porting Brief (shared by all porting agents)

Goal: port the NestJS backend `d:\MY-PROJECT\Shikkha-Nova\merxo-hub-bakend\src` into the Next.js app
`d:\MY-PROJECT\Shikkha-Nova\Shikkha-Nova-Shop` so the storefront + admin panel + backend become ONE full‑stack app.
The API must stay **100% wire-compatible** (same paths, methods, query params, request bodies, response JSON shapes,
status codes, error messages) because the existing storefront and the admin panel call it. All routes are served under
`/api/backend/*` (e.g. Nest `GET /products/:id` → `GET /api/backend/products/:id`). You only define the path WITHOUT the prefix.

IMPORTANT: there is NO working terminal (run_command fails with "Access is denied"). Use only read_file / write_file / edit_file.
You cannot npm install or build — so write careful, type-correct TypeScript.

## Infrastructure already in place (DO NOT EDIT these files)
- `src/server/entities/*` — all TypeORM entities ported 1:1 (same class names & columns). Import from `@/server/entities`
  (barrel `index.ts`). Enums are in `@/server/entities` too (SystemUserRole, FeaturePermission, InvoiceStatus, ... ).
  Note: Fraudchecker had no entity. TopProducts section+item are in `top-products.entity.ts`; Privacy/Terms/Refund in `policies.entity.ts`;
  SaleInvoice + SaleInvoiceItem in `sale-invoice.entity.ts`.
- `src/server/db/data-source.ts` — `getRepo(Entity)` returns a TypeORM `Repository` (async), `getDataSource()` for transactions / query builder / raw SQL.
- `src/server/http/router.ts` — `RouteDef { method, path, handler, status? }`, `RouteContext`:
  - `ctx.params` (path params, strings), `ctx.query` (URLSearchParams), `await ctx.body()` (JSON), `await ctx.formData()` (multipart),
    `await ctx.auth()` (AuthUser | null), `await ctx.companyId()` (query.companyId > x-company-id header > JWT companyId — same as Nest @CompanyId()).
  - Return any value → JSON. Default status: 201 for POST, 200 otherwise (same as Nest). Use `status: 200` on the RouteDef to mimic `@HttpCode(200)`.
  - Return a `Response` for custom content (files, redirects, text, PDFs).
  - Path syntax: `/products/:id`, static segments automatically win over params (no ordering worries). Trailing `*` = wildcard (`ctx.params['*']`).
- `src/server/http/errors.ts` — `BadRequest(msg)`, `Unauthorized`, `Forbidden`, `NotFound`, `Conflict`, `InternalError` → `throw NotFound('Product not found')`.
  Response shape matches Nest: `{ statusCode, message, error }`.
- `src/server/auth/jwt.ts` — `signJwt(payload, expiresIn)`, `verifyJwt`, `hashPassword(pw) → {hash,salt}`, `verifyPassword(pw, hash, salt)`,
  `AuthUser { userId, companyId, email, name?, role, permissions?, isSuperAdmin? }`. (Same validation logic as Nest JwtStrategy.)
  If the original backend hashes passwords differently (e.g. crypto pbkdf2/scrypt with salt), REPLICATE THE ORIGINAL algorithm exactly in your module
  so existing DB users can still log in — do not rely blindly on hashPassword/verifyPassword. Read the original service.
- `src/server/auth/guards.ts` — `authGuard(ctx)` (= JwtAuthGuard), `permissionGuard(ctx, FeaturePermission.X)` (= JwtAuthGuard+PermissionGuard),
  `superAdminGuard(ctx)`, `requireCompanyId(ctx)`, `intParam(ctx, 'id')` (= ParseIntPipe).
  Routes marked `@Public()` or without guards → don't call guards. Controllers with class-level `@UseGuards(JwtAuthGuard)` → call `authGuard` in every non-public handler.
- `src/server/upload/storage.ts` — `saveUploadedFile(file, subdir, prefix)` → `{ url: '/uploads/<subdir>/<file>', filename, ... }` (replaces multer diskStorage;
  files served at `/uploads/...`), `readUploadedFile(file)` (memoryStorage), `getFile(form, 'field')`, `getFiles(form, 'field')`, `formFields(form)` (non-file fields as object).
  Cloudinary package is available (`cloudinary`) if the original uses it.
- `src/server/mailer/mailer.ts` — `sendMail({to, subject, html, text?})` and `getMailer()` (nodemailer transport; replaces 'MAILER_TRANSPORT' provider).
- `src/server/modules/index.ts` — registry that imports `./<module>/routes` (default export `RouteDef[]`). Already lists every module; YOU must create the files for your modules.

Available npm packages: typeorm, pg, bcryptjs, jsonwebtoken, nodemailer, cloudinary, axios, xlsx, uuid, reflect-metadata (+ Next/React).
NOT available: anything @nestjs/*, class-validator, class-transformer, passport, multer, socket.io (server), cache-manager, cheerio, @google-cloud/vision, resend, cron.
If you absolutely need an extra package, do NOT edit package.json — list it in your final report.

## How to port each module
For module `<name>` create in `src/server/modules/<name>/`:
- `service.ts` — plain exported async functions (or a class with static-free instance created once) porting the Nest service logic faithfully.
  Replace `@InjectRepository(X) repo` with `const repo = await getRepo(X)`. Replace `this.otherService.fn()` with imports.
  You may import services of other modules you own. For modules owned by OTHER agents, don't import their files (they may not exist yet) —
  re-implement the small piece of logic you need locally (e.g. a direct repository query) or use `sendMail`.
- `routes.ts` — `const routes: RouteDef[] = [...]; export default routes;` porting EVERY controller endpoint in that module (including secondary controllers,
  e.g. `public-products.controller.ts`, `track-order.controller.ts`, `auth.controller.ts`, `domain.controller.ts`).
- Port DTO validation only where it changes behavior (required fields → `BadRequest`), and apply class-transformer DTO shaping (`plainToInstance(... excludeExtraneousValues)`)
  manually by picking the exposed fields so response shapes match.
- `@Cron` / scheduler services: export the job as an async function from `<name>/cron.ts` (we will wire it to a scheduler later). Don't run timers.
- WebSocket gateways (socket.io): cannot run inside Next route handlers. Export a no-op `emit...` function so callers compile, and mention it in your report.
- In-memory cache (`CACHE_MANAGER`): replace with a tiny module-level Map with TTL or drop it.
- Keep `companyId` multi-tenant filtering exactly as original.
- Strip `console.log` noise only if trivial; keep behavior.
- TypeScript: tsconfig is `strict: true` (but build ignores type errors); still aim for clean types — use `any` where the original did.
  Use `import type` for type-only imports. Use `@/server/...` path alias.

## Final report (send to parent)
List: files created, every endpoint ported (METHOD path), anything skipped/stubbed and why, extra packages needed, env vars used.
