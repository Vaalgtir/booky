/**
 * Crée un compte (les inscriptions sont fermées).
 *   npm run user:create -w @booky/api -- email@exemple.fr "Nom" [motdepasse]
 * En production : docker compose exec api node dist/create-user.js email@exemple.fr "Nom"
 * Sans mot de passe fourni, un mot de passe est généré et affiché une fois.
 */
import { randomBytes } from 'node:crypto';
import { prisma } from '../src/db';
import { hashPassword } from '../src/plugins/auth';

const [email, name = '', given] = process.argv.slice(2);
if (!email) {
  console.error('Usage : create-user <email> [nom] [motdepasse]');
  process.exit(1);
}
const password = given ?? randomBytes(9).toString('base64url');
const normalized = email.trim().toLowerCase();
const passwordHash = await hashPassword(password);
await prisma.user.upsert({
  where: { email: normalized },
  update: { passwordHash, name: name || undefined },
  create: { email: normalized, name, passwordHash },
});
console.log(`Compte prêt : ${normalized}`);
if (!given) console.log(`Mot de passe : ${password}`);
await prisma.$disconnect();
