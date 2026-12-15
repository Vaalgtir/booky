/**
 * Booky, la mascotte : un livre ouvert au trait épais. La reliure fait l'arête du nez,
 * le marque-page porte la touche de couleur. Le trait suit `currentColor`, donc le thème.
 */
export type BookyMood = 'neutre' | 'lit' | 'ecrit' | 'dort' | 'surpris' | 'sourit' | 'mini';

interface Props {
  mood?: BookyMood;
  size?: number;
  className?: string;
  title?: string;
}

const SW = 4.5;

function Face({ mood }: { mood: BookyMood }) {
  const line = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: SW,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  switch (mood) {
    case 'mini':
      return (
        <>
          <circle cx="37" cy="49" r="6" fill="currentColor" />
          <circle cx="84" cy="48" r="6" fill="currentColor" />
        </>
      );
    case 'lit':
      return (
        <>
          <circle cx="37" cy="51" r="11" {...line} strokeWidth={3.5} />
          <circle cx="84" cy="50" r="11" {...line} strokeWidth={3.5} />
          <path d="M48 50Q60 44 73 49" {...line} strokeWidth={3.5} />
          <path d="M32 54Q37 58 42 54M79 53Q84 57 89 53" {...line} strokeWidth={3.5} />
          <path d="M68 62L65 72H74" {...line} />
        </>
      );
    case 'ecrit':
      return (
        <>
          <path d="M28 38L44 42M92 36L76 40" {...line} />
          <circle cx="38" cy="50" r="4" fill="currentColor" />
          <circle cx="83" cy="49" r="4" fill="currentColor" />
          <path d="M68 45L64 66H75" {...line} />
          <path
            d="M104 4L114 14L92 36L80 40L84 28Z"
            fill="var(--bg)"
            stroke="currentColor"
            strokeWidth={4}
            strokeLinejoin="round"
          />
        </>
      );
    case 'dort':
      return (
        <>
          <path d="M30 50Q37 56 44 50M77 49Q84 55 91 49" {...line} />
          <path d="M68 54L65 68H74" {...line} />
          <path d="M96 4H108L96 14H108" {...line} strokeWidth={3} />
        </>
      );
    case 'surpris':
      return (
        <>
          <path d="M28 34Q36 26 44 34M76 32Q84 25 92 32" {...line} />
          <circle cx="37" cy="47" r="6" {...line} strokeWidth={3.5} />
          <circle cx="84" cy="46" r="6" {...line} strokeWidth={3.5} />
          <circle cx="37" cy="47" r="2" fill="currentColor" />
          <circle cx="84" cy="46" r="2" fill="currentColor" />
          <path d="M68 44L64 60H75" {...line} />
          <ellipse cx="84" cy="70" rx="4" ry="5" {...line} strokeWidth={3.5} />
        </>
      );
    case 'sourit':
      return (
        <>
          <path d="M28 38Q36 30 44 38M76 36Q84 29 92 36" {...line} />
          <circle cx="37" cy="48" r="4" fill="currentColor" />
          <circle cx="84" cy="47" r="4" fill="currentColor" />
          <path d="M68 43L64 63H75" {...line} />
          <path d="M50 72Q60 78 70 72" {...line} />
        </>
      );
    default:
      return (
        <>
          <path d="M28 40Q36 32 44 40M76 38Q84 31 92 38" {...line} />
          <circle cx="37" cy="49" r="4" fill="currentColor" />
          <circle cx="84" cy="48" r="4" fill="currentColor" />
          <path d="M68 44L64 66H75" {...line} />
        </>
      );
  }
}

export function Booky({ mood = 'neutre', size = 120, className, title }: Props) {
  const thick = mood === 'mini' ? 7 : 5;
  return (
    <svg
      width={size}
      height={(size * 104) / 120}
      viewBox="0 0 120 104"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path
        d="M60 22C45 13 26 13 12 19V83C26 77 45 77 60 86C75 77 94 77 108 83V19C94 13 75 13 60 22Z"
        fill="var(--bg)"
        stroke="currentColor"
        strokeWidth={thick}
        strokeLinejoin="round"
      />
      <path d="M60 22V86" stroke="currentColor" strokeWidth={thick - 1} />
      <Face mood={mood} />
      <path d="M88 81V102L94 96L100 102V80" fill="#E0583A" />
    </svg>
  );
}
