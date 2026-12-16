/**
 * Crée un compte, ou réinitialise son mot de passe s'il existe (les inscriptions sont fermées).
 *
 *   create-user <email> [nom] [motdepasse] [--super-admin]
 *
 * --super-admin : le compte peut créer d'autres comptes depuis la page Comptes de l'app.
 * Sans mot de passe fourni, un mot de passe est généré et affiché une seule fois.
 *
 * En développement : npm run user:create -w @booky/api -- moi@exemple.fr "Nom" --super-admin
 * En Docker        : docker compose exec api node dist/create-user.js moi@exemple.fr "Nom" --super-admin
 * Sur Coolify      : deploy/booky-user.sh moi@exemple.fr "Nom" --super-admin
 */
import { prisma } from '../src/db';
import { generatePassword, hashPassword } from '../src/plugins/auth';

const args = process.argv.slice(2);
const superAdmin = args.includes('--super-admin');
const [email, name = '', given] = args.filter((a) => !a.startsWith('--'));
if (!email?.includes('@')) {
  console.error('Usage : create-user <email> [nom] [motdepasse] [--super-admin]');
  process.exit(1);
}
const password = given ?? generatePassword();
const normalized = email.trim().toLowerCase();
const passwordHash = await hashPassword(password);
const existing = await prisma.user.findUnique({ where: { email: normalized } });
if (existing?.isDemo) {
  console.error('Ce compte est celui de la démo : il ne peut pas servir à se connecter.');
  process.exit(1);
}
const user = await prisma.user.upsert({
  where: { email: normalized },
  // Sans --super-admin, un compte existant garde son rôle.
  update: { passwordHash, name: name || undefined, ...(superAdmin ? { isSuperAdmin: true } : {}) },
  create: { email: normalized, name, passwordHash, isSuperAdmin: superAdmin },
});
if (existing) await prisma.session.deleteMany({ where: { userId: user.id } });
console.log(
  `${existing ? 'Mot de passe réinitialisé' : 'Compte créé'} : ${normalized}${user.isSuperAdmin ? ' (super admin)' : ''}`,
);
if (!given) console.log(`Mot de passe : ${password}`);
await prisma.$disconnect();
