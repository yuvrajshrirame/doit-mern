import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api from '../api';
import { useAuth } from './AuthContext';
import { useOffline } from './OfflineContext';

const HabitContext = createContext();
export const useHabits = () => useContext(HabitContext);

const ORDER_KEY = 'doit_habit_order';

const saveOrder = (ids) => {
  try { localStorage.setItem(ORDER_KEY, JSON.stringify(ids)); } catch {}
};
const loadOrder = () => {
  try { return JSON.parse(localStorage.getItem(ORDER_KEY) || 'null'); } catch { return null; }
};

/** Apply a saved order array to a habits array, appending any unlisted habits at the end. */
const applyOrder = (habits, order) => {
  if (!order || !order.length) return habits;
  const map = Object.fromEntries(habits.map(h => [h.id, h]));
  const ordered = order.filter(id => map[id]).map(id => map[id]);
  const unlisted = habits.filter(h => !order.includes(h.id));
  return [...ordered, ...unlisted];
};

export const HabitProvider = ({ children }) => {
  const { user } = useAuth();
  const { isOnline, enqueue, getQueue, clearQueue, registerFlush } = useOffline();
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  // Keep a stable ref to habits for use inside flush callback
  const habitsRef = useRef(habits);
  useEffect(() => { habitsRef.current = habits; }, [habits]);

  const fetchHabits = useCallback(async () => {
    if (!user) { setHabits([]); setLoading(false); return; }
    try {
      const res = await api.get('/habits');
      const normalized = res.data.map(h => ({ ...h, id: h._id, history: h.history || {} }));
      const order = loadOrder();
      setHabits(applyOrder(normalized, order));
    } catch (err) {
      console.error('Failed to fetch habits', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchHabits(); }, [fetchHabits]);

  // ── Flush offline queue ─────────────────────────────────────────────────
  const flushQueue = useCallback(async () => {
    const queue = getQueue();
    if (!queue.length) return;
    let failed = false;
    for (const item of queue) {
      try {
        if (item.type === 'update') {
          await api.put(`/habits/${item.id}`, item.data);
        } else if (item.type === 'delete') {
          await api.delete(`/habits/${item.id}`);
        } else if (item.type === 'add') {
          await api.post('/habits', item.data);
        }
      } catch {
        failed = true;
      }
    }
    if (!failed) clearQueue();
    // Always re-fetch to sync state after flush
    fetchHabits();
  }, [getQueue, clearQueue, fetchHabits]);

  useEffect(() => { registerFlush(flushQueue); }, [flushQueue, registerFlush]);

  // ── CRUD operations ─────────────────────────────────────────────────────
  const addHabit = async (habitData) => {
    const tempId = `temp_${Date.now()}`;
    const optimistic = { ...habitData, id: tempId, history: habitData.history || {}, streak: 0 };
    setHabits(prev => [optimistic, ...prev]);
    if (!isOnline) {
      enqueue({ type: 'add', data: habitData });
      return;
    }
    try {
      const res = await api.post('/habits', habitData);
      const newHabit = { ...res.data, id: res.data._id, history: res.data.history || {} };
      setHabits(prev => prev.map(h => h.id === tempId ? newHabit : h));
    } catch (err) {
      setHabits(prev => prev.filter(h => h.id !== tempId));
      throw err.response?.data?.message || 'Failed to add habit';
    }
  };

  const updateHabit = async (id, habitData) => {
    setHabits(prev => prev.map(h => h.id === id ? { ...h, ...habitData } : h));
    if (!isOnline) {
      enqueue({ type: 'update', id, data: habitData });
      return;
    }
    try {
      await api.put(`/habits/${id}`, habitData);
    } catch (err) {
      fetchHabits();
      throw err.response?.data?.message || 'Failed to update habit';
    }
  };

  const deleteHabit = async (id) => {
    setHabits(prev => prev.filter(h => h.id !== id));
    if (!isOnline) {
      enqueue({ type: 'delete', id });
      return;
    }
    try {
      await api.delete(`/habits/${id}`);
    } catch (err) {
      fetchHabits();
      throw err.response?.data?.message || 'Failed to delete habit';
    }
  };

  /** Called by the drag-and-drop handler — reorders in state and persists locally */
  const reorderHabits = useCallback((newOrder) => {
    setHabits(newOrder);
    saveOrder(newOrder.map(h => h.id));
  }, []);

  return (
    <HabitContext.Provider value={{
      habits,
      loading,
      addHabit,
      updateHabit,
      deleteHabit,
      reorderHabits,
      refreshHabits: fetchHabits,
    }}>
      {children}
    </HabitContext.Provider>
  );
};
