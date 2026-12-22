import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Check, LayoutGrid, BarChart2, Sun, Moon, Plus, Play,
  Flame, Download, Upload, Keyboard
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useTheme } from '../contexts/ThemeContext';
import { getTodayStr } from '../utils/helpers';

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

  useEffect(() => {
    if (isOpen) { setQuery(''); setCursor(0); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [isOpen]);

  const allCommands = useMemo(() => {
    const cmds = [];

    if (view !== 'dashboard') {
      cmds.push({ id: 'nav-dashboard', label: 'Go to Habits', icon: LayoutGrid, group: 'Navigate', action: () => { onSetView('dashboard'); onClose(); } });
    }
    if (view !== 'stats') {
      cmds.push({ id: 'nav-stats', label: 'Go to Stats', icon: BarChart2, group: 'Navigate', action: () => { onSetView('stats'); onClose(); } });
    }

    cmds.push({ id: 'new-habit',     label: 'New Habit…',              icon: Plus,     group: 'Actions', shortcut: 'N', action: () => { onNewHabit();       onClose(); } });
    cmds.push({ id: 'toggle-theme',  label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`, icon: theme === 'dark' ? Sun : Moon, group: 'Actions', shortcut: 'T', action: () => { toggleTheme(); onClose(); } });

    cmds.push({ id: 'export-json', label: 'Export data as JSON',  icon: Download, group: 'Data', action: () => { onExport('json'); onClose(); } });
    cmds.push({ id: 'export-csv',  label: 'Export data as CSV',   icon: Download, group: 'Data', action: () => { onExport('csv');  onClose(); } });
    cmds.push({ id: 'import',      label: 'Import from JSON/CSV', icon: Upload,   group: 'Data', action: () => { onImportClick(); onClose(); } });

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

  const grouped = useMemo(() => {
    const groups = {};
    filtered.forEach(cmd => {
      if (!groups[cmd.group]) groups[cmd.group] = [];
      groups[cmd.group].push(cmd);
    });
    return groups;
  }, [filtered]);

  const flatFiltered = filtered;

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setCursor(c => Math.min(c + 1, flatFiltered.length - 1)); }
      if (e.key === 'ArrowUp')   { e.preventDefault(); setCursor(c => Math.max(c - 1, 0)); }
      if (e.key === 'Enter')     { e.preventDefault(); flatFiltered[cursor]?.action(); }
      if (e.key === 'Escape')    { onClose(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, flatFiltered, cursor, onClose]);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${cursor}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';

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
              background: isDark ? 'rgba(10,16,40,0.97)' : '#ffffff',
              border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.1)',
            }}
          >
            {/* Search bar */}
            <div
              className="flex items-center gap-3 px-4 py-3.5"
              style={{ borderBottom: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)' }}
            >
              <Search size={16} className="shrink-0" style={{ color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.35)' }} />
              <input
                ref={inputRef}
                value={query}
                onChange={e => { setQuery(e.target.value); setCursor(0); }}
                placeholder="Search commands…"
                style={{ color: isDark ? '#f0f9ff' : '#0f172a' }}
                className="flex-1 bg-transparent text-sm outline-none font-medium placeholder:opacity-40"
              />
              <kbd
                className="px-1.5 py-0.5 rounded text-[10px] font-mono"
                style={{ background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)', color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)' }}
              >
                esc
              </kbd>
            </div>

            {/* Results */}
            <div ref={listRef} className="max-h-[400px] overflow-y-auto custom-scrollbar py-2">
              {Object.keys(grouped).length === 0 ? (
                <div
                  className="py-10 text-center text-sm"
                  style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)' }}
                >
                  No commands found
                </div>
              ) : (
                Object.entries(grouped).map(([groupName, cmds]) => (
                  <div key={groupName}>
                    {/* Group label */}
                    <div
                      className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest"
                      style={{ color: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.35)' }}
                    >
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
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors"
                          style={{
                            background: isActive
                              ? isDark ? 'rgba(14,165,233,0.12)' : 'rgba(14,165,233,0.08)'
                              : 'transparent',
                          }}
                        >
                          {/* Icon box */}
                          <div
                            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors"
                            style={{
                              background: isActive
                                ? 'rgba(14,165,233,0.15)'
                                : isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                              color: isActive
                                ? '#0ea5e9'
                                : isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)',
                            }}
                          >
                            <cmd.icon size={14} />
                          </div>

                          {/* Label */}
                          <div className="flex-1 min-w-0">
                            <span
                              className="text-sm font-medium leading-none"
                              style={{ color: isDark ? '#f0f9ff' : '#0f172a' }}
                            >
                              {cmd.label}
                            </span>
                            {cmd.meta && (
                              <span
                                className="ml-2 text-[10px] font-semibold uppercase tracking-wider"
                                style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)' }}
                              >
                                {cmd.meta}
                              </span>
                            )}
                          </div>

                          {/* Right badges */}
                          <div className="flex items-center gap-2 shrink-0">
                            {cmd.done !== undefined && (
                              <span className={cn('text-[10px] font-bold uppercase', cmd.done ? 'text-emerald-500' : '')}
                                style={!cmd.done ? { color: isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)' } : {}}>
                                {cmd.done ? '✓ done' : 'pending'}
                              </span>
                            )}
                            {cmd.streak > 0 && (
                              <span className="flex items-center gap-0.5 text-[10px] text-orange-400 font-mono font-bold">
                                <Flame size={9} fill="currentColor" /> {cmd.streak}
                              </span>
                            )}
                            {cmd.shortcut && (
                              <kbd
                                className="hidden sm:inline px-1.5 py-0.5 rounded text-[10px] font-mono"
                                style={{ background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)', color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)' }}
                              >
                                {cmd.shortcut}
                              </kbd>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div
              className="px-4 py-2 flex items-center gap-4 text-[10px]"
              style={{
                borderTop: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.07)',
                color: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.35)',
              }}
            >
              <span className="flex items-center gap-1">
                <kbd className="px-1 rounded font-mono" style={{ background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}>↑↓</kbd> navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1 rounded font-mono" style={{ background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}>↵</kbd> select
              </span>
              <span className="flex items-center gap-1 ml-auto">
                <Keyboard size={10} /> Ctrl+K to open
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default CommandPalette;
