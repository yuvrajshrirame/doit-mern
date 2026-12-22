import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileJson, FileText, X, CheckCircle, AlertCircle } from 'lucide-react';
import { parseImportFile } from '../utils/importExport';
import { cn } from '../lib/utils';

/**
 * ImportModal
 * Props: isOpen, onClose, onImport(habits[])
 */
const ImportModal = ({ isOpen, onClose, onImport }) => {
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success'|'error'|'preview', message, habits }
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);

  const reset = () => { setStatus(null); setLoading(false); };

  const handleClose = () => { reset(); onClose(); };

  const processFile = async (file) => {
    setLoading(true);
    setStatus(null);
    const { habits, error } = await parseImportFile(file);
    setLoading(false);
    if (error) {
      setStatus({ type: 'error', message: error });
    } else if (habits.length === 0) {
      setStatus({ type: 'error', message: 'No habits found in the file.' });
    } else {
      setStatus({ type: 'preview', habits, message: `Found ${habits.length} habit${habits.length !== 1 ? 's' : ''} to import.` });
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const confirmImport = async () => {
    if (!status?.habits) return;
    setLoading(true);
    try {
      await onImport(status.habits);
      setStatus({ type: 'success', message: `Imported ${status.habits.length} habits successfully!` });
    } catch (err) {
      setStatus({ type: 'error', message: String(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-[500] p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0"
            style={{ background: 'rgba(2,6,23,0.65)', backdropFilter: 'blur(12px)' }}
            onClick={handleClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ type: 'spring', bounce: 0.18, duration: 0.4 }}
            className="relative z-10 w-full max-w-md rounded-2xl overflow-hidden bg-[rgba(255,255,255,0.92)] dark:bg-[rgba(10,16,40,0.95)] backdrop-blur-[20px] border border-[rgba(200,210,230,0.5)] dark:border-white/10 shadow-[0_25px_80px_rgba(0,0,0,0.2)] text-[#0f172a] dark:text-slate-100"
          >
            {/* Title bar */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/8 dark:border-white/8">
              <div className="flex items-center gap-2">
                <Upload size={15} className="text-foreground/60" />
                <span className="text-sm font-semibold">Import Habits</span>
              </div>
              <button onClick={handleClose} className="p-1 rounded-lg hover:bg-foreground/10 text-foreground/40 hover:text-foreground transition-colors">
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Drop zone */}
              {status?.type !== 'success' && (
                <div
                  onDragOver={e => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                  onClick={() => fileRef.current?.click()}
                  className={cn(
                    'flex flex-col items-center gap-3 p-8 rounded-xl border-2 border-dashed cursor-pointer transition-all',
                    dragging ? 'border-sky-500/50 bg-sky-500/5' : 'border-border hover:border-foreground/30 hover:bg-foreground/3'
                  )}
                >
                  <div className="flex gap-3">
                    <FileJson size={28} className="text-foreground/40" />
                    <FileText size={28} className="text-foreground/40" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold text-foreground/70">Drop a file here or click to browse</p>
                    <p className="text-xs text-foreground/40 mt-1">Supports .json and .csv exports from doit</p>
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".json,.csv"
                    className="hidden"
                    onChange={e => { if (e.target.files[0]) processFile(e.target.files[0]); e.target.value = ''; }}
                  />
                </div>
              )}

              {/* Status feedback */}
              {loading && (
                <div className="flex items-center gap-2 text-sm text-foreground/60">
                  <div className="w-4 h-4 border-2 border-sky-500/30 border-t-sky-500 rounded-full animate-spin" />
                  Processing…
                </div>
              )}

              {status?.type === 'error' && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-sm">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>{status.message}</span>
                </div>
              )}

              {status?.type === 'preview' && (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-600 dark:text-sky-400 text-sm">
                    <CheckCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{status.message}</span>
                  </div>
                  <div className="max-h-36 overflow-y-auto custom-scrollbar space-y-1.5 rounded-xl p-2 bg-foreground/5">
                    {status.habits.map((h, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-foreground/70">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                        <span className="font-medium truncate">{h.title}</span>
                        <span className="text-foreground/40 shrink-0">{h.category}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button onClick={reset} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium text-foreground/70 hover:bg-foreground/5 transition-colors">
                      Cancel
                    </button>
                    <button
                      onClick={confirmImport}
                      disabled={loading}
                      className="flex-1 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-sm font-semibold transition-colors disabled:opacity-50"
                    >
                      Import All
                    </button>
                  </div>
                </div>
              )}

              {status?.type === 'success' && (
                <div className="flex flex-col items-center gap-4 py-6">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/15 flex items-center justify-center">
                    <CheckCircle size={28} className="text-emerald-500" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">{status.message}</p>
                  <button onClick={handleClose} className="px-6 py-2.5 rounded-xl bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity">
                    Done
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ImportModal;
