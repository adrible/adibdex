import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, X } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide, GuideLink } from '@/components/GameGuide';
import { QueryErrorState } from '@/components/QueryErrorState';
import { GuessInput } from '@/components/games/GuessInput';
import { TypeBadge } from '@/components/TypeBadge';
import { getSiteLanguage, localized } from '@/lib/language';
import { VERSION_GROUP_NAMES } from '@/lib/pokemon/constants';
import { monName, spriteUrl, useGamesData, type GameMon } from '@/features/games/data';
import { useCatchData, type CatchSpecies } from '@/features/extras/data';
import {
  BALL_NAMES,
  CATCH_GAMES,
  DEFAULT_SITUATION,
  DEX_BUCKETS,
  ULTRA_BEASTS,
  ballChances,
  ballSprite,
  maxHp,
  situationFields,
  type BallChance,
  type CatchGame,
  type DexBucket,
  type Situation,
  type Status,
} from '@/features/extras/catch';
import './teambuilder.css';
import './games.css';
import './extras.css';

const locale = getSiteLanguage() === 'pt' ? 'pt-BR' : 'en-US';
const number = (value: number, digits = 1) =>
  value.toLocaleString(locale, { maximumFractionDigits: digits });
const times = (value: number) => `×${number(value, 2)}`;

/** "12.5%", "< 0.1%", "100%". */
function percent(chance: number) {
  if (chance >= 1) return '100%';
  if (chance > 0 && chance < 0.001) return localized('< 0,1%', '< 0.1%');
  return `${(chance * 100).toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: chance < 0.995 ? 1 : 0 })}%`;
}

const STATUS_OPTIONS: { id: Status; label: string }[] = [
  { id: 'none', label: localized('Nenhum', 'None') },
  { id: 'sleep', label: localized('Dormindo', 'Asleep') },
  { id: 'freeze', label: localized('Congelado', 'Frozen') },
  { id: 'paralysis', label: localized('Paralisado', 'Paralyzed') },
  { id: 'burn', label: localized('Queimado', 'Burned') },
  { id: 'poison', label: localized('Envenenado', 'Poisoned') },
];

const DEX_LABELS: Record<DexBucket, string> = {
  '0-30': localized('Até 30', 'Up to 30'),
  '31-150': '31–150',
  '151-300': '151–300',
  '301-450': '301–450',
  '451-600': '451–600',
  '601+': localized('Mais de 600', 'Over 600'),
};

