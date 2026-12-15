import { buildApp } from './app';
import { env } from './env';
import { ensureAdmin, ensureDemo } from './seed/bootstrap';

const app = await buildApp();
await ensureAdmin(app.log);
await ensureDemo(app.log);
await app.listen({ port: env.port, host: env.host });
