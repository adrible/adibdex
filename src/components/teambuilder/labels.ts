import { TYPE_TRANSLATIONS } from '@/lib/pokeapi';
import { localized, siteLocale } from '@/lib/language';
import { NATURES, STAT_KEYS, type StatKey } from '@/features/teambuilder/team';

export const STAT_LABELS: Record<StatKey, string> = {
  hp: localized('PS', 'HP'),
  atk: localized('Atq', 'Atk'),
  def: localized('Def', 'Def'),
  spa: localized('AtE', 'SpA'),
  spd: localized('DfE', 'SpD'),
  spe: localized('Vel', 'Spe'),
};

export const typeLabel = (type: string) =>
  type === 'Stellar'
    ? localized('Estelar', 'Stellar')
    : (TYPE_TRANSLATIONS[type.toLowerCase()] ?? type);

const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);

/** "alola" → "Alola". */
export const regionLabel = (region: string) => capitalize(region);

/** "Forma de Alola" / "Alolan form". */
export function regionalFormLabel(region: string) {
  const english: Record<string, string> = {
    alola: 'Alolan',
    galar: 'Galarian',
    hisui: 'Hisuian',
    paldea: 'Paldean',
  };
  return localized(
    `Forma de ${regionLabel(region)}`,
    `${english[region] ?? regionLabel(region)} form`,
  );
}

/** "Só em Sword" / "Sword only". */
export const onlyInLabel = (version: string) => localized(`Só em ${version}`, `${version} only`);

export const pick = (text: [string, string]) => localized(text[0], text[1]);

export function natureLabel(id: string) {
  const [plus, minus] = NATURES[id] ?? [null, null];
  const name = id[0].toUpperCase() + id.slice(1);
  return plus && minus
    ? `${name} (+${STAT_LABELS[plus]} −${STAT_LABELS[minus]})`
    : `${name} (${localized('neutra', 'neutral')})`;
}

export const NATURE_OPTIONS = Object.keys(NATURES).sort((a, b) => {
  // Neutral natures last; the rest grouped by the raised stat.
  const [pa] = NATURES[a];
  const [pb] = NATURES[b];
  const ia = pa ? STAT_KEYS.indexOf(pa) : 9;
  const ib = pb ? STAT_KEYS.indexOf(pb) : 9;
  return ia - ib || a.localeCompare(b);
});

export const percent = (share: number) =>
  `${share >= 0.1 ? Math.round(share * 100) : (share * 100).toFixed(1)}%`;

/** "2026-10" → "outubro de 2026" (or "October 2026"). */
export function monthLabel(month: string) {
  const [year, m] = month.split('-').map(Number);
  if (!year || !m) return month;
  return new Intl.DateTimeFormat(siteLocale(), {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, m - 1, 1)));
}
