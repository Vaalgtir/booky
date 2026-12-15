/** Contenu du projet d'exemple « Le Phare d'Ys » (démo publique et projet d'exemple). */

export const STORYLINES = [
  { key: 'maelle', name: 'Maëlle', color: '#2F6FDB' },
  { key: 'yann', name: 'Yann', color: '#8B5CF6' },
  { key: 'soizic', name: 'Soizic', color: '#16A34A' },
  { key: 'corentin', name: 'Corentin', color: '#D97706' },
] as const;

export type LaneKey = (typeof STORYLINES)[number]['key'];

export interface SeedNode {
  key: string;
  title: string;
  summary: string;
  time: number;
  timeLabel: string;
  lanes: Partial<Record<LaneKey, string>>;
  chapter?: string;
}

export const NODES: SeedNode[] = [
  {
    key: 'canot',
    title: 'Le canot du père',
    summary: 'Corentin remet en état le canot de son père, à l’abandon depuis dix ans.',
    time: 0.5,
    timeLabel: 'Jour 1',
    lanes: { corentin: 'Répare le canot de son père' },
  },
  {
    key: 'enterrement',
    title: 'L’enterrement',
    summary: 'Maëlle arrive à Ys pour enterrer sa tante. Personne ne l’attend à la gare.',
    time: 1,
    timeLabel: 'Jour 1',
    lanes: { maelle: 'Arrive à Ys pour l’enterrement de sa tante' },
    chapter: 'enterrement',
  },
  {
    key: 'cafe',
    title: 'Le café ferme tôt',
    summary: 'Soizic ferme le café avant la nuit, ce qu’elle n’a jamais fait.',
    time: 2,
    timeLabel: 'Jour 2',
    lanes: { soizic: 'Ferme le café plus tôt que d’habitude' },
  },
  {
    key: 'lettre',
    title: 'La lettre cachée',
    summary: 'En vidant la maison de la tante, Maëlle et Yann trouvent une lettre sous le plancher.',
    time: 3,
    timeLabel: 'Jour 3',
    lanes: { maelle: 'Découvre la lettre cachée avec Yann', yann: 'Découvre la lettre cachée avec Maëlle' },
  },
  {
    key: 'archives',
    title: 'Les archives',
    summary: 'Yann fouille les registres de la mairie à la recherche du nom du dernier gardien.',
    time: 5,
    timeLabel: 'Jour 5',
    lanes: { yann: 'Fouille les archives de la mairie' },
  },
  {
    key: 'port',
    title: 'Retrouvailles au port',
    summary: 'Soizic retrouve Corentin sur le quai. Dix ans de silence entre eux.',
    time: 6,
    timeLabel: 'Jour 6',
    lanes: { soizic: 'Retrouve Corentin au port', corentin: 'Retrouve Soizic au port' },
    chapter: 'port',
  },
  {
    key: 'phare',
    title: 'Vers le phare',
    summary: 'Maëlle prend le canot seule, de nuit, pour rejoindre l’île.',
    time: 7,
    timeLabel: 'Jour 7',
    lanes: { maelle: 'Repart seule vers le phare' },
  },
  {
    key: 'jetee',
    title: 'La jetée',
    summary: 'Yann confronte Soizic : elle savait pour la lettre.',
    time: 8.5,
    timeLabel: 'Jour 8',
    lanes: { yann: 'Confronte Soizic sur la jetée', soizic: 'Avoue à Yann ce qu’elle sait' },
    chapter: 'jetee',
  },
  {
    key: 'mer',
    title: 'Disparu en mer',
    summary: 'Le canot revient vide sur la grève. Corentin n’est plus là.',
    time: 9.5,
    timeLabel: 'Jour 9',
    lanes: { corentin: 'Disparaît en mer' },
  },
];

