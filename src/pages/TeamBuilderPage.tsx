import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ClipboardCopy,
  FileText,
  Link2,
  Lock,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide, GuideLink, SaveHint } from '@/components/GameGuide';
import { localized, siteLocale } from '@/lib/language';
import { VERSION_GROUP_NAMES } from '@/lib/pokemon/constants';
import {
  ALL_GAMES,
  casualDex,
  casualGames,
  isModGame,
  MOD_GAMES,
  MOD_NAMES,
  spriteFor,
  useCasualSources,
  useTeamBuilderData,
  useUsage,
  type ModsData,
  type TbDex,
  type TbPokemon,
} from '@/features/teambuilder/data';
import {
  TEAM_SIZE,
  battleForm,
  memberFromPick,
  teraType,
  type Team,
  type TeamMember,
  type TeamMode,
} from '@/features/teambuilder/team';
import { suggestPartners } from '@/features/teambuilder/analysis';
import { teamToShowdown } from '@/features/teambuilder/showdown';
import { teamToCobblemon } from '@/features/teambuilder/minecraft';
import {
  fillTeam,
  suggestItems,
  suggestMoves,
  suggestNature,
} from '@/features/teambuilder/recommend';
import {
  decodeText,
  encodeTeam,
  readHeader,
  teamToText,
  textToTeam,
  type TeamHeader,
} from '@/features/teambuilder/share';
import { PokemonPicker } from '@/components/teambuilder/PokemonPicker';
import { MemberEditor } from '@/components/teambuilder/MemberEditor';
import { TeamAnalysis } from '@/components/teambuilder/TeamAnalysis';
import { GameFeatures } from '@/components/teambuilder/GameFeatures';
import { TypeBadge } from '@/components/TypeBadge';
import { monthLabel, onlyInLabel, typeLabel } from '@/components/teambuilder/labels';
import './teambuilder.css';

const START: Team = { mode: 'competitive', format: 'vgc', game: 'champions', members: [] };

/** The last team stays on this device, so opening the builder again brings it back. */
const LAST_TEAM_KEY = 'adibdex-teambuilder-last-v1';
function readLastTeam() {
  try {
    return localStorage.getItem(LAST_TEAM_KEY) || undefined;
  } catch {
    return undefined;
  }
}
function saveLastTeam(code: string | undefined) {
  try {
    if (code) localStorage.setItem(LAST_TEAM_KEY, code);
    else localStorage.removeItem(LAST_TEAM_KEY);
  } catch {
    // Storage can be unavailable (private mode); the link still holds the team.
  }
}

