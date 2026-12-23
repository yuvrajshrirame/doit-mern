import React from 'react';
import { motion } from 'framer-motion';
import { useHabits } from '../contexts/HabitContext';
import StatsView from '../components/StatsView';

const StatsPage = () => {
  const { habits } = useHabits();

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.35 }}
    >
      <StatsView habits={habits} />
    </motion.div>
  );
};

export default StatsPage;
