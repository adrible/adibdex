import { Scale } from 'lucide-react';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { CSSProperties } from 'react';
import { TypeBadge } from '@/components/TypeBadge';
import { typeChipClasses } from '@/lib/type-chip';
import { useGamesData } from '@/features/games/data';
import { useTheme } from '@/hooks/use-theme';
import {
  pokedexShades,
  STAT_KEYS,
  statTotal,
  typeEdges,
  type ComparedPokemon,
  type StatKey,
} from '@/features/catalog/compare';
import { STAT_TRANSLATIONS } from '@/lib/pokemon/constants';
import { getDefensiveMatchups } from '@/lib/type-effectiveness';
import { getSiteLanguage, localized } from '@/lib/language';
import { pokemonName } from '@/lib/pokemon-name';
import '@/components/filters/filters.css';
import './compare.css';

const STAT_NAMES: Record<StatKey, string> = {
  hp: 'hp',
  attack: 'attack',
  defense: 'defense',
  spAtk: 'special-attack',
  spDef: 'special-defense',
  speed: 'speed',
};
const statLabel = (k: StatKey) => STAT_TRANSLATIONS[STAT_NAMES[k]] ?? k;
const ink = (shade: string) => ({ ['--cx' as string]: shade }) as CSSProperties;
/** Clockwise from the top, as in the games' summary screens. */
const RADAR_ORDER: StatKey[] = ['hp', 'attack', 'defense', 'speed', 'spDef', 'spAtk'];

function StatRadar({ picked, shades }: { picked: ComparedPokemon[]; shades: string[] }) {
  const R = 100;
  const top = Math.max(...picked.flatMap((p) => STAT_KEYS.map((k) => p.stats[k])));
  // Same scale for everyone, so the shapes compare fairly; never smaller than 150.
  const scale = Math.max(150, Math.ceil(top / 25) * 25);
  const point = (i: number, r: number) => {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    return [Math.cos(angle) * r, Math.sin(angle) * r] as const;
  };
  const polygon = (radius: (i: number) => number) =>
    RADAR_ORDER.map((_, i) => point(i, radius(i)).join(',')).join(' ');
  return (
    <svg
      className="compare-radar"
      viewBox="-200 -136 400 278"
      role="img"
      aria-label={localized(
        'Gráfico dos stats de cada Pokémon, em forma de hexágono',
        'Hexagon chart of each Pokémon’s stats',
      )}
    >
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} points={polygon(() => R * f)} className="compare-radar-grid" />
      ))}
      {RADAR_ORDER.map((_, i) => {
        const [x, y] = point(i, R);
        return <line key={i} x1={0} y1={0} x2={x} y2={y} className="compare-radar-grid" />;
      })}
      {picked.map((p, n) => (
        <polygon
          key={p.id}
          className="compare-radar-shape"
          style={ink(shades[n])}
          points={polygon((i) => (R * p.stats[RADAR_ORDER[i]]) / scale)}
        />
      ))}
      {RADAR_ORDER.map((k, i) => {
        const [x, y] = point(i, R + 14);
        const anchor = Math.abs(x) < 1 ? 'middle' : x > 0 ? 'start' : 'end';
        return (
          <text
            key={k}
            x={x}
            y={y + (y > 1 ? 12 : y < -1 ? -2 : 4)}
            textAnchor={anchor}
            className="compare-radar-label"
          >
            {statLabel(k)}
          </text>
        );
      })}
    </svg>
  );
}

