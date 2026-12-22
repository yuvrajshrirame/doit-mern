import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';

/** Formats a Date as YYYY-MM-DD in local time (avoids UTC-shift issues). */
const toLocalDateStr = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const MONTH_ABBRS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const Heatmap = ({ habits }) => {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const startYear = useMemo(() => {
    if (!habits || habits.length === 0) return new Date().getFullYear();
    const years = habits
      .map(h => h.createdAt ? new Date(h.createdAt).getFullYear() : new Date().getFullYear())
      .filter(y => !isNaN(y));
    return years.length > 0 ? Math.min(...years) : new Date().getFullYear();
  }, [habits]);

  /** Returns { weeks, monthLabels } */
  const { weeks, monthLabels } = useMemo(() => {
    const startDate = new Date(selectedYear, 0, 1);
    const endDate   = new Date(selectedYear, 11, 31);
    const result    = [];

    // Build a lookup for quick history access
    const historyByDate = {};
    habits.forEach(h => {
      Object.keys(h.history || {}).forEach(ds => {
        historyByDate[ds] = (historyByDate[ds] || 0) + 1;
      });
    });

    let currentWeek = new Array(7).fill(null);
    // Pad start of first week
    for (let i = 0; i < startDate.getDay(); i++) currentWeek[i] = null;

    const monthStarts = {}; // weekIndex → month label

    let currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      const dow     = currentDate.getDay();
      const dateStr = toLocalDateStr(currentDate);
      const month   = currentDate.getMonth();

      // Record the first week index where each month appears
      if (currentDate.getDate() === 1 || currentDate.getTime() === startDate.getTime()) {
        monthStarts[result.length] = MONTH_ABBRS[month];
      }

      const completedCount = historyByDate[dateStr] || 0;
      let intensity = 0;
      if (habits.length > 0 && completedCount > 0) {
        const ratio = completedCount / habits.length;
        if (ratio > 0)    intensity = 1;
        if (ratio > 0.25) intensity = 2;
        if (ratio > 0.5)  intensity = 3;
        if (ratio > 0.75) intensity = 4;
      }

      currentWeek[dow] = { date: dateStr, intensity, count: completedCount };

      if (dow === 6) {
        result.push(currentWeek);
        currentWeek = new Array(7).fill(null);
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }
    if (currentWeek.some(d => d !== null)) result.push(currentWeek);

    // Build month label array aligned to week indices
    const labels = result.map((_, wi) => monthStarts[wi] || '');

    return { weeks: result, monthLabels: labels };
  }, [habits, selectedYear]);

  const getColor = (intensity) => {
    switch (intensity) {
      case 0: return 'bg-white/5 dark:bg-white/5 border-white/5';
      case 1: return 'bg-cyan-500/20 border-cyan-500/30';
      case 2: return 'bg-cyan-500/40 border-cyan-500/50';
      case 3: return 'bg-cyan-500/70 border-cyan-500/80';
      case 4: return 'bg-cyan-400 border-cyan-300';
      default: return 'bg-transparent border-transparent';
    }
  };

  const totalCompletionsThisYear = useMemo(() => {
    return habits.reduce((sum, h) => {
      return sum + Object.keys(h.history || {}).filter(ds => ds.startsWith(String(selectedYear))).length;
    }, 0);
  }, [habits, selectedYear]);

  return (
    <div className="glass-card p-6 rounded-3xl glass-glow overflow-hidden relative">
      <div className="absolute inset-0 bg-gradient-to-br from-foreground/5 to-transparent z-0 pointer-events-none" />

      <div className="flex items-center justify-between mb-5 relative z-10">
        <div>
          <h3 className="text-foreground/80 text-sm font-bold tracking-wider flex items-center gap-2">
            <Calendar size={16} className="text-foreground" /> YEARLY CONSISTENCY
          </h3>
          <p className="text-foreground/40 text-xs mt-0.5">
            {totalCompletionsThisYear} check-in{totalCompletionsThisYear !== 1 ? 's' : ''} in {selectedYear}
          </p>
        </div>
        <div className="flex items-center gap-4 bg-background/50 p-1.5 rounded-xl border border-border shadow-inner">
          <button
            onClick={() => setSelectedYear(y => y - 1)}
            disabled={selectedYear <= startYear}
            className={cn(
              'p-1 transition-colors rounded-lg',
              selectedYear <= startYear
                ? 'opacity-30 cursor-not-allowed'
                : 'hover:bg-foreground/10 hover:text-foreground text-foreground/60'
            )}
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-sm font-bold text-foreground min-w-[3rem] text-center">{selectedYear}</span>
          <button
            onClick={() => setSelectedYear(y => y + 1)}
            disabled={selectedYear >= new Date().getFullYear()}
            className={cn(
              'p-1 transition-colors rounded-lg',
              selectedYear >= new Date().getFullYear()
                ? 'opacity-30 cursor-not-allowed'
                : 'hover:bg-foreground/10 hover:text-foreground text-foreground/60'
            )}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto pb-4 custom-scrollbar relative z-10">
        <div className="flex gap-1.5 min-w-max mx-auto">
          {/* Day-of-week labels */}
          <div className="flex flex-col mr-2 shrink-0">
            {/* Spacer for month row */}
            <div className="h-4 mb-1" />
            {['', 'M', '', 'W', '', 'F', ''].map((d, i) => (
              <div key={i} className="h-3 text-[10px] text-foreground/50 font-medium leading-3 text-right w-4 mb-1.5">
                {d}
              </div>
            ))}
          </div>

          {/* Week columns */}
          {weeks.map((week, wIndex) => (
            <div key={wIndex} className="flex flex-col">
              {/* Month label */}
              <div className="h-4 mb-1 text-[10px] text-foreground/40 font-semibold leading-4 w-3 text-center whitespace-nowrap" style={{ overflow: 'visible' }}>
                {monthLabels[wIndex]}
              </div>

              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: wIndex * 0.008 }}
                className="flex flex-col gap-1.5"
              >
                {week.map((day, dIndex) => (
                  <div
                    key={day ? day.date : `empty-${wIndex}-${dIndex}`}
                    title={day ? `${day.date}: ${day.count} habit${day.count !== 1 ? 's' : ''}` : ''}
                    className={cn(
                      'w-3 h-3 rounded-[3px] border transition-all duration-300',
                      day ? getColor(day.intensity) : 'border-transparent',
                      day ? 'hover:scale-150 hover:z-20' : ''
                    )}
                  />
                ))}
              </motion.div>
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border relative z-10">
        <span className="text-[10px] text-foreground/40 mr-1">Less</span>
        {[0, 1, 2, 3, 4].map(i => (
          <div key={i} className={cn('w-3 h-3 rounded-[3px] border', getColor(i))} />
        ))}
        <span className="text-[10px] text-foreground/40 ml-1">More</span>
      </div>
    </div>
  );
};

export default Heatmap;
