import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import {
  Check, Plus, Trash2, Target, Play, Flame, Clock,
  LayoutList, LayoutGrid as GridIcon, CalendarDays
} from 'lucide-react';

import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor,
  useSensor, useSensors, DragOverlay
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, useSortable, arrayMove
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { getTodayStr, calculateStreak, formatDurationDisplay } from '../utils/helpers';
import { cn } from '../lib/utils';
import { useHabits } from '../contexts/HabitContext';

import AddHabitModal from '../components/AddHabitModal';
import ConfirmationModal from '../components/ConfirmationModal';
import FocusTimer from '../components/FocusTimer';
import GridView from '../components/GridView';
import CalendarView from '../components/CalendarView';

// ── Sortable list row ───────────────────────────────────────────────────────
function SortableHabitRow({ habit, onToggle, onDelete, onStartTimer }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: habit.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };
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
        isCompleted
          ? 'border-cyan-400/30'
          : 'border-border hover:border-foreground/30 hover:bg-background/80'
      )}
    >
      <div className="flex items-center gap-5 z-10 w-full">
        {/* Drag handle */}
        <div
          {...dragHandleProps}
          className="hidden sm:flex flex-col gap-0.5 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-30 hover:!opacity-60 transition-opacity shrink-0 py-1"
          title="Drag to reorder"
        >
          {[0, 1, 2].map(i => (
            <div key={i} className="w-3.5 h-0.5 rounded-full bg-foreground" />
          ))}
        </div>

        {/* Check button */}
        <button
          onClick={onToggle}
          className={cn(
            'w-14 h-14 shrink-0 rounded-xl flex items-center justify-center transition-all duration-500',
            isCompleted
              ? 'border-transparent scale-105'
              : 'border border-border hover:border-foreground/30 hover:bg-black/5 dark:hover:bg-white/5'
          )}
          style={isCompleted
            ? { background: 'linear-gradient(135deg,#0ea5e9,#3b82f6)', color: '#fff', boxShadow: '0 4px 20px rgba(14,165,233,0.45)' }
            : {}}
        >
          <Check size={26} strokeWidth={isCompleted ? 4 : 2} />
        </button>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className={cn(
            'font-bold text-lg truncate transition-all duration-500',
            isCompleted ? 'text-foreground/40 line-through' : 'text-foreground'
          )}>
            {habit.title}
          </h3>
          <div className="flex flex-wrap items-center gap-4 mt-2">
            <span className="text-[10px] uppercase tracking-widest font-bold px-2 py-0.5 rounded-md border border-border bg-background/50 text-foreground/70">
              {habit.category}
            </span>
            <span className={cn('flex items-center gap-1.5 text-xs font-semibold', isCompleted ? 'text-foreground/40' : 'text-foreground/80')}>
              <Flame size={14} fill={isCompleted ? 'none' : 'currentColor'} /> {habit.streak} streak
            </span>
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground/50">
              <Clock size={14} /> {formatDurationDisplay(habit.duration)}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {!isCompleted && (
            <button
              onClick={onStartTimer}
              className="p-3 rounded-xl bg-background/50 text-foreground hover:bg-sky-500 hover:text-white transition-all border border-border hover:border-transparent shadow-sm"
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

      {isCompleted && (
        <div className="absolute inset-0 bg-gradient-to-r from-foreground/5 to-transparent pointer-events-none" />
      )}
    </motion.div>
  );
}

// ── View tabs config ────────────────────────────────────────────────────────
const VIEW_TABS = [
  { id: 'list',     icon: LayoutList,   label: 'List'     },
  { id: 'grid',     icon: GridIcon,     label: 'Grid'     },
  { id: 'calendar', icon: CalendarDays, label: 'Calendar' },
];

