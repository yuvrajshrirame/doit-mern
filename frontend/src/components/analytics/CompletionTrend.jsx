import React, { useMemo } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-3 py-2 rounded-xl text-xs font-semibold shadow-lg">
      <p className="text-foreground/60 mb-1">{label}</p>
      <p className="text-foreground">{payload[0].value}% completed</p>
    </div>
  );
};

const CompletionTrend = ({ habits, rangeDays = 30 }) => {
  const { data, avg, trend } = useMemo(() => {
    const days = Math.min(rangeDays, 365);
    const result = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];

      // only count habits that existed on this date
      const relevantHabits = habits.filter(h => {
        const created = h.createdAt ? new Date(h.createdAt) : new Date(0);
        return created <= d;
      });

      const completed = relevantHabits.filter(h => h.history?.[dateStr]).length;
      const total = relevantHabits.length;
      const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

      result.push({
        date: dateStr,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        shortLabel: i % 5 === 0 ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '',
        rate,
        total,
      });
    }

    const validDays = result.filter(d => d.total > 0);
    const average = validDays.length > 0
      ? Math.round(validDays.reduce((s, d) => s + d.rate, 0) / validDays.length)
      : 0;

    // Compare last 7 days vs prior 7 days
    const compareWindow = Math.min(7, Math.floor(days / 2));
    const last7 = result.slice(-compareWindow).filter(d => d.total > 0);
    const prev7 = result.slice(-compareWindow * 2, -compareWindow).filter(d => d.total > 0);
    const last7Avg = last7.length ? last7.reduce((s, d) => s + d.rate, 0) / last7.length : 0;
    const prev7Avg = prev7.length ? prev7.reduce((s, d) => s + d.rate, 0) / prev7.length : 0;
    const diff = last7Avg - prev7Avg;

    return {
      data: result,
      avg: average,
      trend: diff,
    };
  }, [habits]);

  const TrendIcon = trend > 2 ? TrendingUp : trend < -2 ? TrendingDown : Minus;
  const trendColor = trend > 2 ? 'text-emerald-500' : trend < -2 ? 'text-red-400' : 'text-foreground/50';

  return (
    <div className="glass-card p-6 rounded-3xl glass-glow">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h4 className="text-foreground/80 text-xs font-bold tracking-wider">30-DAY COMPLETION TREND</h4>
          <p className="text-foreground/40 text-xs mt-0.5">Daily habit completion rate</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-2xl font-extrabold text-foreground tracking-tight">{avg}%</span>
          <span className={`flex items-center gap-1 text-xs font-semibold ${trendColor}`}>
            <TrendIcon size={12} />
            {Math.abs(Math.round(trend))}% vs prev week
          </span>
        </div>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 4, left: -28, bottom: 0 }}>
            <defs>
              <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="shortLabel"
              tick={{ fontSize: 10, fill: 'currentColor', opacity: 0.4 }}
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
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'var(--foreground)', strokeOpacity: 0.15, strokeWidth: 1 }} />
            {avg > 0 && (
              <ReferenceLine
                y={avg}
                stroke="#0ea5e9"
                strokeDasharray="4 4"
                strokeOpacity={0.5}
                strokeWidth={1}
              />
            )}
            <Area
              type="monotone"
              dataKey="rate"
              stroke="#0ea5e9"
              strokeWidth={2}
              fill="url(#trendGrad)"
              dot={false}
              activeDot={{ r: 4, fill: '#0ea5e9', strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default CompletionTrend;
