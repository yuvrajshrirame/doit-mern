import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Check, Flame } from 'lucide-react';
import { cn } from '../lib/utils';
import { CATEGORY_COLORS } from '../constants';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

const toLocalDateStr = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const CalendarView = ({ habits, onToggleHabit }) => {
  const today = new Date();
  const [current, setCurrent] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selectedDate, setSelectedDate] = useState(toLocalDateStr(today));

  const { cells, totalDays } = useMemo(() => {
    const { year, month } = current;
    const firstDay = new Date(year, month, 1).getDay();
    const days = new Date(year, month + 1, 0).getDate();
    const cells = [];
    // Leading blanks
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= days; d++) {
      const date = new Date(year, month, d);
      const dateStr = toLocalDateStr(date);
      const isFuture = date > today;
      const relevantHabits = habits.filter(h => {
        const created = h.createdAt ? new Date(h.createdAt) : new Date(0);
        return created <= date;
      });
      const completedCount = relevantHabits.filter(h => h.history?.[dateStr]).length;
      const total = relevantHabits.length;
      const rate = total > 0 ? completedCount / total : 0;
      cells.push({ day: d, dateStr, isFuture, completedCount, total, rate, isToday: dateStr === toLocalDateStr(today) });
    }
    return { cells, totalDays: days };
  }, [current, habits]);

  const selectedHabits = useMemo(() => {
    return habits.map(h => {
      const created = h.createdAt ? new Date(h.createdAt) : new Date(0);
      const dateObj = new Date(selectedDate);
      const exists = created <= dateObj;
      const done = !!h.history?.[selectedDate];
      return { ...h, exists, done };
    }).filter(h => h.exists);
  }, [habits, selectedDate]);

  const prevMonth = () => setCurrent(c => {
    const m = c.month === 0 ? 11 : c.month - 1;
    const y = c.month === 0 ? c.year - 1 : c.year;
    return { year: y, month: m };
  });

  const nextMonth = () => setCurrent(c => {
    const m = c.month === 11 ? 0 : c.month + 1;
    const y = c.month === 11 ? c.year + 1 : c.year;
    return { year: y, month: m };
  });

  const isFutureMonth = current.year > today.getFullYear() ||
    (current.year === today.getFullYear() && current.month >= today.getMonth());

  const getDotColor = (rate) => {
    if (rate === 0) return null;
    if (rate < 0.4) return '#f59e0b';
    if (rate < 0.8) return '#0ea5e9';
    return '#10b981';
  };

  const selectedDateObj = new Date(selectedDate + 'T00:00:00');
  const isSelectedFuture = selectedDateObj > today;
  const isSelectedToday = selectedDate === toLocalDateStr(today);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* ── Calendar grid ── */}
      <div className="lg:col-span-3 glass-card p-6 rounded-3xl glass-glow">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-base font-bold text-foreground">
            {MONTHS[current.month]} {current.year}
          </h3>
          <div className="flex items-center gap-1">
            <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-foreground/10 text-foreground/60 hover:text-foreground transition-colors">
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setCurrent({ year: today.getFullYear(), month: today.getMonth() })}
              className="px-2.5 py-1 text-xs font-semibold rounded-lg hover:bg-foreground/10 text-foreground/60 hover:text-foreground transition-colors"
            >
              Today
            </button>
            <button onClick={nextMonth} disabled={isFutureMonth} className={cn("p-1.5 rounded-lg transition-colors", isFutureMonth ? "opacity-30 cursor-not-allowed" : "hover:bg-foreground/10 text-foreground/60 hover:text-foreground")}>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Day names */}
        <div className="grid grid-cols-7 mb-2">
          {DAYS.map(d => (
            <div key={d} className="text-center text-[10px] font-bold uppercase tracking-widest text-foreground/35 py-1">{d}</div>
          ))}
        </div>

        {/* Cells */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell, i) => {
            if (!cell) return <div key={`blank-${i}`} />;
            const isSelected = cell.dateStr === selectedDate;
            const dotColor = getDotColor(cell.rate);
            return (
              <button
                key={cell.dateStr}
                onClick={() => setSelectedDate(cell.dateStr)}
                disabled={cell.isFuture}
                className={cn(
                  'relative flex flex-col items-center justify-center rounded-xl py-2 px-1 transition-all text-sm font-semibold',
                  cell.isFuture ? 'opacity-25 cursor-not-allowed' : 'hover:bg-foreground/8 cursor-pointer',
                  isSelected ? 'bg-sky-500/15 ring-1 ring-sky-500/40' : '',
                  cell.isToday && !isSelected ? 'ring-1 ring-foreground/30' : '',
                )}
              >
                <span className={cn(
                  'text-sm leading-none',
                  cell.isToday ? 'text-sky-500 font-bold' : 'text-foreground',
                  isSelected ? 'text-sky-500' : '',
                )}>
                  {cell.day}
                </span>
                {/* Completion dot */}
                {dotColor && !cell.isFuture && (
                  <span
                    className="mt-1 w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: dotColor }}
                  />
                )}
                {/* Full completion star */}
                {cell.rate === 1 && cell.total > 0 && !cell.isFuture && (
                  <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-emerald-500/80" />
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-border flex-wrap">
          <span className="flex items-center gap-1.5 text-[10px] text-foreground/40"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> All done</span>
          <span className="flex items-center gap-1.5 text-[10px] text-foreground/40"><span className="w-2 h-2 rounded-full bg-sky-500 inline-block" /> Partial</span>
          <span className="flex items-center gap-1.5 text-[10px] text-foreground/40"><span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> Started</span>
        </div>
      </div>

      {/* ── Day detail panel ── */}
      <div className="lg:col-span-2 glass-card p-6 rounded-3xl glass-glow">
        <div className="mb-5">
          <h4 className="font-bold text-foreground">
            {selectedDateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </h4>
          <p className="text-xs text-foreground/40 mt-0.5">
            {isSelectedFuture ? 'Future date' : isSelectedToday ? 'Today' : `${selectedHabits.filter(h => h.done).length} of ${selectedHabits.length} completed`}
          </p>
        </div>

        {selectedHabits.length === 0 ? (
          <p className="text-foreground/30 text-sm italic text-center py-10">No habits tracked on this day</p>
        ) : (
          <div className="space-y-2.5">
            <AnimatePresence>
              {selectedHabits.map(h => {
                const catColor = CATEGORY_COLORS[h.category] || CATEGORY_COLORS.Other;
                const canToggle = !isSelectedFuture && isSelectedToday;
                return (
                  <motion.div
                    key={h.id}
                    layout
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className={cn(
                      'flex items-center gap-3 p-3 rounded-xl transition-all',
                      h.done ? 'bg-emerald-500/8 border border-emerald-500/20' : 'bg-foreground/4 border border-border',
                      canToggle ? 'cursor-pointer hover:bg-foreground/8' : 'cursor-default'
                    )}
                    onClick={() => canToggle && onToggleHabit(h)}
                  >
                    <div
                      className={cn('w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all', h.done ? '' : 'opacity-30')}
                      style={{ background: `${catColor}22`, color: catColor }}
                    >
                      <Check size={14} strokeWidth={h.done ? 3 : 1.5} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn('text-sm font-semibold truncate', h.done ? 'text-foreground line-through opacity-50' : 'text-foreground')}>{h.title}</p>
                      <p className="text-[10px] text-foreground/40 mt-0.5">{h.category}</p>
                    </div>
                    {h.streak > 0 && (
                      <span className="flex items-center gap-0.5 text-[10px] text-orange-400 font-mono font-bold shrink-0">
                        <Flame size={9} fill="currentColor" /> {h.streak}
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {!isSelectedToday && (
              <p className="text-[10px] text-foreground/25 text-center pt-2 italic">Toggle only available on today's view</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CalendarView;
