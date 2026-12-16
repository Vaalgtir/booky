import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { trustedHops } from './proxy';

async function ipSeen(hops: number, xff: string) {
  const app = Fastify({ trustProxy: trustedHops(hops) });
  app.get('/', (req) => ({ ip: req.ip }));
  const res = await app.inject({
    url: '/',
    remoteAddress: '192.168.64.5',
    headers: { 'x-forwarded-for': xff },
  });
  await app.close();
  return res.json().ip as string;
}

describe('IP du client derrière les proxys', () => {
  // Production : Cloudflare → Traefik → nginx → api.
  const chain = '2a02:8434::1, 172.71.232.47, 192.168.64.2';

  it('retrouve l’IP du client derrière trois proxys', async () => {
    expect(await ipSeen(3, chain)).toBe('2a02:8434::1');
  });

  it('ignore un X-Forwarded-For forgé par le client', async () => {
    expect(await ipSeen(3, `6.6.6.6, ${chain}`)).toBe('2a02:8434::1');
  });

  it('sans proxy de confiance, garde l’adresse de la connexion', async () => {
    expect(await ipSeen(0, chain)).toBe('192.168.64.5');
  });
});
