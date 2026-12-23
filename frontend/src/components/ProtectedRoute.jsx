import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import BackgroundGlow from './BackgroundGlow';
import { motion } from 'framer-motion';

/**
 * Wraps any route that requires authentication.
 * - Authenticated  → renders children
 * - Loading        → full-screen spinner (avoids flash of redirect)
 * - Unauthenticated → redirect to / (landing)
 */
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent flex flex-col items-center justify-center">
        <BackgroundGlow />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-12 h-12 border-2 border-border border-t-foreground rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    // Preserve the intended destination so we can redirect back after login
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  return children;
};

export default ProtectedRoute;
