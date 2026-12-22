import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check, Plus, Trash2, Target,
  Play, User, LogOut, Flame, Clock, Moon, Sun, BookOpen,
  LayoutList, LayoutGrid as GridIcon, CalendarDays, Command,
  Download, Upload
} from 'lucide-react';
import { createPortal } from 'react-dom';

// DnD
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors,
  DragOverlay
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, useSortable, arrayMove
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { getTodayStr, calculateStreak, formatDurationDisplay } from '../utils/helpers';
import { cn } from '../lib/utils';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useHabits } from '../contexts/HabitContext';
import { useOffline } from '../contexts/OfflineContext';

import { exportJSON, exportCSV } from '../utils/importExport';

import LandingPage from './LandingPage';
import AuthModal from './AuthModal';
import EditProfileModal from './EditProfileModal';
import FocusTimer from './FocusTimer';
import AddHabitModal from './AddHabitModal';
import ConfirmationModal from './ConfirmationModal';
import StatsView from './StatsView';
import BackgroundGlow from './BackgroundGlow';
import CommandPalette from './CommandPalette';
import GridView from './GridView';
import CalendarView from './CalendarView';
import ImportModal from './ImportModal';
import OfflineBanner from './OfflineBanner';

// ── Sortable list row ───────────────────────────────────────────────────────
function SortableHabitRow({ habit, onToggle, onDelete, onStartTimer }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: habit.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };
  const isCompleted = !!habit.history?.[getTodayStr()];

  return (
    <div ref={setNodeRef} style={style}>
      <HabitRow
        habit={habit}
        isCompleted={isCompleted}
        onToggle={onToggle}
        onDelete={onDelete}
        onStartTimer={onStartTimer}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

function HabitRow({ habit, isCompleted, onToggle, onDelete, onStartTimer, dragHandleProps }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'group relative flex items-center justify-between p-5 transition-all rounded-2xl glass-card glass-glow border overflow-hidden',
        isCompleted ? 'border-cyan-400/30' : 'border-border hover:border-foreground/30 hover:bg-background/80'
      )}
    >
      <div className="flex items-center gap-5 z-10 w-full">
        {/* Drag handle */}
        <div
          {...dragHandleProps}
          className="hidden sm:flex flex-col gap-0.5 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-30 hover:!opacity-60 transition-opacity shrink-0 py-1"
          title="Drag to reorder"
        >
          {[0,1,2].map(i => <div key={i} className="w-3.5 h-0.5 rounded-full bg-foreground" />)}
        </div>

        <button
          onClick={onToggle}
          className={cn(
            'w-14 h-14 shrink-0 rounded-xl flex items-center justify-center transition-all duration-500',
            isCompleted ? 'border-transparent scale-105' : 'border border-border hover:border-foreground/30 hover:bg-black/5 dark:hover:bg-white/5'
          )}
          style={isCompleted
            ? { background: 'linear-gradient(135deg,#0ea5e9,#3b82f6)', color: '#fff', boxShadow: '0 4px 20px rgba(14,165,233,0.45)' }
            : {}}
        >
          <Check size={26} strokeWidth={isCompleted ? 4 : 2} />
        </button>

        <div className="flex-1 min-w-0">
          <h3 className={cn('font-bold text-lg truncate transition-all duration-500', isCompleted ? 'text-foreground/40 line-through' : 'text-foreground')}>
            {habit.title}
          </h3>
          <div className="flex flex-wrap items-center gap-4 mt-2">
            <span className="text-[10px] uppercase tracking-widest font-bold px-2 py-0.5 rounded-md border border-border bg-background/50 text-foreground/70">{habit.category}</span>
            <span className={cn('flex items-center gap-1.5 text-xs font-semibold', isCompleted ? 'text-foreground/40' : 'text-foreground/80')}>
              <Flame size={14} fill={isCompleted ? 'none' : 'currentColor'} /> {habit.streak} streak
            </span>
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground/50">
              <Clock size={14} /> {formatDurationDisplay(habit.duration)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isCompleted && (
            <button
              onClick={onStartTimer}
              className="p-3 rounded-xl bg-background/50 text-foreground hover:bg-sky-500 hover:text-white transition-all border border-border hover:border-transparent group-hover:opacity-100 shadow-sm"
              title="Start Focus Timer"
            >
              <Play size={20} fill="currentColor" />
            </button>
          )}
          <button
            onClick={onDelete}
            className="p-3 text-foreground/30 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
          >
            <Trash2 size={20} />
          </button>
        </div>
      </div>
      {isCompleted && <div className="absolute inset-0 bg-gradient-to-r from-foreground/5 to-transparent pointer-events-none" />}
    </motion.div>
  );
}

