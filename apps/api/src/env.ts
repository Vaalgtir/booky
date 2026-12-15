export const env = {
  port: Number(process.env.PORT ?? 3001),
  host: process.env.HOST ?? '0.0.0.0',
  cookieSecure: (process.env.COOKIE_SECURE ?? 'true') !== 'false',
  trustProxy: Number(process.env.TRUST_PROXY ?? 0),
  adminEmail: process.env.ADMIN_EMAIL ?? '',
  adminPassword: process.env.ADMIN_PASSWORD ?? '',
  adminName: process.env.ADMIN_NAME ?? 'Admin',
  sessionDays: 30,
  isTest: process.env.VITEST === 'true',
};