/** What the ball does in this game, and whether that bonus counts right now. */
function ballNote(row: BallChance, game: CatchGame, target: CatchSpecies, s: Situation): string {
  const gen = game.generation;
  const { effect } = row;
  const multiplier = times(effect.multiplier);
  switch (row.ball) {
    case 'master':
      return localized('Sempre captura', 'Always catches');
    case 'great':
    case 'ultra':
      return gen === 1
        ? localized('Melhor sorteio que a Poké Ball', 'Better roll than a Poké Ball')
        : multiplier;
    case 'safari':
      if (gen === 1)
        return localized(
          'Igual à Ultra Ball · só na Safari Zone',
          'Same as Ultra Ball · Safari Zone only',
        );
      if (gen >= 8 && game.id !== 'brilliant-diamond-shining-pearl') return times(1.5);
      return ['diamond-pearl', 'platinum', 'brilliant-diamond-shining-pearl'].includes(game.id)
        ? localized('×1,5 · só no Great Marsh', '×1.5 · Great Marsh only')
        : localized('×1,5 · só na Safari Zone', '×1.5 · Safari Zone only');
    case 'sport':
      return gen === 4
        ? localized('×1,5 · só no Bug-Catching Contest', '×1.5 · Bug-Catching Contest only')
        : times(1.5);
    case 'park':
      return localized('×1,5 · só no Bug-Catching Contest', '×1.5 · Bug-Catching Contest only');
    case 'net':
      return localized(
        `${times(gen >= 7 ? 3.5 : 3)} contra tipo Água ou Inseto`,
        `${times(gen >= 7 ? 3.5 : 3)} against Water or Bug types`,
      );
    case 'dive':
      return gen === 3
        ? localized('×3,5 debaixo d’água (Dive)', '×3.5 underwater (Dive)')
        : localized('×3,5 surfando ou pescando', '×3.5 while surfing or fishing');
    case 'nest':
      return effect.active
        ? localized(`${multiplier} no nível ${s.level}`, `${multiplier} at level ${s.level}`)
        : localized('Só ajuda até o nível 29', 'Only helps up to level 29');
    case 'repeat':
      return localized(
        `${times(gen >= 7 ? 3.5 : 3)} se você já capturou essa espécie`,
        `${times(gen >= 7 ? 3.5 : 3)} if you already caught this species`,
      );
    case 'timer':
      return localized(
        `${multiplier} no ${s.turn}º turno · até ×4`,
        `${multiplier} on turn ${s.turn} · up to ×4`,
      );
    case 'dusk':
      return localized(
        `${times(gen >= 7 ? 3 : 3.5)} à noite ou em cavernas`,
        `${times(gen >= 7 ? 3 : 3.5)} at night or in caves`,
      );
    case 'quick':
      return localized(
        `${times(gen === 4 ? 4 : 5)} no primeiro turno`,
        `${times(gen === 4 ? 4 : 5)} on the first turn`,
      );
    case 'level':
      return effect.active
        ? localized(
            `${multiplier}: seu Pokémon tem nível ${s.myLevel}`,
            `${multiplier}: your Pokémon is level ${s.myLevel}`,
          )
        : localized(
            '×2 a ×8 se o seu Pokémon tiver nível maior',
            '×2 to ×8 if your Pokémon has a higher level',
          );
    case 'lure': {
      const bonus = times(gen <= 4 ? 3 : gen === 7 ? 5 : 4);
      return game.lureOnWater
        ? localized(`${bonus} em Pokémon na água`, `${bonus} on Pokémon in the water`)
        : localized(`${bonus} em Pokémon pescados`, `${bonus} on hooked Pokémon`);
    }
    case 'moon':
      return gen === 2
        ? localized('Sem bônus aqui: bug do jogo', 'No bonus here: a game bug')
        : localized('×4 em quem evolui com Moon Stone', '×4 on Moon Stone evolvers');
    case 'love':
      return target.genderless
        ? localized('Não funciona em Pokémon sem gênero', 'Does not work on genderless Pokémon')
        : gen === 2
          ? localized(
              '×8 contra a mesma espécie e o mesmo gênero (bug do jogo)',
              '×8 against the same species and gender (a game bug)',
            )
          : localized(
              '×8 contra a mesma espécie e o gênero oposto',
              '×8 against the same species and opposite gender',
            );
    case 'heavy': {
      const kg = number(target.weight / 10);
      if (effect.fails) return localized(`Sempre falha com ${kg} kg`, `Always fails at ${kg} kg`);
      const bonus = effect.rateBonus > 0 ? `+${effect.rateBonus}` : `${effect.rateBonus}`;
      return localized(
        `${bonus} na taxa de captura por pesar ${kg} kg`,
        `${bonus} catch rate for weighing ${kg} kg`,
      );
    }
    case 'fast':
      return gen === 2
        ? localized(
            '×4 só em Magnemite, Grimer e Tangela (bug do jogo)',
            '×4 only on Magnemite, Grimer and Tangela (a game bug)',
          )
        : localized('×4 com Velocidade base 100 ou mais', '×4 with base Speed 100 or more');
    case 'dream':
      return localized('×4 em Pokémon dormindo', '×4 on sleeping Pokémon');
    case 'beast':
      return localized(
        '×5 em Ultracriaturas · ×0,1 nos outros',
        '×5 on Ultra Beasts · ×0.1 on others',
      );
    case 'heal':
      return localized(
        'Sem bônus · cura o Pokémon capturado',
        'No bonus · heals the caught Pokémon',
      );
    case 'friend':
      return localized('Sem bônus · mais amizade', 'No bonus · more friendship');
    case 'luxury':
      return localized(
        'Sem bônus · amizade cresce mais rápido',
        'No bonus · friendship grows faster',
      );
    default:
      return localized('Sem bônus', 'No bonus');
  }
}

