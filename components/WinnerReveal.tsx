import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import confetti from 'canvas-confetti';
import { Button } from './ui/Button';
import { useNavigate } from 'react-router-dom';
import { Trophy } from 'lucide-react';

export const WinnerReveal: React.FC = () => {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const winner = state.participants.find(p => p.id === state.selectedWinnerId);
  const prize = state.prizes.find(p => p.id === state.currentPrizeId);

  // #26: If no winner is in state (e.g. user navigated here via browser back after
  // a round reset), redirect to prizes instead of rendering blank.
  useEffect(() => {
    if (!winner) {
      navigate('/prizes', { replace: true });
    }
  }, [winner, navigate]);

  useEffect(() => {
    // #19: Track RAF id so loop can be cancelled on unmount
    const duration = 5 * 1000;
    const end = Date.now() + duration;
    let rafId: number;

    const frame = () => {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#fbbf24', '#ffffff', '#f59e0b']
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#fbbf24', '#ffffff', '#f59e0b']
      });

      if (Date.now() < end) {
        rafId = requestAnimationFrame(frame);
      }
    };
    rafId = requestAnimationFrame(frame);

    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleNextRound = () => {
    dispatch({ type: 'RESET_ROUND' });
    navigate('/prizes');
  };

  // Render nothing while the redirect effect fires
  if (!winner) return null;

  return (
    <div className="flex flex-col items-center justify-center h-full w-full relative z-10 min-h-screen py-20">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", bounce: 0.5 }}
        className="text-center space-y-8 max-w-4xl"
      >
        <h2 className="text-4xl font-bold text-amber-500 uppercase tracking-widest">Congratulations</h2>

        <div className="relative">
          <div className="absolute -inset-10 bg-gradient-to-r from-amber-600 to-yellow-600 opacity-20 blur-3xl rounded-full"></div>
          <h1 className="relative text-8xl md:text-9xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-300 filter drop-shadow-lg break-words">
            {winner.name}
          </h1>
        </div>

        <div className="text-4xl text-amber-400 font-bold bg-white/10 inline-block px-8 py-2 rounded-full border border-amber-500/30">
          Batch {winner.batch}
        </div>

        {prize && (
          <div className="mt-8 p-6 bg-slate-800/50 backdrop-blur rounded-xl max-w-md mx-auto border border-slate-700">
            <div className="text-slate-400 text-sm uppercase tracking-wider mb-2">Prize Won</div>
            <div className="text-2xl font-bold flex flex-col items-center gap-4">
              {prize.name}
              {prize.image ? (
                <img src={prize.image} alt="prize" className="h-40 object-contain rounded-lg border border-slate-600" />
              ) : (
                <Trophy className="w-16 h-16 text-amber-500" />
              )}
            </div>
          </div>
        )}

        <div className="pt-12">
          <Button size="xl" onClick={handleNextRound}>
            Back to Prizes
          </Button>
        </div>
      </motion.div>
    </div>
  );
};
