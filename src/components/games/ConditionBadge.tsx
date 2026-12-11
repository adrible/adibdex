import type { CSSProperties } from 'react';
import {
  ArrowUpCircle,
  Network,
  Bone,
  Bug,
  Circle,
  Cog,
  Droplet,
  Dumbbell,
  Eye,
  Feather,
  Flame,
  FlaskConical,
  Ghost,
  Hexagon,
  Leaf,
  Moon,
  Mountain,
  Snowflake,
  Star,
  Tornado,
  Zap,
  Crown,
  Egg,
  Gauge,
  Gem,
  GitBranch,
  Globe,
  Hourglass,
  Layers,
  MapPin,
  Maximize2,
  Orbit,
  Ruler,
  Shield,
  Sparkles,
  Sprout,
  Wand2,
  Weight,
  type LucideIcon,
} from 'lucide-react';
import { localized } from '@/lib/language';
import { REGION_COLORS } from '@/features/games/colors';
import type { Condition } from '@/features/games/sudomon';

const DEX_COLORS: Record<string, string> = {
  black: '0 0% 18%',
  blue: '215 78% 52%',
  brown: '28 45% 38%',
  gray: '0 0% 55%',
  green: '130 48% 40%',
  pink: '330 72% 66%',
  purple: '275 52% 52%',
  red: '0 74% 50%',
  white: '0 0% 94%',
  yellow: '48 95% 52%',
};
const DARK_TYPES = ['dark', 'ghost', 'dragon', 'fighting', 'poison', 'bug', 'rock'];
/** A small symbol per type, so a type reads at a glance even before its name. */
const TYPE_ICONS: Record<string, LucideIcon> = {
  normal: Circle,
  fire: Flame,
  water: Droplet,
  grass: Leaf,
  electric: Zap,
  ice: Snowflake,
  fighting: Dumbbell,
  poison: FlaskConical,
  ground: Mountain,
  flying: Feather,
  psychic: Eye,
  bug: Bug,
  rock: Hexagon,
  ghost: Ghost,
  dragon: Tornado,
  dark: Moon,
  steel: Cog,
  fairy: Sparkles,
};

const BY_ID: Record<string, [LucideIcon, string]> = {
  'flag:legendary': [Crown, '42 90% 44%'],
  'flag:mythical': [Star, '292 58% 52%'],
  'flag:starter': [Sprout, '125 45% 38%'],
  'flag:regional-form': [Globe, '185 60% 36%'],
  'flag:pseudo': [Shield, '220 55% 50%'],
  'flag:fossil': [Bone, '30 35% 42%'],
  'flag:ultra-beast': [Orbit, '255 60% 58%'],
  'flag:paradox': [Hourglass, '175 55% 36%'],
  'flag:baby': [Egg, '340 65% 60%'],
  'evo:branched': [Network, '160 40% 36%'],
  mega: [Gem, '318 68% 50%'],
  gmax: [Maximize2, '0 78% 48%'],
  mono: [Layers, '210 30% 46%'],
  dual: [Layers, '210 30% 46%'],
};
const BY_KIND: Record<string, [LucideIcon, string]> = {
  stage: [GitBranch, '150 48% 34%'],
  bst: [Gauge, '14 78% 48%'],
  weight: [Weight, '30 30% 40%'],
  height: [Ruler, '200 40% 40%'],
  ability: [Wand2, '250 48% 54%'],
  evolution: [ArrowUpCircle, '160 50% 32%'],
};

