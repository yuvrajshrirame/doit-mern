import React, { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';
import { Flame } from 'lucide-react';
import { CATEGORY_COLORS } from '../../constants';

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="glass-card px-3 py-2 rounded-xl text-xs font-semibold shadow-lg">
      <p className="text-foreground/60 mb-1">{d.label}</p>
      <p className="text-foreground">{payload[0].value}-day streak</p>
    </div>
  );
};

/**
 * Shows each habit's streak value over the past 60 days as individual sparklines.
 * We reconstruct the streak for each day by scanning history backwards.
 */
const StreakTimeline = ({ habits }) => {
  const { series, labels } = useMemo(() => {
    const days = 60;
    const today = new Date();
    const dateLabels = [];

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      dateLabels.push({
        dateStr: d.toISOString().split('T')[0],
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        shortLabel: i % 10 === 0 ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '',
      });
    }

    // Build streak value for each habit at each date
    const habitSeries = habits.slice(0, 5).map(h => {
      const points = dateLabels.map(({ dateStr, label, shortLabel }) => {
        // Calculate what the streak was on that date
        let streak = 0;
        for (let back = 0; back < 365; back++) {
          const checkDate = new Date(dateStr);
          checkDate.setDate(checkDate.getDate() - back);
          const ds = checkDate.toISOString().split('T')[0];
          if (back === 0 && !h.history?.[ds]) break;
          if (h.history?.[ds]) streak++;
          else break;
        }
        return { dateStr, label, shortLabel, streak };
      });
      return {
        id: h.id,
        title: h.title,
        category: h.category,
        color: CATEGORY_COLORS[h.category] || CATEGORY_COLORS.Other,
        data: points,
        maxStreak: Math.max(...points.map(p => p.streak)),
      };
    });

    return { series: habitSeries, labels: dateLabels };
  }, [habits]);

  if (habits.length === 0) return null;

  return (
    <div className="glass-card p-6 rounded-3xl glass-glow">
      <div className="mb-5">
        <h4 className="text-foreground/80 text-xs font-bold tracking-wider">STREAK TIMELINE</h4>
        <p className="text-foreground/40 text-xs mt-0.5">Top 5 habits — 60-day streak history</p>
      </div>

      <div className="space-y-5">
        {series.map(habit => (
          <div key={habit.id}>
            {/* Habit label */}
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: habit.color }} />
                <span className="text-xs font-semibold text-foreground/80 truncate max-w-[200px]">{habit.title}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-foreground/50">
                <Flame size={11} className="text-orange-400" fill="currentColor" />
                <span className="font-mono font-bold">{habit.maxStreak}</span>
                <span className="text-foreground/30">peak</span>
              </div>
            </div>

            {/* Mini sparkline */}
            <div className="h-14">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={habit.data} margin={{ top: 2, right: 2, left: -40, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} strokeOpacity={0.5} />
                  <XAxis
                    dataKey="shortLabel"
                    tick={{ fontSize: 9, fill: 'currentColor', opacity: 0.35 }}
                    axisLine={false}
                    tickLine={false}
                    dy={4}
                  />
                  <YAxis
                    tick={false}
                    axisLine={false}
                    tickLine={false}
                    domain={[0, 'dataMax + 2']}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ stroke: habit.color, strokeOpacity: 0.3, strokeWidth: 1 }} />
                  <Line
                    type="monotone"
                    dataKey="streak"
                    stroke={habit.color}
                    strokeWidth={1.5}
                    dot={false}
                    activeDot={{ r: 3, fill: habit.color, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StreakTimeline;
