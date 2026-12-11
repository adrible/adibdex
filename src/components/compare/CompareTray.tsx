import { Check, Scale, X } from 'lucide-react';
import { COMPARE_LIMIT, type ComparedPokemon } from '@/features/catalog/compare';
import { localized } from '@/lib/language';
import { pokemonName } from '@/lib/pokemon-name';
import './compare.css';

export function CompareCheck({ selected }: { selected: boolean }) {
  return (
    <span className={`compare-check ${selected ? 'is-selected' : ''}`} aria-hidden="true">
      {selected && <Check className="h-4 w-4" />}
    </span>
  );
}

export function CompareTray({
  picked,
  isShiny,
  onRemove,
  onOpen,
}: {
  picked: ComparedPokemon[];
  isShiny: boolean;
  onRemove: (id: number) => void;
  onOpen: () => void;
}) {
  const missing = Math.max(0, 2 - picked.length);
  const full = picked.length >= COMPARE_LIMIT;
  return (
    <div
      className="compare-tray"
      role="region"
      aria-label={localized('Pokémon para comparar', 'Pokémon to compare')}
    >
      <div className="compare-tray-slots">
        {Array.from({ length: COMPARE_LIMIT }, (_, i) => {
          const p = picked[i];
          if (!p)
            return (
              <span key={`empty-${i}`} className="compare-slot is-empty" aria-hidden="true">
                ?
              </span>
            );
          const name = pokemonName(p.name);
          return (
            <button
              key={p.id}
              type="button"
              className={`compare-slot compare-c${i}`}
              onClick={() => onRemove(p.id)}
              aria-label={localized(
                `Tirar ${name} da comparação`,
                `Remove ${name} from comparison`,
              )}
            >
              <img src={isShiny ? p.spriteShiny : p.sprite} alt="" />
              <span className="compare-slot-name">{name}</span>
              <X className="compare-slot-x" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      {full && (
        <p className="compare-tray-full" role="status">
          {localized(
            `Máximo de ${COMPARE_LIMIT}. Toque num escolhido para trocar.`,
            `${COMPARE_LIMIT} at most. Tap a pick to swap it.`,
          )}
        </p>
      )}
      <button type="button" className="compare-open" disabled={missing > 0} onClick={onOpen}>
        <Scale className="h-4 w-4 shrink-0" aria-hidden="true" />
        {missing === 2
          ? localized('Toque em 2 Pokémon', 'Tap 2 Pokémon')
          : missing === 1
            ? localized('Escolha mais 1', 'Pick 1 more')
            : localized('Comparar', 'Compare')}
      </button>
    </div>
  );
}
