import { TYPE_TRANSLATIONS } from '@/lib/pokeapi';
import { localized } from '@/lib/language';
import { typeChipClasses } from '@/lib/type-chip';

export function TypeBadge({ type, size = 'sm' }: { type: string; size?: 'sm' | 'md' }) {
  return (
    <span
      className={`${typeChipClasses(type)} inline-block rounded-full font-semibold capitalize ${
        size === 'md' ? 'px-4 py-1.5 text-sm' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      {TYPE_TRANSLATIONS[type] || localized(type, type)}
    </span>
  );
}
