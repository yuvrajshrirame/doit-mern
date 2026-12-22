import React, { useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { CalendarDays } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-3 py-2 rounded-xl text-xs font-semibold shadow-lg">
      <p className="text-foreground/60 mb-1">{label}</p>
      <p className="text-foreground">{payload[0].value}% avg completion</p>
    </div>
  );
};

const DayOfWeekChart = ({ habits, rangeDays = 90 }) => {
  const { data, bestDay } = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const totals = Array(7).fill(0);
    const counts = Array(7).fill(0);

    // Look back rangeDays
    const today = new Date();
    for (let i = 0; i < Math.min(rangeDays, 365); i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dow = d.getDay();
      const dateStr = d.toISOString().split('T')[0];

      const relevant = habits.filter(h => {
        const created = h.createdAt ? new Date(h.createdAt) : new Date(0);
        return created <= d;
      });
      if (relevant.length === 0) continue;

      const completed = relevant.filter(h => h.history?.[dateStr]).length;
      totals[dow] += (completed / relevant.length) * 100;
      counts[dow]++;
    }

    const result = days.map((day, i) => ({
      day,
      rate: counts[i] > 0 ? Math.round(totals[i] / counts[i]) : 0,
    }));

    const best = result.reduce((prev, cur) => (cur.rate > prev.rate ? cur : prev), result[0]);

    return { data: result, bestDay: best.day };
  }, [habits]);

  return (
    <div className="glass-card p-6 rounded-3xl glass-glow">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h4 className="text-foreground/80 text-xs font-bold tracking-wider">WEEKDAY PATTERNS</h4>
          <p className="text-foreground/40 text-xs mt-0.5">90-day average by day of week</p>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-background/50 border border-border text-xs font-semibold text-foreground/70">
          <CalendarDays size={12} />
          Best: {bestDay}
        </div>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 4, left: -28, bottom: 0 }} barSize={28}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="day"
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
                  key={entry.day}
                  fill={entry.day === bestDay ? '#0ea5e9' : 'rgba(14,165,233,0.25)'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default DayOfWeekChart;
