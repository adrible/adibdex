import { AlertTriangle, CheckCircle2, CircleSlash, Lightbulb, ThumbsUp } from 'lucide-react';
import { localized } from '@/lib/language';
import { spriteFor, type TbDex, type TbUsage } from '@/features/teambuilder/data';
import {
  commonThreats,
  defensiveChart,
  offensiveCoverage,
  speedTiers,
  teamRoles,
  validate,
} from '@/features/teambuilder/analysis';
import { battleForm, type Team } from '@/features/teambuilder/team';
import { teamVerdict, type Verdict } from '@/features/teambuilder/verdict';
import { TypeBadge } from '@/components/TypeBadge';
import { pick } from './labels';

const MULTIPLIER: Record<string, string> = {
  '0': '0',
  '0.25': '¼',
  '0.5': '½',
  '1': '',
  '2': '2',
  '4': '4',
};

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="tb-verdict-meter">
      <span>{label}</span>
      <div className="tb-verdict-bar" aria-hidden="true">
        <span style={{ width: `${value}%` }} />
      </div>
      <strong>{value}</strong>
    </div>
  );
}

/** "What I think of your team": the casual team's rating and remarks. */
function TeamVerdict({ verdict }: { verdict: Verdict }) {
  const tier =
    verdict.total >= 85
      ? 'is-top'
      : verdict.total >= 70
        ? 'is-good'
        : verdict.total >= 55
          ? 'is-ok'
          : 'is-low';
  return (
    <div className="tb-panel tb-verdict">
      <h4>{localized('O que achei do seu time', 'What I think of your team')}</h4>
      <div className="tb-verdict-head">
        <span
          className={`tb-verdict-score ${tier}`}
          aria-label={localized(`Nota ${verdict.total} de 100`, `Score ${verdict.total} of 100`)}
        >
          <strong>{verdict.total}</strong>
          <small>/100</small>
        </span>
        <div className="tb-verdict-meters">
          <p className="tb-verdict-headline">{pick(verdict.headline)}</p>
          <Meter label={localized('Força', 'Power')} value={verdict.power} />
          <Meter label={localized('Cobertura', 'Coverage')} value={verdict.coverage} />
          <Meter label={localized('Defesa', 'Defense')} value={verdict.defense} />
          <Meter label={localized('Equilíbrio', 'Balance')} value={verdict.balance} />
          <Meter label={localized('Montagem', 'Build')} value={verdict.build} />
        </div>
      </div>
      {verdict.strengths.length > 0 && (
        <>
          <h5>{localized('Pontos fortes', 'Strengths')}</h5>
          <ul className="tb-verdict-list is-good">
            {verdict.strengths.map((text) => (
              <li key={text[1]}>
                <ThumbsUp aria-hidden="true" />
                {pick(text)}
              </li>
            ))}
          </ul>
        </>
      )}
      {verdict.weaknesses.length > 0 && (
        <>
          <h5>{localized('Pontos fracos', 'Weak spots')}</h5>
          <ul className="tb-verdict-list is-bad">
            {verdict.weaknesses.map((text) => (
              <li key={text[1]}>
                <AlertTriangle aria-hidden="true" />
                {pick(text)}
              </li>
            ))}
          </ul>
        </>
      )}
      {verdict.tips.length > 0 && (
        <>
          <h5>{localized('Dicas', 'Tips')}</h5>
          <ul className="tb-verdict-list is-tip">
            {verdict.tips.map((text) => (
              <li key={text[1]}>
                <Lightbulb aria-hidden="true" />
                {pick(text)}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="tb-note">
        {localized(
          'A nota olha atributos base, tipos, golpes, habilidades, naturezas e itens: sem nível nem treino, como no modo casual.',
          'The score reads base stats, types, moves, abilities, natures and items: no levels or training, as in casual mode.',
        )}
      </p>
    </div>
  );
}

export function TeamAnalysis({
  dex,
  team,
  usage,
}: {
  dex: TbDex;
  team: Team;
  usage: TbUsage | null | undefined;
}) {
  if (!team.members.length) return null;
  const names = team.members.map((m) => battleForm(dex, m)?.name ?? m.species);
  const warnings = validate(dex, team);
  const roles = teamRoles(dex, team);
  const chart = defensiveChart(dex, team);
  const coverage = offensiveCoverage(dex, team);
  const uncovered = coverage.filter((row) => !row.by.length);
  const hasAttacks = coverage.some((row) => row.by.length);
  const speeds = speedTiers(dex, team);
  const threats = commonThreats(dex, team, usage);
  const competitive = team.mode === 'competitive';
  const doubles = competitive && team.format === 'vgc';
  const verdict = competitive ? null : teamVerdict(dex, team);

  return (
    <section className="tb-analysis" aria-labelledby="tb-analysis-title">
      <h3 id="tb-analysis-title" className="sr-only">
        {localized('Análise do time', 'Team analysis')}
      </h3>

      {!competitive && verdict && <TeamVerdict verdict={verdict} />}

      {warnings.length > 0 && (
        <div className="tb-panel">
          <h4>{localized('Ajustes', 'To fix')}</h4>
          <ul className="tb-warnings">
            {warnings.map((w) => (
              <li key={w.text[1]} className={w.level === 'error' ? 'tb-bad' : ''}>
                <AlertTriangle aria-hidden="true" />
                {pick(w.text)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {roles.length > 0 && (
        <div className="tb-panel">
          <h4>
            {doubles
              ? localized('Funções em duplas', 'Doubles roles')
              : localized('Funções em simples', 'Singles roles')}
          </h4>
          <ul className="tb-roles">
            {roles.map((role) => (
              <li key={role.id} className={role.members.length ? 'is-on' : 'is-off'}>
                {role.members.length ? (
                  <CheckCircle2 aria-hidden="true" />
                ) : (
                  <CircleSlash aria-hidden="true" />
                )}
                <span>
                  <strong>{pick(role.label)}</strong>
                  <small>
                    {role.members.length
                      ? role.members.map((i) => names[i]).join(', ')
                      : localized('ninguém', 'nobody')}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="tb-panel">
        <h4>{localized('Defesa por tipo', 'Defense by type')}</h4>
        <p className="tb-note">
          {localized(
            'Quanto cada membro recebe de cada tipo de ataque. Linhas marcadas: duas ou mais fraquezas sem resistência suficiente.',
            'Damage each member takes from each attacking type. Marked rows: two or more weaknesses without enough resistances.',
          )}
        </p>
        <div className="tb-table-wrap">
          <table className="tb-defense">
            <thead>
              <tr>
                <th scope="col">{localized('Tipo', 'Type')}</th>
                {team.members.map((m, i) => (
                  <th key={i} scope="col" title={names[i]}>
                    <img src={spriteFor(battleForm(dex, m)?.dexId ?? 0)} alt={names[i]} />
                  </th>
                ))}
                <th scope="col">{localized('Fracos', 'Weak')}</th>
                <th scope="col">{localized('Resistem', 'Resist')}</th>
              </tr>
            </thead>
            <tbody>
              {chart.map((row) => (
                <tr key={row.type} className={row.problem ? 'is-problem' : undefined}>
                  <th scope="row">
                    <TypeBadge type={row.type.toLowerCase()} />
                  </th>
                  {row.values.map((value, i) => (
                    <td
                      key={i}
                      className={
                        value > 1
                          ? 'is-weak'
                          : value === 0
                            ? 'is-immune'
                            : value < 1
                              ? 'is-resist'
                              : ''
                      }
                    >
                      {MULTIPLIER[String(value)] ?? value}
                    </td>
                  ))}
                  <td>{row.weak || ''}</td>
                  <td>{row.resist || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="tb-panel">
        <h4>{localized('Cobertura ofensiva', 'Offensive coverage')}</h4>
        {!hasAttacks ? (
          <p className="tb-note">
            {localized('Escolha golpes para ver a cobertura.', 'Pick moves to see the coverage.')}
          </p>
        ) : uncovered.length ? (
          <>
            <p className="tb-note">
              {localized(
                'Nenhum golpe de ataque do time é super efetivo contra:',
                'No attacking move on the team is super effective against:',
              )}
            </p>
            <div className="tb-types">
              {uncovered.map((row) => (
                <TypeBadge key={row.type} type={row.type.toLowerCase()} />
              ))}
            </div>
          </>
        ) : (
          <p className="tb-note">
            {localized(
              'O time acerta todos os tipos com algum golpe super efetivo.',
              'The team hits every type super effectively.',
            )}
          </p>
        )}
      </div>

      <div className="tb-panel">
        <h4>
          {competitive
            ? localized('Velocidade (nível 50)', 'Speed (level 50)')
            : localized('Velocidade base', 'Base Speed')}
        </h4>
        <ol className="tb-speed">
          {speeds.map((entry) => (
            <li key={entry.index}>
              <span>{entry.name}</span>
              <strong>{entry.speed}</strong>
              {doubles && <small>Tailwind {entry.speed * 2}</small>}
            </li>
          ))}
        </ol>
        {doubles && (
          <p className="tb-note">
            {localized(
              'Em Trick Room a ordem se inverte: os mais lentos agem primeiro.',
              'Under Trick Room the order flips: the slowest move first.',
            )}
          </p>
        )}
      </div>

      {threats.length > 0 && (
        <div className="tb-panel">
          <h4>{localized('Ameaças comuns', 'Common threats')}</h4>
          <p className="tb-note">
            {localized(
              'Pokémon populares cujos golpes mais usados acertam vários membros com super efetividade.',
              'Popular Pokémon whose usual attacks hit several members super effectively.',
            )}
          </p>
          <ul className="tb-threats">
            {threats.map(({ pokemon, hits }) => (
              <li key={pokemon.id}>
                <img src={spriteFor(pokemon.dexId)} alt="" loading="lazy" />
                <span>
                  <strong>{pokemon.name}</strong>
                  <small>
                    {localized('Acerta', 'Hits')} {hits.map((i) => names[i]).join(', ')}
                  </small>
                </span>
                <span className="tb-types">
                  {pokemon.types.map((t) => (
                    <TypeBadge key={t} type={t.toLowerCase()} />
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
