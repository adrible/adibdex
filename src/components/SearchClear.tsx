import type { RefObject } from 'react';
import { X } from 'lucide-react';
import { localized } from '@/lib/language';

/**
 * The X at the end of a search box: clears it in one tap and puts the cursor back. A key like
 * the site's other buttons; hidden while the box is empty.
 */
export function SearchClear({
  value,
  onClear,
  inputRef,
}: {
  value: string;
  onClear: () => void;
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  if (!value) return null;
  return (
    <button
      type="button"
      className="search-clear"
      aria-label={localized('Limpar busca', 'Clear search')}
      title={localized('Limpar', 'Clear')}
      onClick={() => {
        onClear();
        inputRef?.current?.focus();
      }}
    >
      <X aria-hidden="true" />
    </button>
  );
}
