import { useId, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { localized } from '@/lib/language';
import { normalizeSearch } from '@/features/catalog/search';
import { spriteFor, type TbDex, type TbPokemon, type TbUsage } from '@/features/teambuilder/data';
import type { Suggestion } from '@/features/teambuilder/analysis';
import { TypeBadge } from '@/components/TypeBadge';
import { SearchClear } from '@/components/SearchClear';
import { monthLabel, onlyInLabel, percent, pick, regionLabel, typeLabel } from './labels';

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

type Filter = { id: string; label: string; test: (p: TbPokemon) => boolean };

/** The game's own groups of Pokémon, when it has them: natives, regional forms, exclusives. */
function gameFilters(dex: TbDex): Filter[] {
  const mechanics = dex.mechanics;
  if (!mechanics) return [];
  const filters: Filter[] = [];
  const region = mechanics.region;
  if (region)
    filters.push({
      id: 'native',
      label: localized(`Nativos de ${regionLabel(region)}`, `${regionLabel(region)} natives`),
      test: (p) => !!p.native,
    });
  if (dex.pickable.some((p) => p.regional))
    filters.push({
      id: 'regional',
      label: localized('Formas regionais', 'Regional forms'),
      test: (p) => !!p.regional,
    });
  for (const version of mechanics.versions ?? [])
    filters.push({
      id: `only-${version}`,
      label: onlyInLabel(version),
      test: (p) => p.only === version,
    });
  if (mechanics.gmax && Object.keys(mechanics.gmax).length)
    filters.push({ id: 'gmax', label: 'Gigantamax', test: (p) => !!mechanics.gmax?.[p.id] });
  if (mechanics.mega)
    filters.push({ id: 'mega', label: localized('Megas', 'Megas'), test: (p) => !!p.mega });
  // A filter that matches nobody here (or everybody) only gets in the way.
  return filters.filter((f) => {
    const n = dex.pokemon.filter(f.test).length;
    return n > 0 && n < dex.pokemon.length;
  });
}

/** Tags for a picker tile: the version it is exclusive to, its region, Gigantamax. */
function pokemonTags(dex: TbDex, p: TbPokemon): string[] {
  return [
    p.only && onlyInLabel(p.only),
    p.regional && regionLabel(p.regional),
    dex.mechanics?.gmax?.[p.id] && 'G-Max',
  ].filter(Boolean) as string[];
}

export function PokemonPicker({ dex, usage, suggestions, taken, onPick, onClose }: Props) {
  const [query, setQuery] = useState('');
  const filters = useMemo(() => gameFilters(dex), [dex]);
  const [filterId, setFilterId] = useState('');
  const filter = filters.find((f) => f.id === filterId);
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const list = useMemo(() => {
    const q = normalizeSearch(query);
    const share = (p: TbPokemon) => usage?.pokemon[p.id]?.usage ?? 0;
    // Megas are listed too: picking one means its base form holding the Mega Stone.
    return dex.pokemon
      .filter((p) => {
        if (filter && !filter.test(p)) return false;
        if (!q) return !p.mega || share(p) > 0 || filter?.id === 'mega';
        const name = normalizeSearch(p.name);
        return (
          name.includes(q) ||
          // "charizard mega" still finds "Mega Charizard X" (the id keeps Showdown's order).
          p.id.includes(q.replace(/ /g, '')) ||
          p.types.some((t) => normalizeSearch(t) === q || normalizeSearch(typeLabel(t)) === q)
        );
      })
      .sort((a, b) => share(b) - share(a) || a.dexId - b.dexId)
      .slice(0, filter ? undefined : LIMIT);
  }, [dex, usage, query, filter]);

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
      {filters.length > 0 && (
        <div
          className="tb-segmented tb-filters"
          role="radiogroup"
          aria-label={localized('Mostrar', 'Show')}
        >
          {[{ id: '', label: localized('Todos', 'All') }, ...filters].map((f) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={filterId === f.id}
              onClick={() => setFilterId(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}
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
              {pokemonTags(dex, p).length > 0 && (
                <span className="tb-tags">
                  {pokemonTags(dex, p).map((tag) => (
                    <span key={tag} className="tb-tag">
                      {tag}
                    </span>
                  ))}
                </span>
              )}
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
