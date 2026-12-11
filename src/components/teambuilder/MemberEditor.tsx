import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Dices, Lock, Maximize2, Sparkles, Trash2, TrendingUp } from 'lucide-react';
import { getSiteLanguage, localized } from '@/lib/language';
import {
  spriteFor,
  useAbilityTextPt,
  type TbDex,
  type TbMove,
  type TbPokemon,
  type TbUsageEntry,
} from '@/features/teambuilder/data';
import {
  NATURES,
  STAT_KEYS,
  battleForm,
  calcStats,
  gmaxOf,
  isMegaStone,
  isZCrystal,
  maxMoveOf,
  megasOf,
  setSp,
  spTotal,
  teraType,
  teraTypes,
  zCrystalsFor,
  zMovesOf,
  type TeamMember,
  type TeamMode,
} from '@/features/teambuilder/team';
import { TypeBadge } from '@/components/TypeBadge';
import { list } from '@/features/teambuilder/verdict';
import {
  statProfile,
  suggestNature,
  randomMoves,
  suggestSpreads,
  type ItemTip,
  type MoveTip,
} from '@/features/teambuilder/recommend';
import {
  NATURE_OPTIONS,
  STAT_LABELS,
  natureLabel,
  onlyInLabel,
  percent,
  pick,
  regionalFormLabel,
  typeLabel,
} from './labels';

/** Where the effort points go, from the same profile as the nature. */
function trainingLabel(pokemon: TbPokemon) {
  const { physical, attacker } = statProfile(pokemon);
  if (attacker)
    return `${STAT_LABELS[physical ? 'atk' : 'spa']} ${localized('e', 'and')} ${STAT_LABELS.spe}`;
  return `${STAT_LABELS.hp} ${localized('e defesas', 'and defenses')}`;
}

const CATEGORY_LABELS = {
  Physical: localized('Físico', 'Physical'),
  Special: localized('Especial', 'Special'),
  Status: 'Status',
};

/** Category, power and accuracy: what decides the damage, in one line. */
function moveDetails(move: TbMove) {
  const parts = [CATEGORY_LABELS[move.category]];
  if (move.power) parts.push(`${localized('Poder', 'Power')} ${move.power}`);
  // Moves on itself or its side (Swords Dance, Roost, Tailwind) never "miss": say nothing.
  const onSelf =
    move.category === 'Status' && /^(self|allySide|allyTeam|allies|all)$/.test(move.target);
  if (!onSelf)
    parts.push(
      move.accuracy
        ? `${localized('Precisão', 'Accuracy')} ${move.accuracy}%`
        : localized('Nunca erra', 'Never misses'),
    );
  if (move.priority)
    parts.push(
      `${localized('Prioridade', 'Priority')} ${move.priority > 0 ? '+' : ''}${move.priority}`,
    );
  return parts.join(' · ');
}

interface Props {
  dex: TbDex;
  mode: TeamMode;
  /** VGC: offers a Trick Room spread for slow attackers. */
  doubles?: boolean;
  /** Casual tips: moves and items picked from stats, types and the team's coverage. */
  moveTips?: MoveTip[];
  itemTips?: ItemTip[];
  member: TeamMember;
  usage: TbUsageEntry | undefined;
  /** Items held by the other members (Item Clause). */
  otherItems: Set<string>;
  onChange: (member: TeamMember) => void;
  onPopular: () => void;
  onRemove: () => void;
}

