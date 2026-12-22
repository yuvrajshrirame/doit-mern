import React, { useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { CalendarRange } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-3 py-2 rounded-xl text-xs font-semibold shadow-lg">
      <p className="text-foreground/60 mb-1">{label}</p>
      <p className="text-foreground">{payload[0].value}% completion</p>
      <p className="text-foreground/50">{payload[0].payload.completedDays} of {payload[0].payload.trackableDays} days</p>
    </div>
  );
};

const MonthlyOverview = ({ habits }) => {
  const data = useMemo(() => {
    const months = [];
    const today = new Date();

    for (let m = 5; m >= 0; m--) {
      const ref = new Date(today.getFullYear(), today.getMonth() - m, 1);
      const year = ref.getFullYear();
      const month = ref.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const isCurrentMonth = m === 0;
      const lastDay = isCurrentMonth ? today.getDate() : daysInMonth;

      let totalCompletions = 0;
      let trackableDays = 0;

      for (let day = 1; day <= lastDay; day++) {
        const d = new Date(year, month, day);
        const dateStr = d.toISOString().split('T')[0];

        const relevant = habits.filter(h => {
          const created = h.createdAt ? new Date(h.createdAt) : new Date(0);
          return created <= d;
        });
        if (relevant.length === 0) continue;

        const completed = relevant.filter(h => h.history?.[dateStr]).length;
        totalCompletions += completed / relevant.length;
        trackableDays++;
      }

      const rate = trackableDays > 0 ? Math.round((totalCompletions / trackableDays) * 100) : 0;

      months.push({
        label: ref.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        shortLabel: ref.toLocaleDateString('en-US', { month: 'short' }),
        rate,
        completedDays: Math.round(totalCompletions),
        trackableDays,
        isCurrent: isCurrentMonth,
      });
    }

    return months;
  }, [habits]);

  const best = data.reduce((p, c) => (c.rate > p.rate ? c : p), data[0]);

  return (
    <div className="glass-card p-6 rounded-3xl glass-glow">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h4 className="text-foreground/80 text-xs font-bold tracking-wider">MONTHLY OVERVIEW</h4>
          <p className="text-foreground/40 text-xs mt-0.5">Average daily completion per month</p>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-background/50 border border-border text-xs font-semibold text-foreground/70">
          <CalendarRange size={12} />
          Best: {best.shortLabel}
        </div>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 4, left: -28, bottom: 0 }} barSize={32}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="shortLabel"
              tick={{ fontSize: 11, fill: 'currentColor', opacity: 0.5 }}
              axisLine={false}
              tickLine={false}
              dy={8}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 10, fill: 'currentColor', opacity: 0.4 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={v => `${v}%`}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--foreground)', opacity: 0.05 }} />
            <Bar dataKey="rate" radius={[6, 6, 0, 0]}>
              {data.map((entry) => (
                <Cell
                  key={entry.label}
                  fill={entry.isCurrent ? '#0ea5e9' : entry.label === best.label ? '#38bdf8' : 'rgba(14,165,233,0.25)'}
                  opacity={entry.isCurrent ? 1 : 0.85}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border">
        <div className="flex items-center gap-1.5 text-xs text-foreground/50">
          <span className="w-2.5 h-2.5 rounded-sm bg-sky-500 inline-block" /> Current month
        </div>
        <div className="flex items-center gap-1.5 text-xs text-foreground/50">
          <span className="w-2.5 h-2.5 rounded-sm bg-sky-500/25 inline-block" /> Past months
        </div>
      </div>
    </div>
  );
};

export default MonthlyOverview;
