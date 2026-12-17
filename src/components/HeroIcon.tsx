import type { LucideIcon } from 'lucide-react';

/** Big round icon badge used at the top of hero cards and empty states. */
export default function HeroIcon({
  icon: Icon,
  tone = 'primary',
  className = '',
}: {
  icon: LucideIcon;
  tone?: 'primary' | 'green' | 'muted' | 'amber';
  className?: string;
}) {
  return (
    <div className={`hero-icon ${tone} ${className}`} aria-hidden="true">
      <Icon size={36} strokeWidth={2.25} />
    </div>
  );
}
