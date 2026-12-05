// QuoteFlow Stitch Brand Mark SVG
export function QuoteFlowLogo({
  size = 36,
  variant = 'light-box',
}: {
  size?: number;
  variant?: 'light-box' | 'purple-box' | 'plain';
}) {
  if (variant === 'plain') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="3" width="12" height="16" rx="2.5" fill="#7538E8" />
        <rect x="8" y="6" width="12" height="15" rx="2.5" fill="#EC008C" fillOpacity="0.9" />
        <path d="M11 11H17M11 14.5H15" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (variant === 'purple-box') {
    return (
      <span
        style={{ width: size, height: size }}
        className="rounded bg-light-primary-container flex items-center justify-center shadow-sm shrink-0"
      >
        <svg width={Math.round(size * 0.6)} height={Math.round(size * 0.6)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="4" y="3" width="12" height="16" rx="2.5" fill="#FFFFFF" />
          <rect x="8" y="6" width="12" height="15" rx="2.5" fill="#EC008C" fillOpacity="0.95" />
        </svg>
      </span>
    );
  }

  return (
    <span
      style={{ width: size, height: size }}
      className="rounded bg-light-surface-container-lowest flex items-center justify-center shadow-sm shrink-0"
    >
      <svg width={Math.round(size * 0.6)} height={Math.round(size * 0.6)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="3" width="12" height="16" rx="2.5" fill="#7538E8" />
        <rect x="8" y="6" width="12" height="15" rx="2.5" fill="#EC008C" fillOpacity="0.9" />
        <path d="M11 11H17M11 14.5H15" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </span>
  );
}
