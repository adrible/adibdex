import type { CSSProperties } from 'react';
import {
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
};

/** A condition as a colored badge: type colors for types, an icon and accent for the rest. */
export function ConditionBadge({ condition }: { condition: Condition }) {
  const [kind, value] = condition.id.split(':');
  if (kind === 'type') {
    const TypeIcon = TYPE_ICONS[value] ?? Circle;
    return (
      <span
        className={`gm-cond gm-cond--solid${DARK_TYPES.includes(value) ? ' is-light-ink' : ''}`}
        style={{ '--cond': `var(--type-${value})` } as CSSProperties}
      >
        <TypeIcon aria-hidden="true" />
        {condition.label}
      </span>
    );
  }
  if (kind === 'color') {
    return (
      <span className="gm-cond" style={{ '--cond': DEX_COLORS[value] } as CSSProperties}>
        <span className="gm-cond-swatch" aria-hidden="true" />
        {condition.label}
      </span>
    );
  }
  const [Icon, accent] =
    kind === 'region'
      ? [MapPin, REGION_COLORS[value] ?? '210 30% 46%']
      : (BY_ID[condition.id] ?? BY_KIND[kind] ?? [Sparkles, '210 30% 46%']);
  return (
    <span className="gm-cond" style={{ '--cond': accent } as CSSProperties}>
      <Icon aria-hidden="true" />
      {condition.label}
    </span>
  );
}
