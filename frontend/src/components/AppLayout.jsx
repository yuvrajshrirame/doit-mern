import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, LogOut, Moon, Sun, BookOpen, Command, Download, Upload
} from 'lucide-react';

import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useHabits } from '../contexts/HabitContext';
import { cn } from '../lib/utils';
import { exportJSON, exportCSV } from '../utils/importExport';

import BackgroundGlow from './BackgroundGlow';
import OfflineBanner from './OfflineBanner';
import CommandPalette from './CommandPalette';
import EditProfileModal from './EditProfileModal';
import AuthModal from './AuthModal';
import ImportModal from './ImportModal';

/**
 * AppLayout
 *
 * Shared shell for all authenticated pages.
 * Renders the nav, global modals and the <Outlet /> for page content.
 * Page-specific state (habit operations, timers, etc.) lives in the pages.
 */
const AppLayout = () => {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const { habits } = useHabits();
  const navigate  = useNavigate();
  const location  = useLocation();

  const isOnHabits = location.pathname === '/habits';
  const isOnStats  = location.pathname === '/stats';

  // ── Global modal state ──────────────────────────────────────────────────
  const [isUserMenuOpen,     setIsUserMenuOpen]     = useState(false);
  const [isExportMenuOpen,   setIsExportMenuOpen]   = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isEditProfileOpen,  setIsEditProfileOpen]  = useState(false);
  const [isAuthModalOpen,    setIsAuthModalOpen]    = useState(false);
  const [isImportModalOpen,  setIsImportModalOpen]  = useState(false);

  const userButtonRef   = useRef(null);
  const exportButtonRef = useRef(null);
  const [userMenuPos,   setUserMenuPos]   = useState({ top: 0, right: 0 });
  const [exportMenuPos, setExportMenuPos] = useState({ top: 0, right: 0 });

  // ── Global keyboard shortcuts ───────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(p => !p);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // ── Export / import ─────────────────────────────────────────────────────
  const handleExport = useCallback((format) => {
    if (format === 'json') exportJSON(habits);
    else exportCSV(habits);
  }, [habits]);

  const handleImport = useCallback(async (parsedHabits) => {
    // Delegated to HabitContext via addHabit — imported in ImportModal
  }, []);

  const handleSignOut = () => { logout(); setIsUserMenuOpen(false); navigate('/'); };

  return (
    <div className="min-h-screen bg-transparent text-foreground font-sans selection:bg-foreground/20 transition-colors duration-500 pb-20">
      <BackgroundGlow />
      <OfflineBanner />

      {/* ── Global modals ── */}
      <EditProfileModal isOpen={isEditProfileOpen} onClose={() => setIsEditProfileOpen(false)} user={user} />
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImport}
      />
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        habits={habits}
        view={isOnStats ? 'stats' : 'dashboard'}
        onSetView={(v) => navigate(v === 'stats' ? '/stats' : '/habits')}
        onToggleHabit={() => {}}   // wired inside HabitsPage via context
        onStartTimer={() => {}}    // wired inside HabitsPage via context
        onNewHabit={() => navigate('/habits?new=1')}
        onExport={handleExport}
        onImportClick={() => setIsImportModalOpen(true)}
      />

      {/* ── Nav ── */}
      <nav className="sticky top-0 z-40 border-b border-white/20 dark:border-white/10 transition-colors bg-[rgba(255,255,255,0.15)] dark:bg-transparent backdrop-blur-[40px] backdrop-saturate-[1.8]">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-2">

          {/* Logo */}
          <button onClick={() => navigate('/habits')} className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg overflow-hidden shadow-lg border border-border flex items-center justify-center bg-foreground/5 dark:bg-transparent">
              <img src="/logo.png" alt="doit logo" className="w-5 h-5 object-contain drop-shadow-md" />
            </div>
            <span className="text-xl font-bold tracking-tight hidden sm:block">doit</span>
          </button>

          {/* Nav tabs */}
          <div className="flex items-center gap-1 bg-background/50 p-1 rounded-xl border border-border">
            <button
              onClick={() => navigate('/habits')}
              className={cn('px-4 py-1.5 rounded-lg text-sm font-semibold transition-all',
                isOnHabits ? 'bg-white dark:bg-slate-700 text-foreground shadow-sm' : 'text-foreground/60 hover:text-foreground'
              )}
            >
              Habits
            </button>
            <button
              onClick={() => navigate('/stats')}
              className={cn('px-4 py-1.5 rounded-lg text-sm font-semibold transition-all',
                isOnStats ? 'bg-white dark:bg-slate-700 text-foreground shadow-sm' : 'text-foreground/60 hover:text-foreground'
              )}
            >
              Stats
            </button>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">

            {/* Command palette hint */}
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-foreground/50 hover:text-foreground border border-border hover:bg-foreground/5 transition-all"
              title="Open command palette"
            >
              <Command size={12} />
              <span className="font-mono">K</span>
            </button>

            {/* Export / Import */}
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
            <button
              onClick={toggleTheme}
              className="w-9 h-9 rounded-full border border-border flex items-center justify-center text-foreground/70 hover:text-foreground hover:bg-foreground/5 transition-colors"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* User menu */}
            <button
              ref={userButtonRef}
              onClick={() => {
                const r = userButtonRef.current?.getBoundingClientRect();
                if (r) setUserMenuPos({ top: r.bottom + 8, right: window.innerWidth - r.right });
                setIsUserMenuOpen(p => !p);
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center text-foreground/70 hover:text-foreground transition-colors bg-[rgba(255,255,255,0.2)] dark:bg-slate-800/40 backdrop-blur-[20px] border border-[rgba(255,255,255,0.35)] dark:border-white/10"
            >
              <User size={18} />
            </button>
          </div>
        </div>
      </nav>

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
                {[
                  { label: 'Export JSON', icon: Download, action: () => { handleExport('json'); setIsExportMenuOpen(false); } },
                  { label: 'Export CSV',  icon: Download, action: () => { handleExport('csv');  setIsExportMenuOpen(false); } },
                ].map(item => (
                  <button key={item.label} onClick={item.action}
                    className="w-full text-left px-4 py-2.5 text-sm text-foreground hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-3 font-medium transition-colors"
                  >
                    <item.icon size={15} /> {item.label}
                  </button>
                ))}
                <div className="h-px mx-3 my-1 bg-black/10 dark:bg-white/10" />
                <button
                  onClick={() => { setIsImportModalOpen(true); setIsExportMenuOpen(false); }}
                  className="w-full text-left px-4 py-2.5 text-sm text-foreground hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-3 font-medium transition-colors"
                >
                  <Upload size={15} /> Import…
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}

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
                style={{ position: 'fixed', top: userMenuPos.top, right: userMenuPos.right, zIndex: 999 }}
                className="w-60 rounded-2xl py-2 overflow-hidden bg-[rgba(255,255,255,0.6)] dark:bg-[rgba(15,23,42,0.85)] backdrop-blur-[40px] border border-[rgba(255,255,255,0.5)] dark:border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.15)]"
              >
                <div className="px-4 py-3 border-b border-black/10 dark:border-white/10 mb-1">
                  <div className="font-semibold text-foreground truncate text-sm">
                    {user?.isAnonymous ? 'Guest Account' : user?.displayName || 'User'}
                  </div>
                  <div className="text-xs text-foreground/50 truncate mt-0.5">
                    {user?.isAnonymous ? 'Local Storage Only' : user?.email}
                  </div>
                </div>
                <div className="flex flex-col px-1">
                  {!user?.isAnonymous && (
                    <button onClick={() => { setIsEditProfileOpen(true); setIsUserMenuOpen(false); }}
                      className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-3 font-medium transition-colors rounded-xl">
                      <User size={15} /> Edit Profile
                    </button>
                  )}
                  {user?.isAnonymous && (
                    <button onClick={() => { setIsAuthModalOpen(true); setIsUserMenuOpen(false); }}
                      className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-3 font-medium transition-colors rounded-xl">
                      <User size={15} /> Link Account
                    </button>
                  )}
                  <a href="https://docs.uraj.dev/doit-mern" target="_blank" rel="noreferrer"
                    className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-3 font-medium transition-colors rounded-xl">
                    <BookOpen size={15} /> Documentation
                  </a>
                  <button onClick={handleSignOut}
                    className="w-full text-left px-3 py-2 text-sm text-red-500 hover:bg-red-500/10 flex items-center gap-3 font-medium transition-colors rounded-xl">
                    <LogOut size={15} /> {user?.isAnonymous ? 'Leave Guest Mode' : 'Sign Out'}
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* ── Page content ── */}
      <main className="max-w-4xl mx-auto px-4 py-10">
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;
