import { localized } from '@/lib/language';
import { REGIONS, REGION_LABELS } from '@/features/games/data';
import type { Scope } from '@/features/games/whos-that';

/** National Pokédex or one region (Hisui has no Pokédex of its own here). */
export function ScopeSelect({ value, onChange }: { value: Scope; onChange: (s: Scope) => void }) {
  return (
    <label className="tb-setting">
      <span>{localized('Pokédex', 'Pokédex')}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as Scope)}>
        <option value="nacional">{localized('Nacional', 'National')}</option>
        {REGIONS.filter((r) => r !== 'hisui').map((r) => (
          <option key={r} value={r}>
            {REGION_LABELS[r]}
          </option>
        ))}
      </select>
    </label>
  );
}