/** What the condition asks about, shown above its value in the grid headers. */
const KIND_CAPTIONS: Record<string, string> = {
  type: localized('Tipo', 'Type'),
  region: localized('Região', 'Region'),
  stage: localized('Estágio', 'Stage'),
  evolution: localized('Evolução', 'Evolution'),
  legendary: localized('Categoria', 'Category'),
  starter: localized('Categoria', 'Category'),
  form: localized('Forma', 'Form'),
  mega: localized('Forma', 'Form'),
  typing: localized('Tipos', 'Types'),
  bst: localized('Atributos', 'Base stats'),
  weight: localized('Peso', 'Weight'),
  height: localized('Altura', 'Height'),
  color: localized('Cor', 'Color'),
  ability: localized('Habilidade', 'Ability'),
};
const VALUE_TEXT: Record<string, string> = {
  mega: localized('Mega Evolução', 'Mega Evolution'),
  'flag:regional-form': localized('Regional', 'Regional'),
  'evo:stone': localized('Por pedra', 'By stone'),
  'evo:trade': localized('Por troca', 'By trade'),
  'evo:friendship': localized('Por amizade', 'By friendship'),
  'evo:item': localized('Com item', 'By item'),
  'evo:branched': localized('Ramificada', 'Branched'),
  'bst:600': localized('600 ou mais', '600 or more'),
  'bst:low': localized('Até 300', 'Up to 300'),
  'weight:heavy': localized('100 kg ou mais', '100 kg or more'),
  'height:tall': localized('2 m ou mais', '2 m or more'),
};
/** Both conditions of a square in full sentences, under the chosen square's badges. */
export function ConditionRules({ conditions }: { conditions: Condition[] }) {
  return (
    <div className="gm-rules">
      {conditions.map((c) => (
        <p key={c.id}>{c.description}</p>
      ))}
    </div>
  );
}

const Caption = ({ condition }: { condition: Condition }) => (
  <span className="gm-cond-kind">{KIND_CAPTIONS[condition.kind] ?? ''}</span>
);
const valueText = (c: Condition) =>
  VALUE_TEXT[c.id] ?? (c.kind === 'color' ? (c.short ?? c.label) : c.label);

/** A condition as a colored badge: type colors for types, an icon and accent for the rest. */
export function ConditionBadge({ condition }: { condition: Condition }) {
  const [kind, value] = condition.id.split(':');
  if (kind === 'type') {
    const TypeIcon = TYPE_ICONS[value] ?? Circle;
    return (
      <span
        title={condition.description}
        className={`gm-cond gm-cond--solid${DARK_TYPES.includes(value) ? ' is-light-ink' : ''}`}
        style={{ '--cond': `var(--type-${value})` } as CSSProperties}
      >
        <Caption condition={condition} />
        <TypeIcon aria-hidden="true" />
        <span className="gm-cond-value">{valueText(condition)}</span>
      </span>
    );
  }
  if (kind === 'color') {
    return (
      <span
        className="gm-cond"
        title={condition.description}
        style={{ '--cond': DEX_COLORS[value] } as CSSProperties}
      >
        <Caption condition={condition} />
        <span className="gm-cond-swatch" aria-hidden="true" />
        <span className="gm-cond-value">{valueText(condition)}</span>
      </span>
    );
  }
  const [Icon, accent] =
    kind === 'region'
      ? [MapPin, REGION_COLORS[value] ?? '210 30% 46%']
      : (BY_ID[condition.id] ?? BY_KIND[condition.kind] ?? [Sparkles, '210 30% 46%']);
  return (
    <span
      className="gm-cond"
      title={condition.description}
      style={{ '--cond': accent } as CSSProperties}
    >
      <Caption condition={condition} />
      <Icon aria-hidden="true" />
      <span className="gm-cond-value">{valueText(condition)}</span>
    </span>
  );
}

/**
 * "O que cada condição pede": every row and column of the grid with its whole rule, always in
 * view, since hovering a block does not work on phones.
 */
export function ConditionLegend({ conditions }: { conditions: Condition[] }) {
  return (
    <section className="gm-cond-legend" aria-labelledby="gm-cond-legend">
      <h3 id="gm-cond-legend">
        {localized('O que cada condição pede', 'What each condition asks')}
      </h3>
      <dl>
        {conditions.map((c) => (
          <div key={c.id}>
            <dt>
              {KIND_CAPTIONS[c.kind] && <small>{KIND_CAPTIONS[c.kind]}</small>}
              {c.label}
            </dt>
            <dd>{c.description}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