export function MemberEditor({
  dex,
  mode,
  doubles = false,
  moveTips = [],
  itemTips = [],
  member,
  usage,
  otherItems,
  onChange,
  onPopular,
  onRemove,
}: Props) {
  const pokemon = dex.byId.get(member.species);
  const form = battleForm(dex, member) ?? pokemon;
  const share = (list: [string, number][] | undefined, id: string) =>
    list?.find(([key]) => key === id)?.[1];

  const moveOptions = useMemo(() => {
    if (!pokemon) return { popular: [], rest: [], previous: [] };
    const byName = (a: string, b: string) => dex.moves[a].name.localeCompare(dex.moves[b].name);
    const popular = (usage?.moves ?? [])
      .map(([id]) => id)
      .filter((id) => pokemon.moves.includes(id));
    const rest = pokemon.moves.filter((id) => !popular.includes(id)).sort(byName);
    // Learned by a pre-evolution only: still usable if it learned them before evolving.
    const previous = Object.keys(pokemon.prevoMoves ?? {})
      .filter((id) => dex.moves[id])
      .sort(byName);
    return { popular, rest, previous };
  }, [dex, pokemon, usage]);

  const itemOptions = useMemo(() => {
    // Mega Stones come from the form picker, which locks the item to the right stone.
    const popular = (usage?.items ?? [])
      .map(([id]) => id)
      .filter((id) => dex.items[id] && !isMegaStone(dex, id) && !isZCrystal(dex, id));
    const rest = Object.entries(dex.items)
      .filter(([id]) => !popular.includes(id) && !isMegaStone(dex, id) && !isZCrystal(dex, id))
      .sort((a, b) => a[1].name.localeCompare(b[1].name))
      .map(([id]) => id);
    return { popular, rest };
  }, [dex, usage]);
  const megas = useMemo(() => megasOf(dex, member.species), [dex, member.species]);
  /** Sun/Moon: the type crystals and its own one, in a group of their own. */
  const crystals = useMemo(
    () =>
      zCrystalsFor(dex, member.species).sort((a, b) =>
        dex.items[a].name.localeCompare(dex.items[b].name),
      ),
    [dex, member.species],
  );

  const abilityPt = useAbilityTextPt(getSiteLanguage() === 'pt' && !dex.noAbilities);

  if (!pokemon || !form) return null;
  const competitive = mode === 'competitive';
  const recommended = suggestNature(form);
  const [plus, minus] = NATURES[member.nature] ?? [null, null];
  const stats = calcStats(form.stats, member.sp, member.nature);
  const left = dex.rules.statPoints - spTotal(member.sp);
  const update = (patch: Partial<TeamMember>) => onChange({ ...member, ...patch });
  /** Battles as a Mega: the item is its Mega Stone and can't change while that form is on. */
  const mega = form.mega ? form : undefined;
  const sprite = spriteFor(form.dexId, member.shiny);
  const zMoves = zMovesOf(dex, member);
  const crystal = dex.mechanics?.zMoves?.[member.item];
  const gmax = gmaxOf(dex, member.species);
  const tera = dex.mechanics?.tera ? teraType(dex, member) : undefined;

  const moveLabel = (id: string) => {
    const move = dex.moves[id];
    const used = share(usage?.moves, id);
    const from = pokemon?.prevoMoves?.[id];
    return `${move.name} · ${typeLabel(move.type)}${move.power ? ` · ${move.power}` : ''}${
      used ? ` · ${percent(used)}` : ''
    }${from ? ` · ${localized('como', 'as')} ${from}` : ''}`;
  };

  return (
    <section className="tb-panel tb-editor" aria-labelledby="tb-editor-title">
      <div className="tb-editor-head">
        <img src={sprite} alt="" />
        <div>
          <h3 id="tb-editor-title">
            {form.name}
            {member.shiny && (
              <Sparkles className="tb-shiny-mark" aria-label={localized('Shiny', 'Shiny')} />
            )}
          </h3>
          <div className="tb-types">
            {form.types.map((t) => (
              <TypeBadge key={t} type={t.toLowerCase()} />
            ))}
          </div>
          <p className="tb-field-note tb-editor-facts">
            {localized('Atributos', 'Stats')} {form.stats.reduce((a, b) => a + b, 0)} ·{' '}
            {localized('Vel. base', 'Base Spe')} {form.stats[5]}
            {usage
              ? ` · ${localized('uso no ladder', 'ladder usage')} ${percent(usage.usage)}`
              : ''}
            {' · '}
            <Link to={`/pokemon/${form.dexId}/`} className="tb-inline-link">
              {localized('ver na Pokédex', 'see in the Pokédex')}
            </Link>
          </p>
          {(pokemon.only || pokemon.regional) && (
            <p className="tb-field-note tb-tags">
              {pokemon.regional && (
                <span className="tb-tag">{regionalFormLabel(pokemon.regional)}</span>
              )}
              {pokemon.only && <span className="tb-tag">{onlyInLabel(pokemon.only)}</span>}
              {pokemon.only &&
                localized(
                  'Na outra versão, só vem por troca.',
                  'In the other version, it only comes by trading.',
                )}
            </p>
          )}
          {pokemon.finalHere && (
            <p className="tb-field-note">
              {localized(
                `Forma final neste jogo: ${list(pokemon.finalHere, 'e')} não ${pokemon.finalHere.length > 1 ? 'estão' : 'está'} nele, então não tem como evoluir.`,
                `Final form in this game: ${list(pokemon.finalHere, 'and')} ${pokemon.finalHere.length > 1 ? 'are' : 'is'} not in it, so it can't evolve.`,
              )}
            </p>
          )}
        </div>
        <div className="tb-editor-actions">
          {usage && (
            <button type="button" className="tb-button" onClick={onPopular}>
              <TrendingUp aria-hidden="true" />
              {localized('Set mais usado', 'Most used set')}
            </button>
          )}
          <button
            type="button"
            className="tb-button"
            aria-pressed={!!member.shiny}
            onClick={() => update({ shiny: !member.shiny })}
            title={localized(
              'Mostra o sprite shiny (só muda a aparência)',
              'Shows the shiny sprite (looks only)',
            )}
          >
            <Sparkles aria-hidden="true" />
            Shiny
          </button>
          {gmax && (
            <button
              type="button"
              className="tb-button"
              aria-pressed={!!member.gmax}
              onClick={() => update({ gmax: !member.gmax || undefined })}
              title={localized(
                `Ao usar Dynamax, vira a forma Gigantamax e ganha ${gmax.move}`,
                `When it Dynamaxes, it takes its Gigantamax form and gets ${gmax.move}`,
              )}
            >
              <Maximize2 aria-hidden="true" />
              Gigantamax
            </button>
          )}
          <button
            type="button"
            className="tb-button"
            onClick={() => update({ moves: randomMoves(dex, pokemon) })}
            title={localized(
              'Sorteia 4 golpes entre os que ele aprende neste jogo',
              'Draws 4 moves among the ones it learns in this game',
            )}
          >
            <Dices aria-hidden="true" />
            {localized('Golpes aleatórios', 'Random moves')}
          </button>
          <button type="button" className="tb-button tb-button--quiet" onClick={onRemove}>
            <Trash2 aria-hidden="true" />
            {localized('Remover', 'Remove')}
          </button>
        </div>
      </div>

      <div className="tb-fields">
        {megas.length > 0 && (
          <label>
            <span>{localized('Forma', 'Form')}</span>
            <select
              value={mega?.id ?? ''}
              onChange={(e) => {
                const next = megas.find((m) => m.id === e.target.value);
                update({ item: next?.stone ?? '' });
              }}
            >
              <option value="">{pokemon.name}</option>
              {megas.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <small className="tb-field-note">
              {mega
                ? localized(
                    `Entra na batalha com ${dex.items[mega.stone!]?.name} e Mega Evolui.`,
                    `Holds ${dex.items[mega.stone!]?.name} and Mega Evolves in battle.`,
                  )
                : localized(
                    'Escolha a Mega para ela segurar a Mega Stone certa.',
                    'Pick the Mega to have it hold the right Mega Stone.',
                  )}
            </small>
          </label>
        )}
        {!dex.noAbilities && (
          <label>
            <span>{localized('Habilidade', 'Ability')}</span>
            <select value={member.ability} onChange={(e) => update({ ability: e.target.value })}>
              {pokemon.abilities.map((id) => (
                <option key={id} value={id}>
                  {dex.abilities[id]?.name ?? id}
                  {share(usage?.abilities, id) ? ` · ${percent(share(usage?.abilities, id)!)}` : ''}
                </option>
              ))}
            </select>
            {abilityPt?.[member.ability] ? (
              <small className="tb-field-note">{abilityPt[member.ability]}</small>
            ) : (
              dex.abilities[member.ability]?.desc && (
                <small className="tb-field-note" lang="en">
                  {dex.abilities[member.ability].desc}
                </small>
              )
            )}
          </label>
        )}
        {!dex.noItems && (
          <label>
            <span>
              {localized('Item', 'Item')}
              {mega && <Lock className="tb-lock" aria-hidden="true" />}
            </span>
            <select
              value={member.item}
              disabled={!!mega}
              onChange={(e) => update({ item: e.target.value })}
            >
              {mega && <option value={member.item}>{dex.items[member.item]?.name}</option>}
              <option value="">{localized('Nenhum', 'None')}</option>
              {[
                [localized('Mais usados', 'Most used'), itemOptions.popular],
                [localized('Cristais Z', 'Z-Crystals'), crystals],
                [localized('Todos', 'All'), itemOptions.rest],
              ].map(([label, ids]) =>
                (ids as string[]).length ? (
                  <optgroup key={label as string} label={label as string}>
                    {(ids as string[]).map((id) => (
                      <option key={id} value={id}>
                        {dex.items[id].name}
                        {share(usage?.items, id) ? ` · ${percent(share(usage?.items, id)!)}` : ''}
                        {otherItems.has(id) ? ` (${localized('repetido', 'duplicate')})` : ''}
                      </option>
                    ))}
                  </optgroup>
                ) : null,
              )}
            </select>
            {mega && (
              <small className="tb-field-note">
                {localized(
                  'Travado na Mega Stone. Para trocar, volte para a forma normal.',
                  'Locked to the Mega Stone. To change it, go back to the regular form.',
                )}
              </small>
            )}
            {crystal && (
              <small className={`tb-field-note${zMoves.length ? '' : ' tb-bad'}`}>
                {zMoves.length
                  ? localized(
                      `Movimento Z: ${list(
                        zMoves.map(([id, z]) => `${dex.moves[id].name} vira ${z}`),
                        'e',
                      )}, uma vez por batalha.`,
                      `Z-Move: ${list(
                        zMoves.map(([id, z]) => `${dex.moves[id].name} becomes ${z}`),
                        'and',
                      )}, once per battle.`,
                    )
                  : crystal.from
                    ? localized(
                        `Precisa do golpe ${dex.moves[crystal.from]?.name ?? crystal.from} para virar ${crystal.move}.`,
                        `Needs the move ${dex.moves[crystal.from]?.name ?? crystal.from} to become ${crystal.move}.`,
                      )
                    : localized(
                        `Nenhum golpe do tipo ${typeLabel(crystal.type ?? '')}: o cristal não faz nada.`,
                        `No ${typeLabel(crystal.type ?? '')}-type move: the crystal does nothing.`,
                      )}
              </small>
            )}
          </label>
        )}
        {tera && (
          <label>
            <span>{localized('Tipo Tera', 'Tera Type')}</span>
            <select
              value={tera}
              onChange={(e) =>
                update({ tera: e.target.value === form.types[0] ? undefined : e.target.value })
              }
            >
              {teraTypes(dex).map((type) => (
                <option key={type} value={type}>
                  {typeLabel(type)}
                  {form.types.includes(type) ? ` · ${localized('tipo dele', 'its own type')}` : ''}
                </option>
              ))}
            </select>
            <small className="tb-field-note">
              {tera === 'Stellar'
                ? localized(
                    'Estelar: mantém os tipos e dá um reforço único a cada tipo de golpe.',
                    'Stellar: keeps its types and boosts each move type once.',
                  )
                : form.types.includes(tera)
                  ? localized(
                      `Ao Terastalizar, fica só ${typeLabel(tera)} e reforça ainda mais esses golpes.`,
                      `When it Terastallizes, it becomes pure ${typeLabel(tera)} and powers up those moves even more.`,
                    )
                  : localized(
                      `Ao Terastalizar, vira ${typeLabel(tera)}: muda fraquezas e resistências.`,
                      `When it Terastallizes, it turns ${typeLabel(tera)}: its weaknesses and resistances change.`,
                    )}
            </small>
          </label>
        )}
        {!dex.noNatures && (
          <label className="tb-field-wide">
            <span>
              {competitive
                ? localized('Natureza (Stat Alignment)', 'Nature (Stat Alignment)')
                : localized('Natureza', 'Nature')}
            </span>
            <select value={member.nature} onChange={(e) => update({ nature: e.target.value })}>
              {NATURE_OPTIONS.map((id) => (
                <option key={id} value={id}>
                  {natureLabel(id)}
                  {id === recommended ? ` · ${localized('recomendada', 'recommended')}` : ''}
                </option>
              ))}
            </select>
            {member.nature !== recommended && (
              <button
                type="button"
                className="tb-link-button"
                onClick={() => update({ nature: recommended })}
              >
                {localized('Usar a recomendada', 'Use the recommended one')}:{' '}
                {natureLabel(recommended)}
              </button>
            )}
          </label>
        )}
      </div>

      <fieldset className="tb-moves">
        <legend>{localized('Golpes', 'Moves')}</legend>
        {[0, 1, 2, 3].map((slot) => (
          <div key={slot} className="tb-move">
            <select
              aria-label={`${localized('Golpe', 'Move')} ${slot + 1}`}
              value={member.moves[slot] ?? ''}
              onChange={(e) => {
                const moves = [...member.moves];
                moves[slot] = e.target.value;
                update({ moves: [...new Set(moves.filter(Boolean))] });
              }}
            >
              <option value="">—</option>
              {[
                [localized('Mais usados', 'Most used'), moveOptions.popular],
                [
                  moveOptions.popular.length
                    ? localized('Todos', 'All')
                    : localized('Aprende', 'Learns'),
                  moveOptions.rest,
                ],
                [
                  localized('Aprendidos antes de evoluir', 'Learned before evolving'),
                  moveOptions.previous,
                ],
              ].map(([label, ids]) =>
                (ids as string[]).length ? (
                  <optgroup key={label as string} label={label as string}>
                    {(ids as string[]).map((id) => (
                      <option
                        key={id}
                        value={id}
                        disabled={member.moves.includes(id) && member.moves[slot] !== id}
                      >
                        {moveLabel(id)}
                      </option>
                    ))}
                  </optgroup>
                ) : null,
              )}
            </select>
            {member.moves[slot] && dex.moves[member.moves[slot]] && (
              <small className="tb-field-note">
                {moveDetails(dex.moves[member.moves[slot]])}
                {zMoves.some(([id]) => id === member.moves[slot]) && (
                  <>
                    {' · '}
                    <strong>Z: {zMoves.find(([id]) => id === member.moves[slot])![1]}</strong>
                  </>
                )}
                {maxMoveOf(dex, member, member.moves[slot]) && (
                  <>
                    {' · '}
                    Dynamax: {maxMoveOf(dex, member, member.moves[slot])}
                  </>
                )}
                {pokemon.prevoMoves?.[member.moves[slot]] && (
                  <>
                    {' · '}
                    <em>
                      {localized(
                        `aprendido como ${pokemon.prevoMoves[member.moves[slot]]}, antes de evoluir`,
                        `learned as ${pokemon.prevoMoves[member.moves[slot]]}, before evolving`,
                      )}
                    </em>
                  </>
                )}
              </small>
            )}
          </div>
        ))}
      </fieldset>
      {(moveTips.length > 0 && member.moves.length < 4) || (!mega && itemTips.length > 0) ? (
        <div className="tb-tips">
          <h4>{localized('Sugestões', 'Suggestions')}</h4>
          {member.moves.length < 4 && moveTips.length > 0 && (
            <ul aria-label={localized('Golpes sugeridos', 'Suggested moves')}>
              {moveTips.map((tip) => (
                <li key={tip.id}>
                  <button
                    type="button"
                    onClick={() => update({ moves: [...member.moves, tip.id].slice(0, 4) })}
                  >
                    <strong>+ {dex.moves[tip.id].name}</strong>
                    <small>
                      {typeLabel(dex.moves[tip.id].type)} ·{' '}
                      {dex.moves[tip.id].power ? `${dex.moves[tip.id].power} · ` : ''}
                      {tip.reasons.map(pick).join(' · ')}
                    </small>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!mega && itemTips.length > 0 && (
            <ul aria-label={localized('Itens sugeridos', 'Suggested items')}>
              {itemTips.map((tip) => (
                <li key={tip.id}>
                  <button type="button" onClick={() => update({ item: tip.id })}>
                    <strong>{dex.items[tip.id].name}</strong>
                    <small>{pick(tip.reason)}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {competitive && (
        <div className="tb-tips">
          <h4>{localized('Distribuições sugeridas', 'Suggested spreads')}</h4>
          <ul aria-label={localized('Distribuições sugeridas', 'Suggested spreads')}>
            {suggestSpreads(form, usage?.spreads, doubles).map((tip) => (
              <li key={`${tip.nature}${tip.sp.join('.')}`}>
                <button type="button" onClick={() => update({ nature: tip.nature, sp: tip.sp })}>
                  <strong>{natureLabel(tip.nature)}</strong>
                  <small>
                    {STAT_KEYS.flatMap((key, i) =>
                      tip.sp[i] ? [`${tip.sp[i]} ${STAT_LABELS[key]}`] : [],
                    ).join(' / ')}
                  </small>
                  <small>
                    {pick(tip.label)}
                    {tip.share ? ` · ${percent(tip.share)}` : ''}
                  </small>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {competitive ? (
        <fieldset className="tb-stats">
          <legend>
            Stat Points{' '}
            <span className={left < 0 ? 'tb-bad' : ''}>
              {localized(
                `${left} de ${dex.rules.statPoints} livres`,
                `${left} of ${dex.rules.statPoints} left`,
              )}
            </span>
          </legend>
          {STAT_KEYS.map((key, i) => (
            <div key={key} className="tb-stat-row">
              <span className="tb-stat-name">{STAT_LABELS[key]}</span>
              <span className="tb-stat-base" title={localized('Base', 'Base')}>
                {form.stats[i]}
              </span>
              <input
                type="range"
                min={0}
                max={dex.rules.maxStatPoints}
                value={member.sp[i]}
                aria-label={`Stat Points ${STAT_LABELS[key]}`}
                onChange={(e) => update({ sp: setSp(member.sp, i, Number(e.target.value)) })}
              />
              <input
                type="number"
                min={0}
                max={dex.rules.maxStatPoints}
                value={member.sp[i]}
                aria-label={`Stat Points ${STAT_LABELS[key]} (${localized('número', 'number')})`}
                onChange={(e) => update({ sp: setSp(member.sp, i, Number(e.target.value)) })}
              />
              <strong className="tb-stat-total">{stats[i]}</strong>
            </div>
          ))}
        </fieldset>
      ) : (
        <div className="tb-stats">
          <h4>
            {localized('Atributos base', 'Base stats')}{' '}
            <span className="tb-heading-note">
              {localized('total', 'total')} {form.stats.reduce((a, b) => a + b, 0)}
            </span>
          </h4>
          <p className="tb-field-note tb-training">
            {!dex.noNatures && (
              <>
                {localized('Natureza recomendada', 'Recommended nature')}:{' '}
                <strong>{natureLabel(recommended)}</strong>.{' '}
              </>
            )}
            {localized('Treino (EVs)', 'Training (EVs)')}: {trainingLabel(form)}.
          </p>
          {STAT_KEYS.map((key, i) => (
            <div key={key} className="tb-base-row">
              <span
                className="tb-stat-name"
                title={
                  key === plus
                    ? localized('+10% pela natureza', '+10% from the nature')
                    : key === minus
                      ? localized('−10% pela natureza', '−10% from the nature')
                      : undefined
                }
              >
                {STAT_LABELS[key]}
                {!dex.noNatures && key === plus && <span className="tb-up"> ↑</span>}
                {!dex.noNatures && key === minus && <span className="tb-down"> ↓</span>}
              </span>
              <span className="tb-base-bar" aria-hidden="true">
                <i style={{ width: `${Math.min(100, (form.stats[i] / 200) * 100)}%` }} />
              </span>
              <strong className="tb-stat-total">{form.stats[i]}</strong>
            </div>
          ))}
        </div>
      )}
      {form.id !== pokemon.id && (
        <p className="tb-note">
          {localized(
            `Os atributos mostrados são de ${form.name}, que entra Mega Evoluindo.`,
            `Stats shown are for ${form.name}, after Mega Evolving.`,
          )}
        </p>
      )}
    </section>
  );
}