function StatTable({
  picked,
  shades,
  isShiny,
}: {
  picked: ComparedPokemon[];
  shades: string[];
  isShiny: boolean;
}) {
  const rows: { key: string; label: string; values: number[]; total?: boolean }[] = [
    ...STAT_KEYS.map((k) => ({
      key: k,
      label: statLabel(k),
      values: picked.map((p) => p.stats[k]),
    })),
    {
      key: 'total',
      label: localized('Total', 'Total'),
      values: picked.map(statTotal),
      total: true,
    },
  ];
  return (
    <table className="compare-table">
      <thead>
        <tr>
          <th scope="col">
            <span className="sr-only">{localized('Stat', 'Stat')}</span>
          </th>
          {picked.map((p, n) => (
            <th key={p.id} scope="col">
              <img
                className="compare-table-sprite"
                style={ink(shades[n])}
                src={isShiny ? p.spriteShiny : p.sprite}
                alt={pokemonName(p.name)}
                title={pokemonName(p.name)}
              />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const best = Math.max(...row.values);
          return (
            <tr key={row.key} className={row.total ? 'compare-total' : undefined}>
              <th scope="row">{row.label}</th>
              {row.values.map((v, n) => (
                <td key={picked[n].id}>
                  <span className={v === best ? 'compare-best' : undefined}>
                    {v}
                    {v === best && (
                      <span className="sr-only">{localized(' (maior)', ' (highest)')}</span>
                    )}
                  </span>
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function CompareBody({ picked, isShiny }: { picked: ComparedPokemon[]; isShiny: boolean }) {
  const locale = getSiteLanguage() === 'pt' ? 'pt-BR' : 'en-US';
  const { theme } = useTheme();
  // Pokédex colours come with the games data (loaded only once the sheet opens).
  const games = useGamesData();
  const colorOf = (p: ComparedPokemon) => {
    const byId = games.data?.byId;
    return byId?.get(p.id)?.color ?? byId?.get(p.baseId ?? p.id)?.color ?? null;
  };
  const shades = pokedexShades(picked.map(colorOf), theme === 'dark');
  const edges = typeEdges(picked);
  const sprite = (p: ComparedPokemon) => (isShiny ? p.spriteShiny : p.sprite);
  return (
    <div className="compare-body" style={{ ['--compare-n' as string]: picked.length }}>
      <div className="compare-cols">
        {picked.map((p, n) => (
          <div key={p.id} className="compare-head" style={ink(shades[n])}>
            <img src={sprite(p)} alt="" />
            <p className="compare-name">{pokemonName(p.name)}</p>
            <div className="compare-types">
              {p.types.map((t) => (
                <TypeBadge key={t} type={t} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <section className="compare-panel compare-stats">
        <h3 className="sr-only">{localized('Estatísticas base', 'Base stats')}</h3>
        <StatRadar picked={picked} shades={shades} />
        <StatTable picked={picked} shades={shades} isShiny={isShiny} />
      </section>

      <section className="compare-panel">
        <h3 className="compare-panel-title">{localized('Confronto de tipos', 'Type matchup')}</h3>
        {edges.length ? (
          <ul className="compare-edges">
            {edges.map(({ attacker, defender, multiplier, attackType, defenderType }) => (
              <li key={`${attacker.id}-${defender.id}`}>
                <span className={`compare-chip ${typeChipClasses(attackType)}`}>
                  <img src={sprite(attacker)} alt="" />
                  {pokemonName(attacker.name)}
                </span>
                <span>{localized('acerta', 'hits')}</span>
                <span className={`compare-chip ${typeChipClasses(defenderType)}`}>
                  <img src={sprite(defender)} alt="" />
                  {pokemonName(defender.name)}
                </span>
                <b>×{multiplier}</b>
              </li>
            ))}
          </ul>
        ) : (
          <p className="compare-muted">
            {localized(
              'Nenhum tem vantagem de tipo sobre o outro.',
              'None of them has a type advantage over another.',
            )}
          </p>
        )}
        <p className="compare-muted compare-note">
          {localized(
            'Considera golpes dos próprios tipos de cada Pokémon. A cor mostra o tipo que acerta e o tipo atingido.',
            'Counts moves of each Pokémon’s own types. The colour shows the type that hits and the type hit.',
          )}
        </p>
      </section>

      <div className="compare-cols compare-details">
        {picked.map((p, n) => (
          <section key={p.id} className="compare-panel compare-card" style={ink(shades[n])}>
            <h3 className="compare-panel-title">{pokemonName(p.name)}</h3>
            <dl>
              <dt>{localized('Altura', 'Height')}</dt>
              <dd>{(p.height / 10).toLocaleString(locale)} m</dd>
              <dt>{localized('Peso', 'Weight')}</dt>
              <dd>{(p.weight / 10).toLocaleString(locale)} kg</dd>
            </dl>
            <h4>{localized('Habilidades', 'Abilities')}</h4>
            <ul className="compare-abilities">
              {p.abilities.map((a) => (
                <li key={a.name}>
                  {a.name.replace(/-/g, ' ')}
                  {a.isHidden && <em> ({localized('oculta', 'hidden')})</em>}
                </li>
              ))}
            </ul>
            <h4>{localized('Fraquezas', 'Weaknesses')}</h4>
            <div className="compare-types is-start">
              {getDefensiveMatchups(p.types).weaknesses.map((w) => (
                <span key={w.type} className="compare-weak">
                  <TypeBadge type={w.type} />
                  {w.multiplier > 2 && <b>×{w.multiplier}</b>}
                </span>
              ))}
            </div>
          </section>
        ))}
      </div>
      <SheetClose className="compare-open compare-close">
        {localized('Fechar comparação', 'Close comparison')}
      </SheetClose>
    </div>
  );
}

export function CompareSheet({
  picked,
  isShiny,
  open,
  onOpenChange,
}: {
  picked: ComparedPokemon[];
  isShiny: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="pokedex-filters compare-sheet">
        <SheetHeader className="pokedex-filter-header">
          <SheetTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5" aria-hidden="true" />
            {localized('Comparar Pokémon', 'Compare Pokémon')}
          </SheetTitle>
          <SheetDescription className="sr-only">
            {localized(
              'Stats, tipos, habilidades e fraquezas lado a lado.',
              'Stats, types, abilities and weaknesses side by side.',
            )}
          </SheetDescription>
        </SheetHeader>
        {picked.length >= 2 && <CompareBody picked={picked} isShiny={isShiny} />}
      </SheetContent>
    </Sheet>
  );
}
