import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';

import AppLayout      from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import LandingRoute   from './pages/LandingRoute';
import HabitsPage     from './pages/HabitsPage';
import StatsPage      from './pages/StatsPage';
import NotFoundPage   from './pages/NotFoundPage';

function App() {
  return (
    <AnimatePresence mode="wait">
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingRoute />} />

        {/* Protected — share the AppLayout shell */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/habits" element={<HabitsPage />} />
          <Route path="/stats"  element={<StatsPage />} />
          {/* Convenience redirect — /dashboard → /habits */}
          <Route path="/dashboard" element={<Navigate to="/habits" replace />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AnimatePresence>
  );
}

export default App;
