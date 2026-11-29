import { localized } from '@/lib/language';

/** Neutral stand-in used instead of borrowing an image in a different art style. */
export function ImageUnavailable({ className = '' }: { className?: string }) {
  return (
    <span
      className={`image-unavailable ${className}`}
      role="img"
      aria-label={localized('Imagem indisponível', 'Image unavailable')}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h6m6 0h6" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    </span>
  );
}