export default function TeamBuilderPage() {
  const { code: linkCode } = useParams();
  const [code] = useState(() => linkCode ?? readLastTeam());
  const navigate = useNavigate();
  /** A team from the Randomizer has species only: give it starting sets once. */
  const location = useLocation();
  const [fill] = useState(() => !!(location.state as { fill?: boolean } | null)?.fill);
  const [team, setTeam] = useState<Team>(START);
  /** A shared link, or the team before a mode/game switch, waiting for its data. */
  const [pending, setPending] = useState<string | null>(null);
  const [ready, setReady] = useState(!code);
  const [selected, setSelected] = useState<number | 'new'>('new');
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const lastCode = useRef<string | undefined>(linkCode);

  const competitive = team.mode === 'competitive';
  const champions = useTeamBuilderData(competitive);
  const sources = useCasualSources(!competitive);
  const { data: usage } = useUsage(team.format, competitive);
  const casual = useMemo(
    () =>
      sources.catalog && sources.casual
        ? casualDex(sources.catalog, sources.casual, team.game)
        : undefined,
    [sources.catalog, sources.casual, team.game],
  );
  const dex: TbDex | undefined = competitive ? champions.data : casual;
  const games = useMemo(
    () => (sources.catalog ? casualGames(sources.catalog, Object.keys(VERSION_GROUP_NAMES)) : []),
    [sources.catalog],
  );
  const isError = competitive ? champions.isError : sources.isError;

  // Open a shared link: read its header first, then the team once that data is ready.
  useEffect(() => {
    if (!code || ready) return;
    let cancelled = false;
    decodeText(code).then((text) => {
      if (cancelled) return;
      const header = text && readHeader(text);
      if (!text || !header) return setReady(true);
      setTeam({ ...header, members: [] });
      setPending(text);
    });
    return () => {
      cancelled = true;
    };
    // Only the first address matters; later ones are written by this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!pending || !dex) return;
    // Champions sets come from the ladder numbers (null when they could not load).
    if (fill && !ready && competitive && usage === undefined) return;
    const read = textToTeam(pending, dex);
    const loaded = read && fill && !ready ? fillTeam(dex, read, usage) : read;
    if (loaded) {
      setTeam(loaded);
      setSelected(loaded.members.length ? 0 : 'new');
    }
    setPending(null);
    setReady(true);
  }, [pending, dex, fill, ready, competitive, usage]);

  // Keep the address (and this device) in sync, so the current link is always the team.
  useEffect(() => {
    if (!ready || pending) return;
    const sync = async () => {
      const next = team.members.length ? await encodeTeam(team) : undefined;
      saveLastTeam(next);
      if (next === lastCode.current) return;
      lastCode.current = next;
      navigate(next ? `/teambuilder/${next}` : '/teambuilder/', { replace: true });
    };
    let done = false;
    const timer = window.setTimeout(() => {
      done = true;
      void sync();
    }, 300);
    return () => {
      window.clearTimeout(timer);
      // Leaving right after a change: still remember it on this device.
      if (!done)
        void (team.members.length ? encodeTeam(team) : Promise.resolve(undefined)).then(
          saveLastTeam,
        );
    };
  }, [team, ready, pending, navigate]);

  /** Switching mode or game keeps the members that exist in the new data. */
  const switchTo = (header: Partial<TeamHeader>) => {
    const next = { ...team, ...header };
    if (team.members.length) {
      // Same text form as a link: re-read it once the new data is loaded.
      setPending(teamToText(next));
    }
    setTeam({ ...next, members: [] });
    setSelected('new');
  };

  const taken = useMemo(
    () =>
      new Set(
        team.members.map((m) => {
          const p = dex?.byId.get(m.species);
          return p?.base ?? m.species;
        }),
      ),
    [dex, team.members],
  );
  const suggestions = useMemo(
    () => (dex ? suggestPartners(dex, team, competitive ? usage : null) : []),
    [dex, team, usage, competitive],
  );

  const toolbar = (
    <>
      <div className="tb-top">
        <Link
          to="/"
          className="tb-button tb-back"
          aria-label={localized('Início', 'Home')}
          title={localized('Início', 'Home')}
        >
          <ArrowLeft aria-hidden="true" />
        </Link>
        <h2>Team Builder</h2>
      </div>
      <div className="tb-toolbar">
        <div className="tb-settings">
          <div className="tb-setting">
            <span id="tb-mode-label">{localized('Modo', 'Mode')}</span>
            <div className="tb-segmented" role="radiogroup" aria-labelledby="tb-mode-label">
              {(
                [
                  ['competitive', localized('Competitivo', 'Competitive')],
                  ['casual', 'Casual'],
                ] as [TeamMode, string][]
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={team.mode === mode}
                  onClick={() =>
                    team.mode !== mode &&
                    switchTo({ mode, game: mode === 'competitive' ? 'champions' : ALL_GAMES })
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <label className="tb-setting">
            <span>
              {localized('Jogo', 'Game')}
              {competitive && <Lock className="tb-lock" aria-hidden="true" />}
            </span>
            {competitive ? (
              <select disabled value="champions">
                <option value="champions">Pokémon Champions</option>
              </select>
            ) : (
              <select value={team.game} onChange={(e) => switchTo({ game: e.target.value })}>
                <option value={ALL_GAMES}>{localized('Todos os jogos', 'All games')}</option>
                {games.map((game) => (
                  <option key={game} value={game}>
                    {VERSION_GROUP_NAMES[game]}
                  </option>
                ))}
                {sources.casual?.mods && (
                  <optgroup label={localized('Mods do Minecraft', 'Minecraft mods')}>
                    {MOD_GAMES.map((game) => (
                      <option key={game} value={game}>
                        {MOD_NAMES[game]}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            )}
          </label>
          {competitive && (
            <div className="tb-setting">
              <span id="tb-format-label">{localized('Formato', 'Format')}</span>
              <div className="tb-segmented" role="radiogroup" aria-labelledby="tb-format-label">
                {(
                  [
                    ['vgc', localized('VGC (duplas)', 'VGC (doubles)')],
                    ['bss', localized('BSS (simples)', 'BSS (singles)')],
                  ] as const
                ).map(([format, label]) => (
                  <button
                    key={format}
                    type="button"
                    role="radio"
                    aria-checked={team.format === format}
                    onClick={() => setTeam({ ...team, format })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="tb-toolbar-actions">
          <CopyLink team={team} copied={copied} setCopied={setCopied} />
          <button
            type="button"
            className="tb-button"
            aria-expanded={exporting}
            aria-controls="tb-export"
            onClick={() => setExporting(!exporting)}
            disabled={!team.members.length}
          >
            <FileText aria-hidden="true" />
            {exportTitle(team.game)}
          </button>
          <button
            type="button"
            className="tb-button tb-button--quiet"
            onClick={() => {
              setTeam({ ...team, members: [] });
              setSelected('new');
            }}
            disabled={!team.members.length}
          >
            <RotateCcw aria-hidden="true" />
            {localized('Recomeçar', 'Start over')}
          </button>
        </div>
      </div>
      <p className="tb-note">
        {competitive
          ? localized(
              `${team.format === 'vgc' ? 'VGC 2026 Reg M-C: duplas, leva 6 e escolhe 4' : 'BSS Reg M-C: simples, leva 6 e escolhe 3'}. Regras, Stat Points e dados de uso do ladder.`,
              `${team.format === 'vgc' ? 'VGC 2026 Reg M-C: doubles, bring 6 pick 4' : 'BSS Reg M-C: singles, bring 6 pick 3'}. Rules, Stat Points and ladder usage data.`,
            )
          : localized(
              'Pokémon que dá para obter no jogo escolhido (sem trocar com outros jogos), com seus golpes e itens, análise de tipos e cobertura.',
              'Pokémon you can get in the chosen game (without trading from other games), with its moves and items, type and coverage analysis.',
            )}{' '}
        <GuideLink id="teambuilder" />
      </p>
      <SaveHint what="team" />
    </>
  );

  if (isError) {
    return (
      <PokedexFrame>
        <div className="tb-page">
          {toolbar}
          <p>{localized('Não foi possível carregar os dados.', 'Could not load the data.')}</p>
          <button
            type="button"
            className="tb-button"
            onClick={() => (competitive ? champions.refetch() : sources.refetch())}
          >
            {localized('Tentar de novo', 'Try again')}
          </button>
        </div>
      </PokedexFrame>
    );
  }
  if (!dex || !ready || pending) {
    return (
      <PokedexFrame>
        <div className="tb-page" aria-busy="true">
          {toolbar}
          <p className="tb-note">{localized('Carregando…', 'Loading…')}</p>
        </div>
      </PokedexFrame>
    );
  }

  const usageFor = (member: TeamMember) =>
    competitive ? usage?.pokemon[battleForm(dex, member)?.id ?? member.species] : undefined;
  const itemsExcept = (index: number) =>
    competitive
      ? new Set(team.members.flatMap((m, i) => (i !== index && m.item ? [m.item] : [])))
      : new Set<string>();
  const setMembers = (members: TeamMember[]) => setTeam({ ...team, members });
  const add = (pokemon: TbPokemon) => {
    const member = memberFromPick(
      dex,
      pokemon,
      usage && competitive ? usage.pokemon[pokemon.id] : undefined,
      itemsExcept(team.members.length),
    );
    // Casual has no ladder sets: start from the nature that fits its stats.
    if (!competitive && !dex.noNatures) member.nature = suggestNature(pokemon);
    setMembers([...team.members, member]);
    setSelected(team.members.length);
  };
  const current = typeof selected === 'number' ? team.members[selected] : undefined;
  const full = team.members.length >= TEAM_SIZE;

  return (
    <PokedexFrame>
      <div className="tb-page">
        {toolbar}

        {team.game !== ALL_GAMES && (
          <GameFeatures
            dex={dex}
            title={competitive ? 'Pokémon Champions' : gameTitle(team.game)}
          />
        )}

        {exporting && team.members.length > 0 && (
          <ShowdownExport
            dex={dex}
            team={team}
            cobblemon={sources.casual?.mods?.cobblemon}
            onClose={() => setExporting(false)}
          />
        )}

        <ol className="tb-slots" aria-label={localized('Time', 'Team')}>
          {Array.from({ length: TEAM_SIZE }, (_, i) => {
            const member = team.members[i];
            const form = member && battleForm(dex, member);
            if (!member || !form) {
              const isNext = i === team.members.length;
              return (
                <li key={i}>
                  <button
                    type="button"
                    className="tb-slot tb-slot--empty"
                    aria-current={isNext && selected === 'new' ? 'true' : undefined}
                    disabled={!isNext}
                    onClick={() => setSelected('new')}
                  >
                    <Plus aria-hidden="true" />
                    <span>{isNext ? localized('Adicionar', 'Add') : ''}</span>
                  </button>
                </li>
              );
            }
            return (
              <li key={i}>
                <button
                  type="button"
                  className="tb-slot"
                  aria-current={selected === i ? 'true' : undefined}
                  onClick={() => setSelected(i)}
                >
                  <img src={spriteFor(form.dexId, member.shiny)} alt="" />
                  {member.shiny && (
                    <Sparkles className="tb-shiny-mark" aria-label={localized('Shiny', 'Shiny')} />
                  )}
                  <span className="tb-slot-name">{form.name}</span>
                  <span className="tb-types">
                    {form.types.map((t) => (
                      <TypeBadge key={t} type={t.toLowerCase()} />
                    ))}
                  </span>
                  <span className="tb-slot-facts">
                    {member.item && dex.items[member.item] && (
                      <span className="tb-slot-item">{dex.items[member.item].name}</span>
                    )}
                    <SlotTags dex={dex} member={member} />
                    <span className="tb-slot-moves">
                      {member.moves.length
                        ? member.moves.map((id) => dex.moves[id]?.name ?? id).join(' · ')
                        : localized('sem golpes', 'no moves')}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="tb-layout">
          <div className="tb-main">
            {current ? (
              <MemberEditor
                key={`${selected}-${current.species}`}
                dex={dex}
                mode={team.mode}
                doubles={competitive && team.format === 'vgc'}
                moveTips={competitive ? [] : suggestMoves(dex, team, selected as number)}
                itemTips={competitive ? [] : suggestItems(dex, current)}
                member={current}
                usage={usageFor(current)}
                otherItems={itemsExcept(selected as number)}
                onChange={(member) =>
                  setMembers(team.members.map((m, i) => (i === selected ? member : m)))
                }
                onPopular={() => {
                  const form = battleForm(dex, current);
                  if (!form) return;
                  const member = {
                    ...memberFromPick(
                      dex,
                      form,
                      usageFor(current),
                      itemsExcept(selected as number),
                    ),
                    ...(current.shiny ? { shiny: true } : {}),
                  };
                  setMembers(team.members.map((m, i) => (i === selected ? member : m)));
                }}
                onRemove={() => {
                  const members = team.members.filter((_, i) => i !== selected);
                  setMembers(members);
                  setSelected(members.length ? 0 : 'new');
                }}
              />
            ) : full ? null : (
              <PokemonPicker
                dex={dex}
                usage={competitive ? usage : null}
                suggestions={suggestions}
                taken={competitive ? taken : new Set()}
                onPick={add}
                onClose={team.members.length ? () => setSelected(0) : undefined}
              />
            )}
          </div>
          <TeamAnalysis dex={dex} team={team} usage={competitive ? usage : null} />
        </div>

        <p className="tb-credits">
          {competitive
            ? localized(
                'Regras e golpes do Pokémon Champions: Pokémon Showdown. Uso no ladder: estatísticas públicas do Smogon',
                'Pokémon Champions rules and moves: Pokémon Showdown. Ladder usage: Smogon public stats',
              ) +
              (usage
                ? ` (${monthLabel(usage.month)}, ${usage.battles?.toLocaleString(siteLocale())} ${localized('batalhas', 'battles')}).`
                : '.')
            : team.game === 'cobblemon'
              ? localized(
                  'Pokémon, golpes e itens: PokeAPI, cruzada com os dados abertos do Cobblemon.',
                  'Pokémon, moves and items: PokeAPI, crossed with Cobblemon’s open data.',
                )
              : localized(
                  'Pokémon, golpes e itens: PokeAPI.',
                  'Pokémon, moves and items: PokeAPI.',
                )}
        </p>
        <GameGuide id="teambuilder" />
      </div>
    </PokedexFrame>
  );
}

function CopyLink({
  team,
  copied,
  setCopied,
}: {
  team: Team;
  copied: boolean;
  setCopied: (value: boolean) => void;
}) {
  const copy = async () => {
    const link = `${window.location.origin}/teambuilder/${await encodeTeam(team)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(localized('Copie o link do time:', 'Copy the team link:'), link);
    }
  };
  return (
    <button type="button" className="tb-button" onClick={copy} disabled={!team.members.length}>
      {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
      {copied ? localized('Link copiado', 'Link copied') : localized('Copiar link', 'Copy link')}
    </button>
  );
}

const gameTitle = (game: string) => (isModGame(game) ? MOD_NAMES[game] : VERSION_GROUP_NAMES[game]);
const exportTitle = (game: string) =>
  isModGame(game)
    ? localized(`Exportar para o ${MOD_NAMES[game]}`, `Export to ${MOD_NAMES[game]}`)
    : localized('Exportar para o Showdown', 'Export to Showdown');

/**
 * The team in Pokémon Showdown's text, ready to paste in its Teambuilder (Pixelmon's Pokémon
 * Editor reads it too), or as Cobblemon commands.
 */
function ShowdownExport({
  dex,
  team,
  cobblemon,
  onClose,
}: {
  dex: TbDex;
  team: Team;
  cobblemon?: ModsData['cobblemon'];
  onClose: () => void;
}) {
  const commands = team.game === 'cobblemon' && cobblemon;
  const text = commands ? teamToCobblemon(dex, team, cobblemon) : teamToShowdown(dex, team);
  const [copied, setCopied] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard access: leave the text selected so it can be copied by hand.
      area.current?.select();
    }
  };
  return (
    <section id="tb-export" className="tb-panel tb-export" aria-labelledby="tb-export-title">
      <div className="tb-panel-head">
        <h3 id="tb-export-title">{exportTitle(team.game)}</h3>
      </div>
      <p className="tb-note">
        {commands
          ? localized(
              'Num mundo com cheats ativados (ou como operador do servidor), cole cada linha no chat do Minecraft. O comando /pokegive dá o Pokémon a quem digitou. Itens que o Cobblemon não tem ficam de fora.',
              'In a world with cheats on (or as a server operator), paste each line in Minecraft’s chat. The /pokegive command gives the Pokémon to whoever typed it. Items Cobblemon lacks are left out.',
            )
          : team.game === 'pixelmon'
            ? localized(
                'No Pixelmon, o Editor de Pokémon (para operadores) importa este texto do Showdown. Ele também serve no Pokémon Showdown, em "Import from text".',
                'In Pixelmon, the Pokémon Editor (for operators) imports this Showdown text. It also works in Pokémon Showdown, in "Import from text".',
              )
            : localized(
                'No Pokémon Showdown, abra o Teambuilder, crie um time e use "Import from text". Cole este texto e salve.',
                'In Pokémon Showdown, open the Teambuilder, make a new team and use "Import from text". Paste this text and save.',
              )}
      </p>
      <textarea
        ref={area}
        className="tb-export-text"
        readOnly
        value={text}
        rows={Math.min(18, text.split('\n').length)}
        aria-label={
          commands
            ? localized('Comandos do Cobblemon', 'Cobblemon commands')
            : localized('Time no formato do Showdown', 'Team in Showdown format')
        }
        onFocus={(e) => e.currentTarget.select()}
      />
      <div className="tb-export-actions">
        <button type="button" className="tb-button" onClick={copy}>
          {copied ? <Check aria-hidden="true" /> : <ClipboardCopy aria-hidden="true" />}
          {copied
            ? localized('Texto copiado', 'Text copied')
            : localized('Copiar texto', 'Copy text')}
        </button>
        <button type="button" className="tb-button tb-button--quiet" onClick={onClose}>
          {localized('Fechar', 'Close')}
        </button>
      </div>
    </section>
  );
}

/** The game's own marks on a member: Tera Type, Gigantamax, version exclusive. */
function SlotTags({ dex, member }: { dex: TbDex; member: TeamMember }) {
  const pokemon = dex.byId.get(member.species);
  const tags = [
    dex.mechanics?.tera && `Tera ${typeLabel(teraType(dex, member))}`,
    member.gmax && dex.mechanics?.gmax?.[member.species] && 'Gigantamax',
    pokemon?.only && onlyInLabel(pokemon.only),
  ].filter(Boolean) as string[];
  if (!tags.length) return null;
  return (
    <span className="tb-tags">
      {tags.map((tag) => (
        <span key={tag} className="tb-tag">
          {tag}
        </span>
      ))}
    </span>
  );
}
