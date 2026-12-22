import React from 'react';
import { CalendarDays } from 'lucide-react';
import { cn } from '../../lib/utils';

export const RANGE_OPTIONS = [
  { label: '7d',   days: 7   },
  { label: '30d',  days: 30  },
  { label: '90d',  days: 90  },
  { label: '6mo',  days: 180 },
  { label: 'All',  days: 999 },
];

/**
 * DateRangeFilter — a compact pill selector for analytics sections.
 * Props: value (days number), onChange (days => void)
 */
const DateRangeFilter = ({ value, onChange }) => (
  <div className="flex items-center gap-1.5">
    <CalendarDays size={13} className="text-foreground/40 shrink-0" />
    <div className="flex gap-1">
      {RANGE_OPTIONS.map(opt => (
        <button
          key={opt.label}
          onClick={() => onChange(opt.days)}
          className={cn(
            'px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all',
            value === opt.days
              ? 'bg-sky-500/15 text-sky-500 ring-1 ring-sky-500/30'
              : 'text-foreground/50 hover:text-foreground hover:bg-foreground/8'
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  </div>
);

export default DateRangeFilter;
