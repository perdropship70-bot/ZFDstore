import { HardHat } from 'lucide-react';

export function BrandLogo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5 select-none">
      <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-card">
        <HardHat className="h-5 w-5" />
        <span className="absolute inset-x-1.5 bottom-1 h-0.5 rounded-full bg-charcoal/80" />
      </span>
      {!compact && (
        <span
          className={`font-display text-xl font-extrabold tracking-tight ${
            light ? 'text-white' : 'text-charcoal'
          }`}
        >
          Qurilish{' '}<span className="text-primary-500">Bozor</span>
        </span>
      )}
    </span>
  );
}
