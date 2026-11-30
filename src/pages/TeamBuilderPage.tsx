import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Link2, Plus, RotateCcw } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { localized } from '@/lib/language';
import {
  spriteFor,
  useTeamBuilderData,
  useUsage,
  type FormatId,
  type TbPokemon,
} from '@/features/teambuilder/data';
import {
  TEAM_SIZE,
  battleForm,
  memberFromPick,
  type Team,
  type TeamMember,
} from '@/features/teambuilder/team';
import { suggestPartners } from '@/features/teambuilder/analysis';
import { decodeTeam, encodeTeam } from '@/features/teambuilder/share';
import { PokemonPicker } from '@/components/teambuilder/PokemonPicker';
import { MemberEditor } from '@/components/teambuilder/MemberEditor';
import { TeamAnalysis } from '@/components/teambuilder/TeamAnalysis';
import { TypeBadge } from '@/components/TypeBadge';
import './teambuilder.css';

const EMPTY: Team = { format: 'vgc', members: [] };

export default function TeamBuilderPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { data: dex, isError, refetch } = useTeamBuilderData();
  const [team, setTeam] = useState<Team>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<number | 'new'>('new');
  const [copied, setCopied] = useState(false);
  const { data: usage } = useUsage(team.format);
  const lastCode = useRef<string | undefined>(code);

  // Open a shared link once the data is ready.
  useEffect(() => {
    if (!dex || loaded) return;
    let cancelled = false;
    (async () => {
      const shared = code ? await decodeTeam(code, dex) : null;
      if (cancelled) return;
      if (shared) {
        setTeam(shared);
        setSelected(shared.members.length ? 0 : 'new');
      }
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [dex, code, loaded]);

  // Keep the address in sync, so the current link is always the team.
  useEffect(() => {
    if (!loaded) return;
    const timer = window.setTimeout(async () => {
      const next = team.members.length ? await encodeTeam(team) : undefined;
      if (next === lastCode.current) return;
      lastCode.current = next;
      navigate(next ? `/teambuilder/${next}` : '/teambuilder', { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [team, loaded, navigate]);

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
    () => (dex ? suggestPartners(dex, team, usage) : []),
    [dex, team, usage],
  );

  if (isError) {
    return (
      <PokedexFrame>
        <div className="tb-page">
          <p>{localized('Não foi possível carregar os dados.', 'Could not load the data.')}</p>
          <button type="button" className="tb-button" onClick={() => refetch()}>
            {localized('Tentar de novo', 'Try again')}
          </button>
        </div>
      </PokedexFrame>
    );
  }
  if (!dex || !loaded) {
    return (
      <PokedexFrame>
        <div className="tb-page" aria-busy="true">
          <p className="tb-note">{localized('Carregando…', 'Loading…')}</p>
        </div>
      </PokedexFrame>
    );
  }

  const usageOf = (member: TeamMember) =>
    usage?.pokemon[battleForm(dex, member)?.id ?? member.species];
  const itemsExcept = (index: number) =>
    new Set(team.members.flatMap((m, i) => (i !== index && m.item ? [m.item] : [])));

  const setMembers = (members: TeamMember[]) => setTeam({ ...team, members });
  const add = (pokemon: TbPokemon) => {
    const member = memberFromPick(
      dex,
      pokemon,
      usage?.pokemon[pokemon.id],
      itemsExcept(team.members.length),
    );
    setMembers([...team.members, member]);
    setSelected(team.members.length);
  };
  const current = typeof selected === 'number' ? team.members[selected] : undefined;
  const full = team.members.length >= TEAM_SIZE;

  const copyLink = async () => {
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
    <PokedexFrame>
      <div className="tb-page">
        <div className="home-screen-heading">
          <h2>Team Builder</h2>
          <span className="tb-subtitle">Pokémon Champions</span>
        </div>

        <div className="tb-toolbar">
          <div className="tb-formats" role="radiogroup" aria-label={localized('Formato', 'Format')}>
            {dex.formats.map((format) => (
              <button
                key={format.id}
                type="button"
                role="radio"
                aria-checked={team.format === format.id}
                onClick={() => setTeam({ ...team, format: format.id as FormatId })}
              >
                <strong>{format.label}</strong>
                <small>
                  {format.gameType === 'doubles'
                    ? localized('Duplas · leva 6, escolhe 4', 'Doubles · bring 6, pick 4')
                    : localized('Simples · leva 6, escolhe 3', 'Singles · bring 6, pick 3')}
                </small>
              </button>
            ))}
          </div>
          <div className="tb-toolbar-actions">
            <button
              type="button"
              className="tb-button"
              onClick={copyLink}
              disabled={!team.members.length}
            >
              {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
              {copied
                ? localized('Link copiado', 'Link copied')
                : localized('Copiar link', 'Copy link')}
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
                  <img src={spriteFor(form.dexId)} alt="" />
                  <span className="tb-slot-name">{form.name}</span>
                  <span className="tb-types">
                    {form.types.map((t) => (
                      <TypeBadge key={t} type={t.toLowerCase()} />
                    ))}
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
                member={current}
                usage={usageOf(current)}
                otherItems={itemsExcept(selected as number)}
                onChange={(member) =>
                  setMembers(team.members.map((m, i) => (i === selected ? member : m)))
                }
                onPopular={() => {
                  const pokemon = dex.byId.get(current.species);
                  const form = battleForm(dex, current);
                  if (!pokemon || !form) return;
                  const member = memberFromPick(
                    dex,
                    form,
                    usageOf(current),
                    itemsExcept(selected as number),
                  );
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
                usage={usage}
                suggestions={suggestions}
                taken={taken}
                onPick={add}
                onClose={team.members.length ? () => setSelected(0) : undefined}
              />
            )}
          </div>
          <TeamAnalysis dex={dex} team={team} usage={usage} />
        </div>

        <p className="tb-credits">
          {localized(
            'Regras e golpes do Pokémon Champions: Pokémon Showdown. Uso no ladder: estatísticas públicas do Smogon',
            'Pokémon Champions rules and moves: Pokémon Showdown. Ladder usage: Smogon public stats',
          )}
          {usage
            ? ` (${usage.month}, ${usage.battles?.toLocaleString()} ${localized('batalhas', 'battles')}).`
            : '.'}
        </p>
      </div>
    </PokedexFrame>
  );
}
