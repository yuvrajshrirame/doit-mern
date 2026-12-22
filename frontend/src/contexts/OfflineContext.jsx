/**
 * OfflineContext
 * 
 * Tracks online/offline state and exposes a mutation queue that:
 *  - Executes mutations immediately when online
 *  - Stores them in localStorage when offline
 *  - Flushes the queue automatically when connectivity is restored
 */
import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';

const OfflineContext = createContext();

export const useOffline = () => useContext(OfflineContext);

const QUEUE_KEY = 'doit_offline_queue';

const loadQueue = () => {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
};

const saveQueue = (q) => {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
};

export const OfflineProvider = ({ children }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(() => loadQueue().length);
  // We store the flush function in a ref so HabitContext can register it
  const flushRef = useRef(null);

  useEffect(() => {
    const goOnline  = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online',  goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online',  goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // When we come back online, flush queued mutations
  useEffect(() => {
    if (isOnline && flushRef.current) {
      flushRef.current();
    }
  }, [isOnline]);

  /** Enqueue a serialisable mutation descriptor */
  const enqueue = useCallback((mutation) => {
    const q = loadQueue();
    q.push({ ...mutation, id: Date.now() + Math.random() });
    saveQueue(q);
    setPendingCount(q.length);
  }, []);

  /** Register the flush function (called by HabitContext) */
  const registerFlush = useCallback((fn) => {
    flushRef.current = fn;
  }, []);

  /** Dequeue all after successful flush */
  const clearQueue = useCallback(() => {
    saveQueue([]);
    setPendingCount(0);
  }, []);

  const getQueue = useCallback(() => loadQueue(), []);

  return (
    <OfflineContext.Provider value={{ isOnline, pendingCount, enqueue, clearQueue, getQueue, registerFlush }}>
      {children}
    </OfflineContext.Provider>
  );
};
