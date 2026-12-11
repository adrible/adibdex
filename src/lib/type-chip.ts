const TYPE_BG_CLASSES: Record<string, string> = {
  normal: 'bg-[hsl(var(--type-normal))]',
  fire: 'bg-[hsl(var(--type-fire))]',
  water: 'bg-[hsl(var(--type-water))]',
  grass: 'bg-[hsl(var(--type-grass))]',
  electric: 'bg-[hsl(var(--type-electric))]',
  ice: 'bg-[hsl(var(--type-ice))]',
  fighting: 'bg-[hsl(var(--type-fighting))]',
  poison: 'bg-[hsl(var(--type-poison))]',
  ground: 'bg-[hsl(var(--type-ground))]',
  flying: 'bg-[hsl(var(--type-flying))]',
  psychic: 'bg-[hsl(var(--type-psychic))]',
  bug: 'bg-[hsl(var(--type-bug))]',
  rock: 'bg-[hsl(var(--type-rock))]',
  ghost: 'bg-[hsl(var(--type-ghost))]',
  dragon: 'bg-[hsl(var(--type-dragon))]',
  dark: 'bg-[hsl(var(--type-dark))]',
  steel: 'bg-[hsl(var(--type-steel))]',
  fairy: 'bg-[hsl(var(--type-fairy))]',
};

/** Background and ink of a type's badge, for other chips painted in that type's colour. */
export function typeChipClasses(type: string) {
  const cls = TYPE_BG_CLASSES[type] || 'bg-muted';
  const textCls = ['dark', 'ghost', 'dragon', 'fighting', 'poison', 'bug', 'rock'].includes(type)
    ? 'text-white'
    : // Light badges keep dark ink in night mode too (the screen's foreground turns light).
      'text-[hsl(215_65%_13%)]';
  return `${cls} ${textCls}`;
}
