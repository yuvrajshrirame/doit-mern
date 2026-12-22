import React, { useMemo } from 'react';
import { Target, Flame, Activity, Zap, Trophy, CalendarCheck } from 'lucide-react';
import { getTodayStr } from '../../utils/helpers';

const StatCard = ({ icon: Icon, value, label, sublabel, color }) => (
  <div className="glass-card p-5 rounded-3xl flex flex-col items-center justify-center text-center glass-glow gap-1">
    <div
      className="w-10 h-10 rounded-2xl flex items-center justify-center mb-2"
      style={{ background: `${color}18`, color }}
    >
      <Icon size={20} />
    </div>
    <div className="text-3xl font-extrabold text-foreground tracking-tighter leading-none">{value}</div>
    <div className="text-[10px] text-foreground/50 font-bold uppercase tracking-widest mt-1">{label}</div>
    {sublabel && <div className="text-[10px] text-foreground/35 mt-0.5">{sublabel}</div>}
  </div>
);

const StatCards = ({ habits }) => {
  const stats = useMemo(() => {
    const today = getTodayStr();
    const todayDate = new Date();

    // Today's completion
    const completedToday = habits.filter(h => h.history?.[today]).length;
    const completionRate = habits.length ? Math.round((completedToday / habits.length) * 100) : 0;

    // Best current streak
    const maxStreak = habits.reduce((m, h) => Math.max(m, h.streak || 0), 0);

    // Longest streak ever (scan all history)
    let bestEverStreak = maxStreak;
    habits.forEach(h => {
      const dates = Object.keys(h.history || {}).sort();
      let run = 0;
      let prev = null;
      dates.forEach(dateStr => {
        const d = new Date(dateStr);
        if (prev) {
          const diff = (d - prev) / (1000 * 60 * 60 * 24);
          run = diff === 1 ? run + 1 : 1;
        } else {
          run = 1;
        }
        if (run > bestEverStreak) bestEverStreak = run;
        prev = d;
      });
    });

    // Total completions ever
    const totalCompletions = habits.reduce(
      (sum, h) => sum + Object.keys(h.history || {}).length,
      0
    );

    // Current week completions (Mon–today)
    const weekStart = new Date(todayDate);
    weekStart.setDate(todayDate.getDate() - ((todayDate.getDay() + 6) % 7)); // Monday
    let weekCompletions = 0;
    let weekExpected = 0;
    for (let i = 0; ; i++) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      if (d > todayDate) break;
      const ds = d.toISOString().split('T')[0];
      const relevant = habits.filter(h => {
        const created = h.createdAt ? new Date(h.createdAt) : new Date(0);
        return created <= d;
      });
      weekExpected += relevant.length;
      weekCompletions += relevant.filter(h => h.history?.[ds]).length;
    }
    const weekRate = weekExpected > 0 ? Math.round((weekCompletions / weekExpected) * 100) : 0;

    // Perfect days this month
    const year = todayDate.getFullYear();
    const month = todayDate.getMonth();
    let perfectDays = 0;
    for (let day = 1; day <= todayDate.getDate(); day++) {
      const d = new Date(year, month, day);
      const ds = d.toISOString().split('T')[0];
      const relevant = habits.filter(h => {
        const created = h.createdAt ? new Date(h.createdAt) : new Date(0);
        return created <= d;
      });
      if (relevant.length === 0) continue;
      const done = relevant.filter(h => h.history?.[ds]).length;
      if (done === relevant.length) perfectDays++;
    }

    return {
      completionRate,
      completedToday,
      totalHabits: habits.length,
      maxStreak,
      bestEverStreak,
      totalCompletions,
      weekRate,
      perfectDays,
    };
  }, [habits]);

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      <StatCard
        icon={Target}
        value={`${stats.completionRate}%`}
        label="Today's Rate"
        sublabel={`${stats.completedToday} of ${stats.totalHabits} done`}
        color="#0ea5e9"
      />
      <StatCard
        icon={Zap}
        value={`${stats.weekRate}%`}
        label="This Week"
        sublabel="Mon – today"
        color="#8b5cf6"
      />
      <StatCard
        icon={CalendarCheck}
        value={stats.perfectDays}
        label="Perfect Days"
        sublabel="this month"
        color="#10b981"
      />
      <StatCard
        icon={Flame}
        value={stats.maxStreak}
        label="Best Streak"
        sublabel="current"
        color="#f59e0b"
      />
      <StatCard
        icon={Trophy}
        value={stats.bestEverStreak}
        label="All-Time Streak"
        sublabel="longest run ever"
        color="#f43f5e"
      />
      <StatCard
        icon={Activity}
        value={stats.totalCompletions}
        label="Total Check-ins"
        sublabel="all habits ever"
        color="#06b6d4"
      />
    </div>
  );
};

export default StatCards;
