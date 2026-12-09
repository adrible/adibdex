import { useId, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { localized } from '@/lib/language';
import { normalizeSearch } from '@/features/catalog/search';
import { spriteFor, type TbDex, type TbPokemon, type TbUsage } from '@/features/teambuilder/data';
import type { Suggestion } from '@/features/teambuilder/analysis';
import { TypeBadge } from '@/components/TypeBadge';
import { SearchClear } from '@/components/SearchClear';
import { monthLabel, percent, pick, typeLabel } from './labels';

interface Props {
  dex: TbDex;
  usage: TbUsage | null | undefined;
  suggestions: Suggestion[];
  /** Base species already on the team (Species Clause). */
  taken: Set<string>;
  onPick: (pokemon: TbPokemon) => void;
  onClose?: () => void;
}

const LIMIT = 60;

export function PokemonPicker({ dex, usage, suggestions, taken, onPick, onClose }: Props) {
  const [query, setQuery] = useState('');
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const list = useMemo(() => {
    const q = normalizeSearch(query);
    const share = (p: TbPokemon) => usage?.pokemon[p.id]?.usage ?? 0;
    // Megas are listed too: picking one means its base form holding the Mega Stone.
    return dex.pokemon
      .filter((p) => {
        if (!q) return !p.mega || share(p) > 0;
        const name = normalizeSearch(p.name);
        return (
          name.includes(q) ||
          // "charizard mega" still finds "Mega Charizard X" (the id keeps Showdown's order).
          p.id.includes(q.replace(/ /g, '')) ||
          p.types.some((t) => normalizeSearch(t) === q || normalizeSearch(typeLabel(t)) === q)
        );
      })
      .sort((a, b) => share(b) - share(a) || a.dexId - b.dexId)
      .slice(0, LIMIT);
  }, [dex, usage, query]);

  const isTaken = (p: TbPokemon) => taken.has(p.base ?? p.id);

  return (
    <section className="tb-panel tb-picker" aria-labelledby="tb-picker-title">
      <div className="tb-panel-head">
        <h3 id="tb-picker-title">{localized('Escolha um Pokémon', 'Choose a Pokémon')}</h3>
        {onClose && (
          <button type="button" className="tb-icon-button" onClick={onClose}>
            <X aria-hidden="true" />
            <span className="sr-only">{localized('Fechar', 'Close')}</span>
          </button>
        )}
      </div>

      {suggestions.length > 0 && !query && (
        <div className="tb-suggestions">
          <h4>{localized('Sugestões para o seu time', 'Suggestions for your team')}</h4>
          <ul>
            {suggestions.map(({ pokemon, reasons }) => (
              <li key={pokemon.id}>
                <button type="button" onClick={() => onPick(pokemon)}>
                  <img src={spriteFor(pokemon.dexId)} alt="" loading="lazy" />
                  <span>
                    <strong>{pokemon.name}</strong>
                    <span className="tb-suggestion-types">
                      {pokemon.types.map((t) => (
                        <TypeBadge key={t} type={t.toLowerCase()} />
                      ))}
                    </span>
                    {reasons.map((reason) => (
                      <small key={reason[1]}>{pick(reason)}</small>
                    ))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="tb-search has-clear">
        <Search aria-hidden="true" />
        <label htmlFor={inputId} className="sr-only">
          {localized('Buscar Pokémon', 'Search Pokémon')}
        </label>
        <input
          id={inputId}
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={localized('Nome ou tipo', 'Name or type')}
          autoComplete="off"
        />
        <SearchClear value={query} onClear={() => setQuery('')} inputRef={inputRef} />
      </div>
      <p className="tb-note">
        {usage && !query
          ? localized(
              `Ordenados pelo uso no ladder do Showdown (${monthLabel(usage.month)}). À esquerda, o total de atributos base; à direita, o uso.`,
              `Sorted by Showdown ladder usage (${monthLabel(usage.month)}). Left: base stat total; right: usage.`,
            )
          : localized(
              'O número no canto é o total de atributos base.',
              'The number in the corner is the base stat total.',
            )}
      </p>
      <ul className="tb-picker-grid">
        {list.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              disabled={isTaken(p)}
              onClick={() => onPick(p)}
              title={isTaken(p) ? localized('Já está no time', 'Already on the team') : undefined}
            >
              <img src={spriteFor(p.dexId)} alt="" loading="lazy" />
              <span className="tb-picker-name">{p.name}</span>
              <span className="tb-picker-types">
                {p.types.map((t) => (
                  <TypeBadge key={t} type={t.toLowerCase()} />
                ))}
              </span>
              <span
                className="tb-picker-total"
                title={localized('Total de atributos base', 'Base stat total')}
              >
                {p.stats.reduce((a, b) => a + b, 0)}
              </span>
              {usage?.pokemon[p.id] && (
                <span className="tb-picker-usage">{percent(usage.pokemon[p.id].usage)}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {!list.length && (
        <p className="tb-note">{localized('Nenhum Pokémon encontrado.', 'No Pokémon found.')}</p>
      )}
    </section>
  );
}
