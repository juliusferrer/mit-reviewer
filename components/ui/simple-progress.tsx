import * as React from 'react';
import { cn } from '@/lib/utils';

interface SimpleProgressProps {
  value?: number;
  className?: string;
}

export function SimpleProgress({ value = 0, className }: SimpleProgressProps) {
  return (
    <div className={cn('relative h-2 w-full overflow-hidden rounded-full bg-secondary', className)}>
      <div
        className="h-full bg-primary transition-all duration-300 rounded-full"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
