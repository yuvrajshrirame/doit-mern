import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Flame, Clock, Play, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { CATEGORY_COLORS } from '../constants';
import { getTodayStr, formatDurationDisplay } from '../utils/helpers';

/**
 * GridView — compact card grid for the habits dashboard.
 * Same action surface as the list view, different density.
 */
const GridView = ({ habits, onToggle, onDelete, onStartTimer }) => {
  const today = getTodayStr();

  if (habits.length === 0) return null;

  return (
    <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <AnimatePresence>
        {habits.map(habit => {
          const isCompleted = !!habit.history?.[today];
          const catColor = CATEGORY_COLORS[habit.category] || CATEGORY_COLORS.Other;

          return (
            <motion.div
              layout
              key={habit.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25 }}
              className={cn(
                'group relative p-5 rounded-2xl glass-card glass-glow border flex flex-col gap-4 transition-all',
                isCompleted ? 'border-emerald-500/25 opacity-80' : 'border-border hover:border-foreground/25'
              )}
            >
              {/* Top row: check button + actions */}
              <div className="flex items-start justify-between">
                <button
                  onClick={() => onToggle(habit)}
                  className={cn(
                    'w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 shrink-0',
                    isCompleted ? 'border-transparent scale-105' : 'border border-border hover:border-foreground/30'
                  )}
                  style={isCompleted
                    ? { background: `linear-gradient(135deg, ${catColor}, ${catColor}99)`, color: '#fff', boxShadow: `0 4px 16px ${catColor}44` }
                    : { background: `${catColor}12`, color: catColor }
                  }
                >
                  <Check size={22} strokeWidth={isCompleted ? 3 : 2} />
                </button>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {!isCompleted && (
                    <button
                      onClick={() => onStartTimer(habit)}
                      title="Start timer"
                      className="p-2 rounded-lg text-foreground/40 hover:text-sky-500 hover:bg-sky-500/10 transition-all"
                    >
                      <Play size={15} fill="currentColor" />
                    </button>
                  )}
                  <button
                    onClick={() => onDelete(habit.id)}
                    className="p-2 rounded-lg text-foreground/30 hover:text-red-500 hover:bg-red-500/10 transition-all"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {/* Habit name */}
              <div>
                <h3 className={cn(
                  'font-bold text-base leading-tight transition-all',
                  isCompleted ? 'line-through text-foreground/40' : 'text-foreground'
                )}>
                  {habit.title}
                </h3>

                {/* Category pill */}
                <span
                  className="inline-flex items-center mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-widest"
                  style={{ background: `${catColor}18`, color: catColor }}
                >
                  {habit.category}
                </span>
              </div>

              {/* Footer stats */}
              <div className="flex items-center justify-between mt-auto pt-3 border-t border-border/50">
                <span className={cn('flex items-center gap-1.5 text-xs font-semibold', isCompleted ? 'text-foreground/30' : 'text-foreground/70')}>
                  <Flame size={13} fill={habit.streak > 0 ? 'currentColor' : 'none'} className={habit.streak > 0 ? 'text-orange-400' : ''} />
                  {habit.streak}d
                </span>
                <span className="flex items-center gap-1 text-xs text-foreground/40">
                  <Clock size={12} />
                  {formatDurationDisplay(habit.duration)}
                </span>
              </div>

              {/* Completion overlay shimmer */}
              {isCompleted && (
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-500/5 to-transparent pointer-events-none" />
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </motion.div>
  );
};

export default GridView;