export const CHAPTERS: Record<string, string> = {
  enterrement: [
    'Le train s’arrêta à Ys un peu avant midi. Maëlle fut la seule à descendre.',
    'Sur le quai, il n’y avait personne. Elle avait espéré, sans trop y croire, que quelqu’un du village viendrait la chercher, un voisin, le notaire peut-être. Mais la gare était vide, et le vent poussait sur les rails une poussière fine qui sentait le sel.',
    'Elle prit sa valise et marcha jusqu’à l’église. La cérémonie fut courte. Une dizaine de personnes, des visages qu’elle ne connaissait pas, et au fond, debout contre un pilier, une femme aux cheveux gris qui ne quittait pas la porte des yeux.',
    'À la sortie, la femme s’approcha.',
    '— Vous êtes la nièce. Vous avez ses mains.',
    'Puis elle s’éloigna vers le port avant que Maëlle ait pu lui demander son nom.',
  ].join('\n'),
  port: [
    'Le vent avait tourné dans la nuit. Au matin, les bateaux restés à quai cognaient les uns contre les autres avec un bruit sourd, régulier, comme une horloge mal réglée.',
    'Soizic descendit la rampe sans se presser. Elle savait qu’il serait là, assis sur le muret, à faire semblant de réparer un filet qui n’avait plus besoin de l’être depuis des années.',
    '— Tu n’aurais pas dû revenir, dit-elle.',
    'Corentin leva les yeux. Il avait le regard de son père, cette façon de fixer la mer par-dessus l’épaule des gens, comme si la vraie conversation se tenait ailleurs. Derrière lui, le phare de l’île restait éteint, pour la troisième nuit.',
    '— Je suis venu pour le canot, répondit-il. Rien d’autre.',
    'Elle ne le crut pas. Lui non plus, sans doute.',
  ].join('\n'),
  jetee: [
    'Yann l’attendait au bout de la jetée, là où les pierres sont toujours mouillées.',
    '— Tu savais, dit-il. Pour la lettre. Tu savais depuis le début.',
    'Soizic serra son châle contre elle. En bas, la mer montait par à-coups, sans se presser.',
    '— Je savais qu’elle existait. Je ne savais pas ce qu’elle disait.',
    '— Et maintenant ?',
    'Elle regarda vers l’île. Pour la première fois depuis une semaine, une lumière tournait au sommet du phare.',
  ].join('\n'),
};

export const RESEARCH: { folder: string; notes: { title: string; text: string }[] }[] = [
  {
    folder: 'Phares du Finistère',
    notes: [
      {
        title: 'Gardiens de phare, 1950',
        text: 'Relève tous les quinze jours par bateau, si la mer le permet. Deux gardiens au minimum sur les phares en mer.\nQuand le feu ne s’allume pas, le port est prévenu par la vigie de la côte : c’est un événement, tout le monde en parle au café dès le lendemain.\nÀ creuser : le registre de veille, tenu heure par heure.',
      },
      {
        title: 'Vocabulaire',
        text: 'Feu : la lumière du phare. Optique : l’ensemble des lentilles.\nEnfer : phare en pleine mer. Paradis : phare à terre. Purgatoire : phare sur une île.',
      },
    ],
  },
  {
    folder: 'Légende de la ville d’Ys',
    notes: [
      {
        title: 'Résumé de la légende',
        text: 'Ville engloutie de la baie de Douarnenez. Dahut, fille du roi Gradlon, ouvre les portes de la digue et la mer submerge la ville.\nIdée : les gens du village racontent qu’on entend encore les cloches par temps calme.',
      },
    ],
  },
];

export const CHARACTERS: Record<LaneKey, string> = {
  maelle:
    'Maëlle Kervella, 29 ans. Restauratrice de livres anciens à Paris.\nN’était pas venue à Ys depuis ses neuf ans.\nCe qu’elle cherche : comprendre pourquoi sa mère ne parlait jamais de sa sœur.',
  yann: 'Yann Morvan, 31 ans. Instituteur du village, passionné d’histoire locale.\nConnaît tout le monde, ne fait confiance à personne.',
  soizic:
    'Soizic Le Goff, 58 ans. Tient le café du port.\nA été la meilleure amie de la tante de Maëlle.\nCe qu’elle cache : elle a lu la première page de la lettre.',
  corentin:
    'Corentin Le Bihan, 34 ans. Fils de l’ancien gardien du phare.\nRevenu à Ys après dix ans sur les chalutiers de Lorient.\nParle peu, regarde toujours la mer quand on lui parle.',
};
