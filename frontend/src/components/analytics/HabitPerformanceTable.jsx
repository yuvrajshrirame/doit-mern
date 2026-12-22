import React, { useMemo } from 'react';
import { Flame, CheckCircle2, CalendarDays, TrendingUp } from 'lucide-react';
import { cn } from '../../lib/utils';
import { CATEGORY_COLORS } from '../../constants';

const HabitPerformanceTable = ({ habits }) => {
  const rows = useMemo(() => {
    const today = new Date();

    return habits
      .map(h => {
        const historyEntries = Object.keys(h.history || {});
        const totalCompletions = historyEntries.length;

        // Days since created
        const created = h.createdAt ? new Date(h.createdAt) : new Date();
        const ageDays = Math.max(1, Math.floor((today - created) / (1000 * 60 * 60 * 24)) + 1);

        // Last 30 days rate
        let last30Done = 0;
        for (let i = 0; i < 30; i++) {
          const d = new Date(today);
          d.setDate(d.getDate() - i);
          const ds = d.toISOString().split('T')[0];
          if (h.history?.[ds]) last30Done++;
        }
        const last30Rate = Math.round((last30Done / 30) * 100);

        // All-time rate (capped at age)
        const allTimeRate = Math.round((totalCompletions / ageDays) * 100);

        return {
          id: h.id,
          title: h.title,
          category: h.category,
          streak: h.streak || 0,
          totalCompletions,
          last30Rate,
          allTimeRate: Math.min(allTimeRate, 100),
          ageDays,
        };
      })
      .sort((a, b) => b.last30Rate - a.last30Rate);
  }, [habits]);

  if (habits.length === 0) return null;

  return (
    <div className="glass-card p-6 rounded-3xl glass-glow overflow-hidden">
      <div className="mb-5">
        <h4 className="text-foreground/80 text-xs font-bold tracking-wider">HABIT PERFORMANCE</h4>
        <p className="text-foreground/40 text-xs mt-0.5">Completion rates and lifetime stats per habit</p>
      </div>

      <div className="overflow-x-auto custom-scrollbar -mx-1">
        <table className="w-full text-sm min-w-[560px]">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left pb-3 pl-1 text-[10px] font-bold uppercase tracking-wider text-foreground/40">Habit</th>
              <th className="text-center pb-3 text-[10px] font-bold uppercase tracking-wider text-foreground/40">
                <span className="flex items-center justify-center gap-1"><CalendarDays size={10} />Last 30d</span>
              </th>
              <th className="text-center pb-3 text-[10px] font-bold uppercase tracking-wider text-foreground/40">
                <span className="flex items-center justify-center gap-1"><TrendingUp size={10} />All-time</span>
              </th>
              <th className="text-center pb-3 text-[10px] font-bold uppercase tracking-wider text-foreground/40">
                <span className="flex items-center justify-center gap-1"><Flame size={10} />Streak</span>
              </th>
              <th className="text-center pb-3 pr-1 text-[10px] font-bold uppercase tracking-wider text-foreground/40">
                <span className="flex items-center justify-center gap-1"><CheckCircle2 size={10} />Total</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const catColor = CATEGORY_COLORS[row.category] || CATEGORY_COLORS.Other;
              return (
                <tr
                  key={row.id}
                  className={cn(
                    "border-b border-border/40 transition-colors hover:bg-foreground/[0.03]",
                    idx === rows.length - 1 ? "border-0" : ""
                  )}
                >
                  {/* Habit name + category */}
                  <td className="py-3 pl-1">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: catColor }}
                      />
                      <div>
                        <p className="font-semibold text-foreground leading-tight truncate max-w-[140px]">{row.title}</p>
                        <p className="text-[10px] text-foreground/40 mt-0.5">{row.category} · {row.ageDays}d old</p>
                      </div>
                    </div>
                  </td>

                  {/* Last 30d rate with mini bar */}
                  <td className="py-3 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="font-bold text-foreground text-sm">{row.last30Rate}%</span>
                      <div className="w-16 h-1.5 rounded-full bg-foreground/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${row.last30Rate}%`,
                            background: row.last30Rate >= 70 ? '#10b981' : row.last30Rate >= 40 ? '#f59e0b' : '#ef4444',
                          }}
                        />
                      </div>
                    </div>
                  </td>

                  {/* All-time rate */}
                  <td className="py-3 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="font-bold text-foreground text-sm">{row.allTimeRate}%</span>
                      <div className="w-16 h-1.5 rounded-full bg-foreground/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-sky-500/70 transition-all"
                          style={{ width: `${row.allTimeRate}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  {/* Streak */}
                  <td className="py-3 text-center">
                    <span className={cn(
                      "inline-flex items-center gap-1 font-mono font-bold text-sm",
                      row.streak > 0 ? "text-foreground" : "text-foreground/30"
                    )}>
                      <Flame
                        size={13}
                        fill={row.streak > 0 ? 'currentColor' : 'none'}
                        className={row.streak > 0 ? 'text-orange-400' : ''}
                      />
                      {row.streak}
                    </span>
                  </td>

                  {/* Total completions */}
                  <td className="py-3 pr-1 text-center">
                    <span className="font-mono font-bold text-foreground text-sm">{row.totalCompletions}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default HabitPerformanceTable;
