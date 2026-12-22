import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WifiOff, CloudUpload } from 'lucide-react';
import { useOffline } from '../contexts/OfflineContext';

const OfflineBanner = () => {
  const { isOnline, pendingCount } = useOffline();
  const show = !isOnline || pendingCount > 0;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: -48, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -48, opacity: 0 }}
          transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
          className="fixed top-16 left-0 right-0 z-30 flex justify-center pointer-events-none"
        >
          <div className={`flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-semibold shadow-lg pointer-events-auto mx-4
            ${!isOnline
              ? 'bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400'
              : 'bg-sky-500/15 border border-sky-500/30 text-sky-600 dark:text-sky-400'
            }`}
          >
            {!isOnline ? (
              <>
                <WifiOff size={12} />
                <span>You're offline — changes will sync when you reconnect</span>
              </>
            ) : (
              <>
                <CloudUpload size={12} className="animate-bounce" />
                <span>Syncing {pendingCount} offline change{pendingCount !== 1 ? 's' : ''}…</span>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OfflineBanner;