export default function CatchRatePage() {
  const games = useGamesData();
  const catchData = useCatchData();
  const [gameId, setGameId] = useState('scarlet-violet');
  const [speciesId, setSpeciesId] = useState(25);
  const [situation, setSituation] = useState<Omit<Situation, 'hp' | 'maxHp'>>(DEFAULT_SITUATION);
  /** Remaining HP as a fraction, so changing the level keeps the bar where it was. */
  const [hpShare, setHpShare] = useState(1);

  const game = CATCH_GAMES.find((g) => g.id === gameId) ?? CATCH_GAMES[CATCH_GAMES.length - 1];
  const bySpecies = useMemo(
    () => new Map((catchData.data ?? []).map((s) => [s.id, s])),
    [catchData.data],
  );
  const pool = useMemo(
    () =>
      (games.data?.species ?? []).filter((m) => m.id <= game.lastSpecies && bySpecies.has(m.id)),
    [games.data, game, bySpecies],
  );
  const target = bySpecies.get(speciesId);
  const mon = games.data?.byId.get(speciesId);
  const fields = situationFields(game);

  const isError = games.isError || catchData.isError;
  if (isError || !games.data || !target || !mon)
    return (
      <Shell>
        {isError ? (
          <QueryErrorState
            onRetry={() => {
              void games.refetch();
              void catchData.refetch();
            }}
          />
        ) : (
          <p className="tb-note" aria-busy="true">
            {localized('Carregando…', 'Loading…')}
          </p>
        )}
      </Shell>
    );

  const max = maxHp(target.baseHp, situation.level, game.generation, target.id);
  const hp = Math.max(1, Math.min(max, Math.round(max * hpShare)));
  const s: Situation = { ...situation, hp, maxHp: max };
  const rows = ballChances(game, target, s);
  const best = rows.find((r) => r.ball !== 'master');
  const set = <K extends keyof Situation>(key: K, value: Situation[K]) =>
    setSituation((current) => ({ ...current, [key]: value }));
  const chooseGame = (id: string) => {
    setGameId(id);
    const next = CATCH_GAMES.find((g) => g.id === id);
    // A Pokémon from a later generation does not exist in the game: back to Pikachu.
    if (next && speciesId > next.lastSpecies) setSpeciesId(25);
  };
  const hpColor = hp / max > 0.5 ? 'high' : hp / max > 0.2 ? 'mid' : 'low';
  const clampLevel = (value: number) => Math.max(1, Math.min(100, Math.round(value) || 1));

  return (
    <Shell>
      <div className="cr-layout">
        <section className="tb-panel cr-inputs" aria-labelledby="cr-inputs-title">
          <h3 id="cr-inputs-title" className="sr-only">
            {localized('Situação da captura', 'Capture situation')}
          </h3>
          <div className="tb-fields cr-fields">
            <label>
              {localized('Jogo', 'Game')}
              <select value={game.id} onChange={(event) => chooseGame(event.target.value)}>
                {CATCH_GAMES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {VERSION_GROUP_NAMES[g.id]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {localized('Status', 'Status')}
              <select
                value={situation.status}
                onChange={(event) => set('status', event.target.value as Status)}
              >
                {STATUS_OPTIONS.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="cr-target">
            <img src={spriteUrl(mon.id)} alt="" />
            <div className="cr-target-text">
              <strong>{monName(mon)}</strong>
              <span className="tb-types">
                {mon.types.map((type) => (
                  <TypeBadge key={type} type={type} />
                ))}
              </span>
              <small>
                {localized(
                  `Taxa de captura da espécie: ${target.rate}`,
                  `Species catch rate: ${target.rate}`,
                )}
              </small>
            </div>
          </div>
          <GuessInput
            pool={pool}
            onPick={(picked: GameMon) => setSpeciesId(picked.id)}
            placeholder={localized('Trocar de Pokémon', 'Change Pokémon')}
          />

          <div className="tb-fields cr-fields">
            <label>
              {localized('Nível do Pokémon selvagem', 'Wild Pokémon level')}
              <input
                type="number"
                min={1}
                max={100}
                value={situation.level}
                onChange={(event) => set('level', clampLevel(Number(event.target.value)))}
              />
            </label>
            {fields.myLevel && (
              <label>
                {localized('Nível do seu Pokémon', 'Your Pokémon’s level')}
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={situation.myLevel}
                  onChange={(event) => set('myLevel', clampLevel(Number(event.target.value)))}
                />
              </label>
            )}
            {fields.turn && (
              <label>
                {localized('Turno da batalha', 'Battle turn')}
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={situation.turn}
                  onChange={(event) =>
                    set(
                      'turn',
                      Math.max(1, Math.min(99, Math.round(Number(event.target.value)) || 1)),
                    )
                  }
                />
              </label>
            )}
          </div>

          <div className="cr-hp">
            <label htmlFor="cr-hp-range">
              {localized('HP restante', 'Remaining HP')}{' '}
              <strong>
                {hp}/{max} ({Math.round((hp / max) * 100)}%)
              </strong>
            </label>
            <div className={`cr-hp-bar cr-hp-${hpColor}`} aria-hidden="true">
              <span style={{ width: `${(hp / max) * 100}%` }} />
            </div>
            <input
              id="cr-hp-range"
              type="range"
              min={1}
              max={max}
              value={hp}
              onChange={(event) => setHpShare(Number(event.target.value) / max)}
            />
            <div className="cr-hp-quick">
              <button
                type="button"
                className="tb-button tb-button--quiet"
                onClick={() => setHpShare(1)}
              >
                {localized('Cheio', 'Full')}
              </button>
              <button
                type="button"
                className="tb-button tb-button--quiet"
                onClick={() => setHpShare(0.5)}
              >
                {localized('Metade', 'Half')}
              </button>
              <button
                type="button"
                className="tb-button tb-button--quiet"
                onClick={() => setHpShare(0)}
              >
                {localized('1 HP (False Swipe)', '1 HP (False Swipe)')}
              </button>
            </div>
            <p className="tb-note">
              {localized(
                'HP máximo com valores individuais médios, como num Pokémon selvagem recém-encontrado.',
                'Max HP with average individual values, like a freshly met wild Pokémon.',
              )}
            </p>
          </div>

          <div className="cr-checks">
            {fields.dark && (
              <Toggle
                label={localized('À noite ou numa caverna', 'At night or in a cave')}
                checked={situation.dark}
                onChange={(v) => set('dark', v)}
              />
            )}
            {fields.fishing && (
              <Toggle
                label={localized('Pescando', 'Fishing')}
                checked={situation.fishing}
                onChange={(v) => set('fishing', v)}
              />
            )}
            {fields.surfing && (
              <Toggle
                label={localized('Surfando ou na água', 'Surfing or on the water')}
                checked={situation.surfing}
                onChange={(v) => set('surfing', v)}
              />
            )}
            {fields.underwater && (
              <Toggle
                label={localized('Debaixo d’água (Dive)', 'Underwater (Dive)')}
                checked={situation.underwater}
                onChange={(v) => set('underwater', v)}
              />
            )}
            {fields.caught && (
              <Toggle
                label={localized('Já capturei essa espécie', 'I already caught this species')}
                checked={situation.caught}
                onChange={(v) => set('caught', v)}
              />
            )}
            {fields.loveMatch && !target.genderless && (
              <Toggle
                label={
                  game.generation === 2
                    ? localized(
                        'Meu Pokémon é da mesma espécie e do mesmo gênero',
                        'My Pokémon is the same species and gender',
                      )
                    : localized(
                        'Meu Pokémon é da mesma espécie e do gênero oposto',
                        'My Pokémon is the same species, opposite gender',
                      )
                }
                checked={situation.loveMatch}
                onChange={(v) => set('loveMatch', v)}
              />
            )}
            {fields.darkGrass && (
              <Toggle
                label={localized('Na grama escura', 'In dark grass')}
                checked={situation.darkGrass}
                onChange={(v) => set('darkGrass', v)}
              />
            )}
            {fields.overLevel && (
              <Toggle
                label={localized(
                  `Nível acima do seu Pokémon, sem a ${game.badge} Badge`,
                  `Higher level than your Pokémon, before the ${game.badge} Badge`,
                )}
                checked={situation.overLevel}
                onChange={(v) => set('overLevel', v)}
              />
            )}
          </div>
          {(fields.dex || fields.badgesMissing) && (
            <div className="tb-fields cr-fields">
              {fields.dex && (
                <label>
                  {localized('Espécies capturadas na Pokédex', 'Species caught in the Pokédex')}
                  <select
                    value={situation.dex}
                    onChange={(event) => set('dex', event.target.value as DexBucket)}
                  >
                    {DEX_BUCKETS.map((bucket) => (
                      <option key={bucket} value={bucket}>
                        {DEX_LABELS[bucket]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {fields.badgesMissing && (
                <label>
                  {localized(
                    'Insígnias que faltam para ele obedecer',
                    'Badges missing for it to obey',
                  )}
                  <select
                    value={situation.badgesMissing}
                    onChange={(event) => set('badgesMissing', Number(event.target.value))}
                  >
                    {Array.from({ length: 9 }, (_, n) => (
                      <option key={n} value={n}>
                        {n === 0 ? localized('Nenhuma (ele obedece)', 'None (it obeys)') : n}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
        </section>

        <section className="tb-panel cr-results" aria-labelledby="cr-results-title">
          <div className="tb-panel-head">
            <h3 id="cr-results-title">
              {localized('Chance por Poké Ball', 'Chance per Poké Ball')}
            </h3>
          </div>
          {best && (
            <p className="tb-note">
              {localized(
                `Melhor agora: ${BALL_NAMES[best.ball]}, ${percent(best.chance)} por arremesso.`,
                `Best right now: ${BALL_NAMES[best.ball]}, ${percent(best.chance)} per throw.`,
              )}
              {ULTRA_BEASTS.has(target.id) && game.generation >= 7
                ? localized(
                    ' Ultracriaturas resistem a toda bola que não seja a Beast Ball (×0,1).',
                    ' Ultra Beasts resist every ball except the Beast Ball (×0.1).',
                  )
                : ''}
            </p>
          )}
          <ol className="cr-balls">
            {rows.map((row) => (
              <li
                key={row.ball}
                className={row.effect.active && row.ball !== 'master' ? 'is-active' : ''}
              >
                <img src={ballSprite(row.ball)} alt="" loading="lazy" />
                <span className="cr-ball-text">
                  <strong>{BALL_NAMES[row.ball]}</strong>
                  <small>
                    {row.effect.active && row.ball !== 'master' && row.chance > 0 ? (
                      <Check aria-hidden="true" />
                    ) : row.chance === 0 ? (
                      <X aria-hidden="true" />
                    ) : null}
                    {ballNote(row, game, target, s)}
                  </small>
                </span>
                <span className="cr-ball-chance">
                  <strong>{percent(row.chance)}</strong>
                  <span className="cr-ball-bar" aria-hidden="true">
                    <span
                      style={{ width: `${Math.max(row.chance > 0 ? 2 : 0, row.chance * 100)}%` }}
                    />
                  </span>
                  {row.chance > 0 && row.chance < 1 && (
                    <small>
                      {localized(
                        `~${number(1 / row.chance)} bolas em média`,
                        `~${number(1 / row.chance)} balls on average`,
                      )}
                    </small>
                  )}
                </span>
              </li>
            ))}
          </ol>
          <p className="tb-note">
            {localized(
              `Fórmula da ${game.generation}ª geração, a mesma de ${VERSION_GROUP_NAMES[game.id]}. Só aparecem as bolas que dá para conseguir e usar contra Pokémon selvagens nesse jogo.`,
              `Generation ${game.generation} formula, the one ${VERSION_GROUP_NAMES[game.id]} uses. Only balls you can get and throw at wild Pokémon in this game are listed.`,
            )}
          </p>
        </section>
      </div>
    </Shell>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="cr-toggle">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <PokedexFrame>
      <div className="tb-page gm-page cr-page">
        <div className="tb-top">
          <Link to="/extras/" className="tb-button tb-back" aria-label="Extras" title="Extras">
            <ArrowLeft aria-hidden="true" />
          </Link>
          <h2>{localized('Calculadora de Captura', 'Catch Rate Calculator')}</h2>
        </div>
        <p className="tb-note">
          {localized(
            'Escolha o jogo, o Pokémon, o nível, o HP que sobrou e o status: cada Poké Ball que existe nesse jogo aparece numa linha com a chance exata de captura por arremesso, pela fórmula daquela geração.',
            'Pick the game, the Pokémon, its level, remaining HP and status: every Poké Ball in that game gets a row with the exact capture chance per throw, using that generation’s formula.',
          )}{' '}
          <GuideLink id="captura" />
        </p>
        {children}
        <GameGuide id="captura" />
      </div>
    </PokedexFrame>
  );
}
