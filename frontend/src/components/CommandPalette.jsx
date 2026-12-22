import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Check, LayoutGrid, BarChart2, Sun, Moon, Plus, Play,
  Flame, Download, Upload, Keyboard, X
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useTheme } from '../contexts/ThemeContext';
import { getTodayStr } from '../utils/helpers';

/**
 * CommandPalette
 * 
 * Props:
 *  isOpen        bool
 *  onClose       () => void
 *  habits        Habit[]
 *  view          'dashboard' | 'stats'
 *  onSetView     (view) => void
 *  onToggleHabit (habit) => void
 *  onStartTimer  (habit) => void
 *  onNewHabit    () => void
 *  onExport      (format) => void
 *  onImportClick () => void
 */
const CommandPalette = ({
  isOpen, onClose,
  habits, view,
  onSetView, onToggleHabit, onStartTimer,
  onNewHabit, onExport, onImportClick,
}) => {
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const today = getTodayStr();

  // Reset state on open
  useEffect(() => {
    if (isOpen) { setQuery(''); setCursor(0); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [isOpen]);

  // Build command list
  const allCommands = useMemo(() => {
    const cmds = [];

    // Navigation
    if (view !== 'dashboard') {
      cmds.push({ id: 'nav-dashboard', label: 'Go to Habits', icon: LayoutGrid, group: 'Navigate', action: () => { onSetView('dashboard'); onClose(); } });
    }
    if (view !== 'stats') {
      cmds.push({ id: 'nav-stats', label: 'Go to Stats', icon: BarChart2, group: 'Navigate', action: () => { onSetView('stats'); onClose(); } });
    }

    // Creation
    cmds.push({ id: 'new-habit', label: 'New Habit…', icon: Plus, group: 'Actions', shortcut: 'N', action: () => { onNewHabit(); onClose(); } });

    // Theme
    cmds.push({ id: 'toggle-theme', label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`, icon: theme === 'dark' ? Sun : Moon, group: 'Actions', shortcut: 'T', action: () => { toggleTheme(); onClose(); } });

    // Export / Import
    cmds.push({ id: 'export-json', label: 'Export data as JSON', icon: Download, group: 'Data', action: () => { onExport('json'); onClose(); } });
    cmds.push({ id: 'export-csv',  label: 'Export data as CSV',  icon: Download, group: 'Data', action: () => { onExport('csv');  onClose(); } });
    cmds.push({ id: 'import',      label: 'Import from JSON/CSV', icon: Upload, group: 'Data', action: () => { onImportClick(); onClose(); } });

    // Habit toggles
    habits.forEach(h => {
      const done = !!h.history?.[today];
      cmds.push({
        id: `toggle-${h.id}`,
        label: done ? `Uncheck "${h.title}"` : `Complete "${h.title}"`,
        icon: Check,
        group: 'Habits',
        meta: h.category,
        streak: h.streak,
        done,
        action: () => { onToggleHabit(h); onClose(); },
      });
      if (!done) {
        cmds.push({
          id: `timer-${h.id}`,
          label: `Start timer for "${h.title}"`,
          icon: Play,
          group: 'Habits',
          meta: h.category,
          action: () => { onStartTimer(h); onClose(); },
        });
      }
    });

    return cmds;
  }, [habits, view, theme, today, onSetView, onClose, onNewHabit, onExport, onImportClick, onToggleHabit, onStartTimer, toggleTheme]);

  const filtered = useMemo(() => {
    if (!query.trim()) return allCommands;
    const q = query.toLowerCase();
    return allCommands.filter(c => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q));
  }, [allCommands, query]);

  // Group by group label
  const grouped = useMemo(() => {
    const groups = {};
    filtered.forEach(cmd => {
      if (!groups[cmd.group]) groups[cmd.group] = [];
      groups[cmd.group].push(cmd);
    });
    return groups;
  }, [filtered]);

  const flatFiltered = filtered; // keep for cursor tracking

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setCursor(c => Math.min(c + 1, flatFiltered.length - 1)); }
      if (e.key === 'ArrowUp')   { e.preventDefault(); setCursor(c => Math.max(c - 1, 0)); }
      if (e.key === 'Enter') { e.preventDefault(); flatFiltered[cursor]?.action(); }
      if (e.key === 'Escape') { onClose(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, flatFiltered, cursor, onClose]);

  // Auto-scroll cursor into view
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${cursor}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  if (!isOpen) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1000] flex items-start justify-center pt-[12vh] px-4">
          {/* Backdrop */}
          <motion.div
            key="cp-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-md"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            key="cp-panel"
            initial={{ opacity: 0, scale: 0.97, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
            className="relative z-10 w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl"
            style={{
              background: 'rgba(255,255,255,0.92)',
              backdropFilter: 'blur(40px) saturate(180%)',
              border: '1px solid rgba(200,210,230,0.5)',
            }}
          >
            {/* Dark mode override */}
            <style>{`.dark .cp-panel-inner { background: rgba(10,16,40,0.95) !important; border-color: rgba(255,255,255,0.1) !important; color: #f0f9ff; }`}</style>

            {/* Search bar */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-black/10 dark:border-white/10">
              <Search size={16} className="text-foreground/40 shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={e => { setQuery(e.target.value); setCursor(0); }}
                placeholder="Search commands…"
                className="flex-1 bg-transparent text-foreground text-sm outline-none placeholder:text-foreground/35 font-medium"
              />
              <div className="flex items-center gap-1 text-[10px] text-foreground/30 font-mono">
                <kbd className="px-1.5 py-0.5 rounded bg-foreground/10 font-sans">esc</kbd>
              </div>
            </div>

            {/* Results */}
            <div ref={listRef} className="max-h-[400px] overflow-y-auto custom-scrollbar py-2">
              {Object.keys(grouped).length === 0 ? (
                <div className="py-10 text-center text-foreground/40 text-sm">No commands found</div>
              ) : (
                Object.entries(grouped).map(([groupName, cmds]) => {
                  return (
                    <div key={groupName}>
                      <div className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-foreground/35">
                        {groupName}
                      </div>
                      {cmds.map(cmd => {
                        const globalIdx = flatFiltered.indexOf(cmd);
                        const isActive = globalIdx === cursor;
                        return (
                          <button
                            key={cmd.id}
                            data-idx={globalIdx}
                            onClick={cmd.action}
                            onMouseEnter={() => setCursor(globalIdx)}
                            className={cn(
                              'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
                              isActive ? 'bg-sky-500/10' : 'hover:bg-black/5 dark:hover:bg-white/5'
                            )}
                          >
                            <div className={cn(
                              'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                              isActive ? 'bg-sky-500/15 text-sky-500' : 'bg-foreground/8 text-foreground/50'
                            )}>
                              <cmd.icon size={14} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-sm font-medium text-foreground leading-none">{cmd.label}</span>
                              {cmd.meta && (
                                <span className="ml-2 text-[10px] text-foreground/40 font-semibold uppercase tracking-wider">{cmd.meta}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {cmd.done !== undefined && (
                                <span className={cn('text-[10px] font-bold uppercase', cmd.done ? 'text-emerald-500' : 'text-foreground/30')}>
                                  {cmd.done ? '✓ done' : 'pending'}
                                </span>
                              )}
                              {cmd.streak > 0 && (
                                <span className="flex items-center gap-0.5 text-[10px] text-orange-400 font-mono font-bold">
                                  <Flame size={9} fill="currentColor" /> {cmd.streak}
                                </span>
                              )}
                              {cmd.shortcut && (
                                <kbd className="hidden sm:inline px-1.5 py-0.5 rounded text-[10px] bg-foreground/10 text-foreground/40 font-mono">
                                  {cmd.shortcut}
                                </kbd>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer hint */}
            <div className="px-4 py-2 border-t border-black/8 dark:border-white/8 flex items-center gap-4 text-[10px] text-foreground/35">
              <span className="flex items-center gap-1"><kbd className="px-1 rounded bg-foreground/10 font-mono">↑↓</kbd> navigate</span>
              <span className="flex items-center gap-1"><kbd className="px-1 rounded bg-foreground/10 font-mono">↵</kbd> select</span>
              <span className="flex items-center gap-1 ml-auto"><Keyboard size={10} /> Ctrl+K to open</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default CommandPalette;
