import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import LandingPage from '../components/LandingPage';
import AuthModal from '../components/AuthModal';
import BackgroundGlow from '../components/BackgroundGlow';
import { motion } from 'framer-motion';

/**
 * Route component for "/".
 * - Authenticated users → redirect to /habits immediately.
 * - Unauthenticated     → show LandingPage.
 * - Loading             → spinner (prevents flash of redirect).
 */
const LandingRoute = () => {
  const { user, loading, signInAnonymously } = useAuth();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center">
        <BackgroundGlow />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-12 h-12 border-2 border-border border-t-foreground rounded-full"
        />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/habits" replace />;
  }

  const handleGuestLogin = async () => {
    try { await signInAnonymously(); } catch (e) { console.error(e); }
  };

  return (
    <>
      <BackgroundGlow />
      <LandingPage
        onGuestLogin={handleGuestLogin}
        onAuthOpen={() => setIsAuthModalOpen(true)}
      />
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
    </>
  );
};

export default LandingRoute;
