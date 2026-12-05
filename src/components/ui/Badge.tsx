import type { PaymentStatus, ProductType, QuotationStatus } from '../../types';

type BadgeVariant = QuotationStatus | PaymentStatus | ProductType | 'default' | string;

const styleMap: Record<string, { pill: string; dot: string }> = {
  Accepted:     { pill: 'bg-success-container text-on-success-container', dot: 'bg-success' },
  Paid:         { pill: 'bg-success-container text-on-success-container', dot: 'bg-success' },
  Sent:         { pill: 'bg-info-container text-on-info-container',       dot: 'bg-info' },
  Unpaid:       { pill: 'bg-warning-container text-on-warning-container', dot: 'bg-warning' },
  Draft:        { pill: 'bg-light-surface-container-high text-light-on-surface-variant', dot: 'bg-light-outline' },
  Rejected:     { pill: 'bg-light-error-container text-light-on-error-container', dot: 'bg-light-error' },
  Expired:      { pill: 'bg-warning-container text-on-warning-container', dot: 'bg-warning' },
  Overdue:      { pill: 'bg-light-error-container text-light-on-error-container', dot: 'bg-light-error' },
  Service:      { pill: 'bg-light-primary-tint text-light-primary',       dot: 'bg-light-primary' },
  Subscription: { pill: 'bg-info-container text-on-info-container',       dot: 'bg-info' },
  Product:      { pill: 'bg-accent-container text-on-accent-container',   dot: 'bg-accent' },
  default:      { pill: 'bg-light-surface-container-high text-light-on-surface-variant', dot: 'bg-light-outline' },
};

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  showDot?: boolean;
  className?: string;
}

export function Badge({ label, variant, showDot = true, className = '' }: BadgeProps) {
  const s = styleMap[variant ?? label] ?? styleMap.default;
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-body text-label-md whitespace-nowrap ${s.pill} ${className}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${s.dot}`} aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}
