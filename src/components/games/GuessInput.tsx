import { useId, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { localized } from '@/lib/language';
import { SearchClear } from '@/components/SearchClear';
import { monName, searchMons, spriteUrl, type GameMon } from '@/features/games/data';

interface Props {
  pool: GameMon[];
  /** Pokémon that can't be picked again (already used or guessed). */
  used?: Set<number>;
  onPick: (mon: GameMon) => void;
  placeholder?: string;
  autoFocus?: boolean;
  /** No sprites in the results: in the silhouette game, a sprite would give the shape away. */
  hideSprites?: boolean;
}

/** Name search for the games: type, then pick from the list (Enter takes the first). */
export function GuessInput({ pool, used, onPick, placeholder, autoFocus, hideSprites }: Props) {
  const [query, setQuery] = useState('');
  const listId = useId();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(
    () => searchMons(pool, query, 8).filter((m) => !used?.has(m.id)),
    [pool, query, used],
  );
  const pick = (mon: GameMon) => {
    onPick(mon);
    setQuery('');
  };
  return (
    <div className="gm-guess">
      <div className="tb-search has-clear">
        <Search aria-hidden="true" />
        <label htmlFor={inputId} className="sr-only">
          {localized('Nome do Pokémon', 'Pokémon name')}
        </label>
        <input
          id={inputId}
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results[0]) {
              event.preventDefault();
              pick(results[0]);
            }
          }}
          placeholder={
            placeholder ?? localized('Digite o nome do Pokémon', 'Type the Pokémon name')
          }
          autoComplete="off"
          autoFocus={autoFocus}
          aria-controls={listId}
        />
        <SearchClear value={query} onClear={() => setQuery('')} inputRef={inputRef} />
      </div>
      {query && (
        <ul id={listId} className="gm-guess-list" aria-label={localized('Resultados', 'Results')}>
          {results.map((mon) => (
            <li key={mon.id}>
              <button type="button" onClick={() => pick(mon)}>
                {!hideSprites && <img src={spriteUrl(mon.id)} alt="" loading="lazy" />}
                <span>{monName(mon)}</span>
              </button>
            </li>
          ))}
          {!results.length && (
            <li className="gm-guess-empty">
              {localized('Nenhum Pokémon com esse nome.', 'No Pokémon with that name.')}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