// ── View type tabs ─────────────────────────────────────────────────────────
const VIEW_TABS = [
  { id: 'list',     icon: LayoutList,  label: 'List'     },
  { id: 'grid',     icon: GridIcon,    label: 'Grid'     },
  { id: 'calendar', icon: CalendarDays, label: 'Calendar' },
];

// ── Main controller ─────────────────────────────────────────────────────────
export default function HabitTracker() {
  const { theme, toggleTheme } = useTheme();
  const { user, loading: authLoading, logout, signInAnonymously } = useAuth();
  const { habits, loading: habitsLoading, addHabit, updateHabit, deleteHabit, reorderHabits } = useHabits();
  const { isOnline } = useOffline();

  const [view, setView]           = useState('dashboard');      // 'dashboard' | 'stats'
  const [habitView, setHabitView] = useState('list');           // 'list' | 'grid' | 'calendar'
  const [modalState, setModalState] = useState({ isOpen: false, mode: 'new' });
  const [isAuthModalOpen, setIsAuthModalOpen]           = useState(false);
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen]               = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen]           = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen]   = useState(false);
  const [isImportModalOpen, setIsImportModalOpen]         = useState(false);
  const [activeTimerHabit, setActiveTimerHabit]           = useState(null);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, habitId: null });
  const [activeDragId, setActiveDragId] = useState(null);

  const userButtonRef   = useRef(null);
  const exportButtonRef = useRef(null);
  const [menuPos, setMenuPos]       = useState({ top: 0, right: 0 });
  const [exportMenuPos, setExportMenuPos] = useState({ top: 0, right: 0 });

  const loading = authLoading || (user && habitsLoading);

  // ── Keyboard shortcuts ──────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      // Ignore when focused in an input
      const tag = document.activeElement?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      // Ctrl/Cmd + K → command palette
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(p => !p);
        return;
      }

      if (inInput || isCommandPaletteOpen) return;

      // N → new habit
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setModalState({ isOpen: true, mode: 'new' });
        return;
      }

      // T → toggle theme
      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        toggleTheme();
        return;
      }

      // 1-9 → complete habit by position
      const num = parseInt(e.key);
      if (!isNaN(num) && num >= 1 && num <= 9 && view === 'dashboard' && habitView === 'list') {
        const target = habits[num - 1];
        if (target) toggleHabit(target);
        return;
      }

      // L → list, G → grid, C → calendar  (while on dashboard)
      if (view === 'dashboard') {
        if (e.key === 'l' || e.key === 'L') { setHabitView('list'); return; }
        if (e.key === 'g' || e.key === 'G') { setHabitView('grid'); return; }
        if (e.key === 'c' || e.key === 'C') { setHabitView('calendar'); return; }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [habits, view, habitView, isCommandPaletteOpen, toggleTheme]);

  // ── Habit operations ────────────────────────────────────────────────────
  const handleAddHabit = async (habitData) => {
    if (!user) return;
    try { await addHabit({ ...habitData, history: {}, streak: 0 }); } catch (err) { console.error(err); }
  };

  const confirmDeleteHabit = (id) => setConfirmModal({ isOpen: true, habitId: id });
  const executeDeleteHabit = async () => {
    if (!confirmModal.habitId) return;
    try { await deleteHabit(confirmModal.habitId); setConfirmModal({ isOpen: false, habitId: null }); }
    catch (err) { console.error(err); }
  };

  const toggleHabit = useCallback(async (habit, forceComplete = false) => {
    const today = getTodayStr();
    const newHistory = { ...habit.history };
    if (forceComplete) { newHistory[today] = true; }
    else { if (newHistory[today]) { delete newHistory[today]; } else { newHistory[today] = true; } }
    const newStreak = calculateStreak(newHistory);
    try { await updateHabit(habit.id, { history: newHistory, streak: newStreak }); } catch (err) { console.error(err); }
  }, [updateHabit]);

  const handleTimerComplete = (habit) => {
    setActiveTimerHabit(null);
    if (!habit.history?.[getTodayStr()]) toggleHabit(habit, true);
  };

  // ── Import ──────────────────────────────────────────────────────────────
  const handleImport = async (parsedHabits) => {
    for (const h of parsedHabits) {
      await addHabit({ ...h, history: h.history || {}, streak: h.streak || 0 });
    }
  };

  // ── Export ──────────────────────────────────────────────────────────────
  const handleExport = (format) => {
    if (format === 'json') exportJSON(habits);
    else exportCSV(habits);
  };

  // ── DnD ─────────────────────────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor)
  );

  const handleDragStart = ({ active }) => setActiveDragId(active.id);
  const handleDragEnd   = ({ active, over }) => {
    setActiveDragId(null);
    if (over && active.id !== over.id) {
      const oldIdx = habits.findIndex(h => h.id === active.id);
      const newIdx = habits.findIndex(h => h.id === over.id);
      reorderHabits(arrayMove(habits, oldIdx, newIdx));
    }
  };

  const draggedHabit = activeDragId ? habits.find(h => h.id === activeDragId) : null;

  // ── Auth ─────────────────────────────────────────────────────────────────
  const handleSignOut = () => { logout(); setIsUserMenuOpen(false); };
  const handleGuestLogin = async () => { try { await signInAnonymously(); } catch (e) { console.error(e); } };

  // ── Loading / unauthenticated ─────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-transparent flex flex-col items-center justify-center">
        <BackgroundGlow />
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} className="w-12 h-12 border-2 border-border border-t-foreground rounded-full mb-4" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <BackgroundGlow />
        <LandingPage onGuestLogin={handleGuestLogin} onAuthOpen={() => setIsAuthModalOpen(true)} />
        <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-transparent text-foreground font-sans selection:bg-foreground/20 transition-colors duration-500 pb-20">
      <BackgroundGlow />
      <OfflineBanner />

      {/* ── Modals ── */}
      <AnimatePresence>
        {activeTimerHabit && (
          <FocusTimer habit={activeTimerHabit} onClose={() => setActiveTimerHabit(null)} onComplete={handleTimerComplete} />
        )}
      </AnimatePresence>
      <ConfirmationModal isOpen={confirmModal.isOpen} onClose={() => setConfirmModal({ isOpen: false, habitId: null })} onConfirm={executeDeleteHabit} title="Delete Habit" message="Are you sure you want to delete this habit? This action cannot be undone." />
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      <EditProfileModal isOpen={isEditProfileModalOpen} onClose={() => setIsEditProfileModalOpen(false)} user={user} />
      <ImportModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} onImport={handleImport} />
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        habits={habits}
        view={view}
        onSetView={(v) => { setView(v); if (v === 'dashboard') setHabitView('list'); }}
        onToggleHabit={(h) => toggleHabit(h)}
        onStartTimer={(h) => setActiveTimerHabit(h)}
        onNewHabit={() => setModalState({ isOpen: true, mode: 'new' })}
        onExport={handleExport}
        onImportClick={() => setIsImportModalOpen(true)}
      />

      {/* ── Nav ── */}
      <nav className="sticky top-0 z-40 border-b border-white/20 dark:border-white/10 transition-colors bg-[rgba(255,255,255,0.15)] dark:bg-transparent backdrop-blur-[40px] backdrop-saturate-[1.8]">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          {/* Logo */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg overflow-hidden shadow-lg border border-border flex items-center justify-center bg-foreground/5 dark:bg-transparent">
              <img src="/logo.png" alt="doit logo" className="w-5 h-5 object-contain drop-shadow-md" />
            </div>
            <span className="text-xl font-bold tracking-tight hidden sm:block">doit</span>
          </div>

          {/* Nav tabs */}
          <div className="flex items-center gap-1 bg-background/50 p-1 rounded-xl border border-border">
            <button onClick={() => setView('dashboard')} className={cn('px-4 py-1.5 rounded-lg text-sm font-semibold transition-all', view === 'dashboard' ? 'bg-white dark:bg-slate-700 text-foreground shadow-sm' : 'text-foreground/60 hover:text-foreground')}>Habits</button>
            <button onClick={() => setView('stats')}     className={cn('px-4 py-1.5 rounded-lg text-sm font-semibold transition-all', view === 'stats'     ? 'bg-white dark:bg-slate-700 text-foreground shadow-sm' : 'text-foreground/60 hover:text-foreground')}>Stats</button>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Cmd palette hint */}
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-foreground/50 hover:text-foreground border border-border hover:bg-foreground/5 transition-all"
              title="Open command palette"
            >
              <Command size={12} />
              <span className="font-mono">K</span>
            </button>

            {/* Export dropdown */}
            <button
              ref={exportButtonRef}
              onClick={() => {
                const r = exportButtonRef.current?.getBoundingClientRect();
                if (r) setExportMenuPos({ top: r.bottom + 8, right: window.innerWidth - r.right });
                setIsExportMenuOpen(p => !p);
              }}
              className="w-9 h-9 rounded-full border border-border flex items-center justify-center text-foreground/70 hover:text-foreground hover:bg-foreground/5 transition-colors"
              title="Export / Import"
            >
              <Download size={16} />
            </button>

            {/* Theme toggle */}
            <button onClick={toggleTheme} className="w-9 h-9 rounded-full border border-border flex items-center justify-center text-foreground/70 hover:text-foreground hover:bg-foreground/5 transition-colors">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* User menu */}
            <button
              ref={userButtonRef}
              onClick={() => { const r = userButtonRef.current?.getBoundingClientRect(); if (r) setMenuPos({ top: r.bottom + 8, right: window.innerWidth - r.right }); setIsUserMenuOpen(!isUserMenuOpen); }}
              className="w-9 h-9 rounded-full flex items-center justify-center text-foreground/70 hover:text-foreground transition-colors bg-[rgba(255,255,255,0.2)] dark:bg-slate-800/40 backdrop-blur-[20px] border border-[rgba(255,255,255,0.35)] dark:border-white/10"
            >
              <User size={18} />
            </button>
          </div>
        </div>
      </nav>

      {/* ── User menu portal ── */}
      {createPortal(
        <AnimatePresence>
          {isUserMenuOpen && (
            <>
              <div className="fixed inset-0 z-[998]" onClick={() => setIsUserMenuOpen(false)} />
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ type: 'spring', bounce: 0.3, duration: 0.4 }}
                style={{ position: 'fixed', top: menuPos.top, right: menuPos.right, zIndex: 999 }}
                className="w-60 rounded-2xl py-2 overflow-hidden bg-[rgba(255,255,255,0.6)] dark:bg-[rgba(15,23,42,0.85)] backdrop-blur-[40px] border border-[rgba(255,255,255,0.5)] dark:border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.15)]"
              >
                <div className="px-4 py-3 border-b border-black/10 dark:border-white/10 mb-1">
                  <div className="font-semibold text-foreground truncate text-sm">{user?.isAnonymous ? 'Guest Account' : user?.displayName || 'User'}</div>
                  <div className="text-xs text-foreground/50 truncate mt-0.5">{user?.isAnonymous ? 'Local Storage Only' : user?.email}</div>
                </div>
                <div className="flex flex-col px-1">
                  {!user?.isAnonymous && (
                    <button onClick={() => { setIsEditProfileModalOpen(true); setIsUserMenuOpen(false); }} className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-3 font-medium transition-colors rounded-xl">
                      <User size={15} /> Edit Profile
                    </button>
                  )}
                  {user?.isAnonymous && (
                    <button onClick={() => { setIsAuthModalOpen(true); setIsUserMenuOpen(false); }} className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-3 font-medium transition-colors rounded-xl">
                      <User size={15} /> Link Account
                    </button>
                  )}
                  <a href="https://docs.uraj.dev/doit-mern" target="_blank" rel="noreferrer" className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-3 font-medium transition-colors rounded-xl">
                    <BookOpen size={15} /> Documentation
                  </a>
                  <button onClick={handleSignOut} className="w-full text-left px-3 py-2 text-sm text-red-500 hover:bg-red-500/10 flex items-center gap-3 font-medium transition-colors rounded-xl">
                    <LogOut size={15} /> {user?.isAnonymous ? 'Leave Guest Mode' : 'Sign Out'}
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* ── Export menu portal ── */}
      {createPortal(
        <AnimatePresence>
          {isExportMenuOpen && (
            <>
              <div className="fixed inset-0 z-[998]" onClick={() => setIsExportMenuOpen(false)} />
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ type: 'spring', bounce: 0.3, duration: 0.4 }}
                style={{ position: 'fixed', top: exportMenuPos.top, right: exportMenuPos.right, zIndex: 999 }}
                className="w-48 rounded-2xl py-2 overflow-hidden bg-[rgba(255,255,255,0.6)] dark:bg-[rgba(15,23,42,0.85)] backdrop-blur-[40px] border border-[rgba(255,255,255,0.5)] dark:border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.15)]"
              >
                <button onClick={() => { handleExport('json'); setIsExportMenuOpen(false); }} className="w-full text-left px-4 py-2.5 text-sm text-foreground hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-3 font-medium transition-colors rounded-xl mx-1" style={{width:'calc(100% - 8px)'}}>
                  <Download size={15} /> Export JSON
                </button>
                <button onClick={() => { handleExport('csv'); setIsExportMenuOpen(false); }} className="w-full text-left px-4 py-2.5 text-sm text-foreground hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-3 font-medium transition-colors rounded-xl mx-1" style={{width:'calc(100% - 8px)'}}>
                  <Download size={15} /> Export CSV
                </button>
                <div className="h-px mx-3 my-1 bg-black/10 dark:bg-white/10" />
                <button onClick={() => { setIsImportModalOpen(true); setIsExportMenuOpen(false); }} className="w-full text-left px-4 py-2.5 text-sm text-foreground hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-3 font-medium transition-colors rounded-xl mx-1" style={{width:'calc(100% - 8px)'}}>
                  <Upload size={15} /> Import…
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* ── Main content ── */}
      <main className="max-w-4xl mx-auto px-4 py-10">
        <AnimatePresence mode="wait">
          {view === 'dashboard' ? (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.4 }}
              className="space-y-8"
            >
              {/* Dashboard header */}
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h1 className="text-4xl font-extrabold mb-2 tracking-tight">Today's Focus</h1>
                  <p className="text-foreground/50 font-medium">
                    {habits.filter(h => !h.history?.[getTodayStr()]).length} habit{habits.filter(h => !h.history?.[getTodayStr()]).length !== 1 ? 's' : ''} left to complete.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {/* View switcher — only show for dashboard */}
                  <div className="hidden sm:flex items-center gap-1 bg-background/50 p-1 rounded-xl border border-border">
                    {VIEW_TABS.map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => setHabitView(tab.id)}
                        title={`${tab.label} view (${tab.label[0]})`}
                        className={cn(
                          'p-2 rounded-lg transition-all',
                          habitView === tab.id ? 'bg-white dark:bg-slate-700 text-foreground shadow-sm' : 'text-foreground/50 hover:text-foreground hover:bg-foreground/8'
                        )}
                      >
                        <tab.icon size={15} />
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setModalState({ isOpen: true, mode: 'new' })}
                    className="group flex items-center gap-2 px-5 py-3.5 rounded-xl font-bold hover:opacity-90 transition-all shadow-lg active:scale-95 bg-sky-500 dark:bg-sky-500 text-white"
                    title="New Habit (N)"
                  >
                    <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
                    <span className="hidden sm:inline">New Habit</span>
                  </button>
                </div>
              </div>

              {/* Empty state */}
              {habits.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-24 glass-card border-dashed rounded-3xl"
                >
                  <div className="w-20 h-20 bg-background/50 border border-border rounded-full flex items-center justify-center mx-auto mb-6 text-foreground/40 shadow-inner">
                    <Target size={32} />
                  </div>
                  <h3 className="text-xl font-bold mb-2">No habits yet</h3>
                  <p className="text-foreground/50 max-w-sm mx-auto mb-8">Consistency starts with a single step. Create your first habit today.</p>
                  <button onClick={() => setModalState({ isOpen: true, mode: 'new' })} className="text-foreground hover:opacity-70 font-semibold underline decoration-foreground/30 underline-offset-4">Create Habit</button>
                </motion.div>
              ) : (
                <>
                  {/* List view with drag-and-drop */}
                  {habitView === 'list' && (
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
                      <SortableContext items={habits.map(h => h.id)} strategy={verticalListSortingStrategy}>
                        <motion.div layout className="grid grid-cols-1 gap-4">
                          <AnimatePresence>
                            {habits.map(habit => (
                              <SortableHabitRow
                                key={habit.id}
                                habit={habit}
                                onToggle={() => toggleHabit(habit)}
                                onDelete={() => confirmDeleteHabit(habit.id)}
                                onStartTimer={() => setActiveTimerHabit(habit)}
                              />
                            ))}
                          </AnimatePresence>
                        </motion.div>
                      </SortableContext>
                      {/* Drag overlay — ghost card */}
                      <DragOverlay>
                        {draggedHabit ? (
                          <div className="glass-card rounded-2xl p-5 opacity-90 shadow-2xl border border-sky-500/40 scale-105">
                            <span className="font-bold text-foreground">{draggedHabit.title}</span>
                          </div>
                        ) : null}
                      </DragOverlay>
                    </DndContext>
                  )}

                  {/* Grid view */}
                  {habitView === 'grid' && (
                    <GridView
                      habits={habits}
                      onToggle={(h) => toggleHabit(h)}
                      onDelete={(id) => confirmDeleteHabit(id)}
                      onStartTimer={(h) => setActiveTimerHabit(h)}
                    />
                  )}

                  {/* Calendar view */}
                  {habitView === 'calendar' && (
                    <CalendarView habits={habits} onToggleHabit={(h) => toggleHabit(h)} />
                  )}
                </>
              )}

              {/* Keyboard shortcut hint */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1 }}
                className="text-center text-[11px] text-foreground/25 space-x-3"
              >
                <span><kbd className="px-1.5 py-0.5 rounded bg-foreground/8 font-mono text-[10px]">1–9</kbd> complete habit</span>
                <span><kbd className="px-1.5 py-0.5 rounded bg-foreground/8 font-mono text-[10px]">N</kbd> new habit</span>
                <span><kbd className="px-1.5 py-0.5 rounded bg-foreground/8 font-mono text-[10px]">L / G / C</kbd> switch view</span>
                <span><kbd className="px-1.5 py-0.5 rounded bg-foreground/8 font-mono text-[10px]">Ctrl K</kbd> commands</span>
              </motion.div>
            </motion.div>
          ) : (
            <motion.div
              key="stats"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.4 }}
            >
              <StatsView habits={habits} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {createPortal(
        <AddHabitModal
          isOpen={modalState.isOpen}
          mode={modalState.mode}
          onClose={() => setModalState(s => ({ ...s, isOpen: false }))}
          onRequestOpen={(m) => setModalState({ isOpen: true, mode: m })}
          onAdd={handleAddHabit}
        />,
        document.body
      )}
    </div>
  );
}
