/**
 * Confiance accordée aux proxys devant l'API, pour l'option trustProxy de Fastify.
 * Un nombre n'est pas pris en compte par Fastify 5 (req.ip reste l'adresse du dernier proxy) :
 * on passe une fonction qui fait confiance aux `hops` derniers sauts, et à eux seuls.
 * Ainsi un X-Forwarded-For forgé par le client (à gauche de la chaîne) est ignoré.
 */
export function trustedHops(hops: number) {
  if (!Number.isInteger(hops) || hops <= 0) return false;
  return (_addr: string, hop: number) => hop < hops;
}
