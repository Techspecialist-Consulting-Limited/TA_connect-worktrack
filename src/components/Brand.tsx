/** The product mark. */
export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#625bcc" />
      <path d="M8.5 16.5 13.5 21.5 23.5 10.5" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A text wordmark. TA Connect's own logo has not been supplied, so none is invented. */
export function Brand() {
  return (
    <span className="brand">
      <BrandMark />
      <strong>WorkTrack</strong>
      <span className="brand-org">TA Connect</span>
    </span>
  );
}