// ── HabitsPage ──────────────────────────────────────────────────────────────
const HabitsPage = () => {
  const { habits, addHabit, updateHabit, deleteHabit, reorderHabits } = useHabits();
  const [searchParams, setSearchParams] = useSearchParams();

  // habitView persisted in URL: /habits?view=grid
  const habitView    = searchParams.get('view') || 'list';
  const setHabitView = (v) => setSearchParams(v === 'list' ? {} : { view: v }, { replace: true });

  // Open AddHabitModal when ?new=1 (from command palette / other nav)
  const [modalState, setModalState] = useState({ isOpen: false, mode: 'new' });
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setModalState({ isOpen: true, mode: 'new' });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const [confirmModal,     setConfirmModal]     = useState({ isOpen: false, habitId: null });
  const [activeTimerHabit, setActiveTimerHabit] = useState(null);
  const [activeDragId,     setActiveDragId]     = useState(null);

  // ── Keyboard shortcuts (page-level) ──────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      const tag = document.activeElement?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (inInput) return;

      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); setModalState({ isOpen: true, mode: 'new' }); return; }
      if (e.key === 'l' || e.key === 'L') { setHabitView('list');     return; }
      if (e.key === 'g' || e.key === 'G') { setHabitView('grid');     return; }
      if (e.key === 'c' || e.key === 'C') { setHabitView('calendar'); return; }

      const num = parseInt(e.key);
      if (!isNaN(num) && num >= 1 && num <= 9 && habitView === 'list') {
        const target = habits[num - 1];
        if (target) toggleHabit(target);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [habits, habitView]);

  // ── Habit operations ──────────────────────────────────────────────────────
  const handleAddHabit = async (habitData) => {
    try { await addHabit({ ...habitData, history: {}, streak: 0 }); } catch (err) { console.error(err); }
  };

  const toggleHabit = useCallback(async (habit, forceComplete = false) => {
    const today = getTodayStr();
    const newHistory = { ...habit.history };
    if (forceComplete) { newHistory[today] = true; }
    else { if (newHistory[today]) { delete newHistory[today]; } else { newHistory[today] = true; } }
    const newStreak = calculateStreak(newHistory);
    try { await updateHabit(habit.id, { history: newHistory, streak: newStreak }); } catch (err) { console.error(err); }
  }, [updateHabit]);

  const confirmDelete   = (id) => setConfirmModal({ isOpen: true, habitId: id });
  const executeDelete   = async () => {
    if (!confirmModal.habitId) return;
    try { await deleteHabit(confirmModal.habitId); setConfirmModal({ isOpen: false, habitId: null }); }
    catch (err) { console.error(err); }
  };

  const handleTimerComplete = (habit) => {
    setActiveTimerHabit(null);
    if (!habit.history?.[getTodayStr()]) toggleHabit(habit, true);
  };

  // ── Drag-and-drop ─────────────────────────────────────────────────────────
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
  const remaining    = habits.filter(h => !h.history?.[getTodayStr()]).length;

  return (
    <>
      {/* Focus timer overlay */}
      <AnimatePresence>
        {activeTimerHabit && (
          <FocusTimer
            habit={activeTimerHabit}
            onClose={() => setActiveTimerHabit(null)}
            onComplete={handleTimerComplete}
          />
        )}
      </AnimatePresence>

      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ isOpen: false, habitId: null })}
        onConfirm={executeDelete}
        title="Delete Habit"
        message="Are you sure you want to delete this habit? This action cannot be undone."
      />

      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        transition={{ duration: 0.35 }}
        className="space-y-8"
      >
        {/* Header */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold mb-2 tracking-tight">Today's Focus</h1>
            <p className="text-foreground/50 font-medium">
              {remaining} habit{remaining !== 1 ? 's' : ''} left to complete.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* View switcher */}
            <div className="hidden sm:flex items-center gap-1 bg-background/50 p-1 rounded-xl border border-border">
              {VIEW_TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setHabitView(tab.id)}
                  title={`${tab.label} view (${tab.label[0]})`}
                  className={cn(
                    'p-2 rounded-lg transition-all',
                    habitView === tab.id
                      ? 'bg-white dark:bg-slate-700 text-foreground shadow-sm'
                      : 'text-foreground/50 hover:text-foreground hover:bg-foreground/8'
                  )}
                >
                  <tab.icon size={15} />
                </button>
              ))}
            </div>

            {/* New habit */}
            <button
              onClick={() => setModalState({ isOpen: true, mode: 'new' })}
              className="group flex items-center gap-2 px-5 py-3.5 rounded-xl font-bold hover:opacity-90 transition-all shadow-lg active:scale-95 bg-sky-500 text-white"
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
            <p className="text-foreground/50 max-w-sm mx-auto mb-8">
              Consistency starts with a single step. Create your first habit today.
            </p>
            <button
              onClick={() => setModalState({ isOpen: true, mode: 'new' })}
              className="text-foreground hover:opacity-70 font-semibold underline decoration-foreground/30 underline-offset-4"
            >
              Create Habit
            </button>
          </motion.div>
        ) : (
          <>
            {habitView === 'list' && (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              >
                <SortableContext items={habits.map(h => h.id)} strategy={verticalListSortingStrategy}>
                  <motion.div layout className="grid grid-cols-1 gap-4">
                    <AnimatePresence>
                      {habits.map(habit => (
                        <SortableHabitRow
                          key={habit.id}
                          habit={habit}
                          onToggle={() => toggleHabit(habit)}
                          onDelete={() => confirmDelete(habit.id)}
                          onStartTimer={() => setActiveTimerHabit(habit)}
                        />
                      ))}
                    </AnimatePresence>
                  </motion.div>
                </SortableContext>
                <DragOverlay>
                  {draggedHabit ? (
                    <div className="glass-card rounded-2xl p-5 opacity-90 shadow-2xl border border-sky-500/40 scale-105">
                      <span className="font-bold text-foreground">{draggedHabit.title}</span>
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            )}

            {habitView === 'grid' && (
              <GridView
                habits={habits}
                onToggle={toggleHabit}
                onDelete={confirmDelete}
                onStartTimer={(h) => setActiveTimerHabit(h)}
              />
            )}

            {habitView === 'calendar' && (
              <CalendarView habits={habits} onToggleHabit={toggleHabit} />
            )}
          </>
        )}

        {/* Keyboard shortcut hints */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-center text-[11px] text-foreground/25 space-x-3"
        >
          <span><kbd className="px-1.5 py-0.5 rounded bg-foreground/8 font-mono text-[10px]">1–9</kbd> complete</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-foreground/8 font-mono text-[10px]">N</kbd> new habit</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-foreground/8 font-mono text-[10px]">L / G / C</kbd> switch view</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-foreground/8 font-mono text-[10px]">Ctrl K</kbd> commands</span>
        </motion.div>
      </motion.div>

      {/* Add habit modal portal */}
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
    </>
  );
};

export default HabitsPage;
