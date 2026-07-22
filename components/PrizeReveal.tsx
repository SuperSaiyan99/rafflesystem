import React from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { Prize } from '../types';
import { X, Trophy } from 'lucide-react';
import { Button } from './ui/Button';

interface PrizeRevealProps {
  prize: Prize;
  onClose: () => void;
}

export const PrizeReveal: React.FC<PrizeRevealProps> = ({ prize, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <motion.div
        initial={{ scale: 0.5, opacity: 0, rotateX: 90 }}
        animate={{ scale: 1, opacity: 1, rotateX: 0 }}
        exit={{ scale: 0.5, opacity: 0 }}
        className="relative bg-slate-900 border border-amber-500/50 rounded-2xl max-w-4xl w-full p-8 shadow-[0_0_50px_rgba(245,158,11,0.3)] flex flex-col items-center"
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-2 rounded-full hover:bg-white/10 transition"
        >
          <X size={32} />
        </button>

        <div className="mb-6 bg-amber-500/20 p-4 rounded-full">
           <Trophy size={64} className="text-amber-500" />
        </div>

        <h3 className="text-2xl text-amber-400 font-bold uppercase tracking-widest mb-2">Grand Prize</h3>
        <h2 className="text-5xl md:text-7xl font-bold text-center text-white mb-8 bg-clip-text text-transparent bg-gradient-to-b from-white to-amber-100">
          {prize.name}
        </h2>

        {prize.image && (
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="w-full max-h-[50vh] overflow-hidden rounded-xl border-2 border-slate-700 mb-8 flex justify-center bg-black/50"
          >
            <img src={prize.image} alt={prize.name} className="object-contain h-full w-full max-h-[400px]" />
          </motion.div>
        )}

        <Button size="xl" onClick={onClose} className="min-w-[200px] animate-bounce">
          SPIN FOR THIS PRIZE
        </Button>
      </motion.div>
    </div>
  );
};
