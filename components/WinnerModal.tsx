import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Button } from './ui/Button';
import { Trophy, Star, Sparkles } from 'lucide-react';
import { Participant, Prize } from '../types';

interface WinnerModalProps {
    winner: Participant;
    prize: Prize;
    onClose: () => void;
    onNextRound: () => void;
    winCount?: number;
    cycle?: number;
}

export const WinnerModal: React.FC<WinnerModalProps> = ({
    winner,
    prize,
    onClose,
    onNextRound,
    winCount = 1,
    cycle = 1
}) => {

    useEffect(() => {
        const duration = 5 * 1000;
        const end = Date.now() + duration;
        let rafId: number;

        const frame = () => {
            confetti({
                particleCount: 5,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: ['#fbbf24', '#ffffff', '#f59e0b'],
                zIndex: 9999
            });
            confetti({
                particleCount: 5,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: ['#fbbf24', '#ffffff', '#f59e0b'],
                zIndex: 9999
            });

            if (Date.now() < end) {
                rafId = requestAnimationFrame(frame);
            }
        };
        rafId = requestAnimationFrame(frame);

        return () => cancelAnimationFrame(rafId);
    }, []);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal Content */}
            <motion.div
                initial={{ scale: 0.5, opacity: 0, y: 50 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.5, opacity: 0, y: 50 }}
                transition={{ type: "spring", bounce: 0.5 }}
                className="relative z-60 bg-slate-900 border-2 border-amber-500/50 rounded-2xl p-10 md:p-12 max-w-4xl w-full shadow-2xl shadow-amber-900/50 flex flex-col items-center text-center overflow-hidden"
            >
                {/* Background Glow */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full bg-gradient-to-b from-amber-500/10 to-transparent pointer-events-none" />

                <div className="relative z-10 space-y-6">
                    {/* Header with Multi-Win / Second Chance Badge */}
                    <div className="flex flex-col items-center gap-2">
                        <h2 className="text-4xl md:text-5xl font-bold text-amber-500 uppercase tracking-[0.2em] animate-pulse">
                            Congratulations
                        </h2>

                        {winCount > 1 && (
                            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 px-4 py-1.5 rounded-full font-black text-xs md:text-sm tracking-wider uppercase shadow-lg shadow-amber-500/30 animate-bounce">
                                <Sparkles size={16} />
                                ⭐ {winCount}x Winner &bull; Cycle {cycle} Champion
                            </div>
                        )}

                        {winCount === 1 && cycle > 1 && (
                            <div className="inline-flex items-center gap-1.5 bg-blue-900/50 text-blue-300 border border-blue-600/40 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                                <Star size={12} fill="currentColor" /> Second Chance Winner (Cycle {cycle})
                            </div>
                        )}
                    </div>

                    <div className="py-4 space-y-3">
                        <h1 className="text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-300 drop-shadow-[0_0_15px_rgba(251,191,36,0.3)]">
                            {winner.name}
                        </h1>
                        <div className="flex flex-wrap items-center justify-center gap-3">
                            <div className="text-2xl md:text-3xl text-amber-400 font-bold bg-amber-900/30 inline-block px-8 py-1.5 rounded-full border border-amber-500/30">
                                Batch {winner.batch}
                            </div>
                            {winner.ticketNumber && (
                                <div className="text-lg text-slate-300 font-mono bg-slate-800/80 px-4 py-1.5 rounded-full border border-slate-700">
                                    Ticket: <span className="text-amber-400 font-bold">{winner.ticketNumber}</span>
                                </div>
                            )}
                            {winner.department && (
                                <div className="text-lg text-slate-300 bg-slate-800/80 px-4 py-1.5 rounded-full border border-slate-700">
                                    {winner.department}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700 flex items-center justify-center gap-6 max-w-xl mx-auto">
                        {prize.image ? (
                            <img src={prize.image} alt={prize.name} className="h-24 w-24 object-cover rounded-lg border border-slate-600" />
                        ) : (
                            <div className="h-24 w-24 bg-slate-800 rounded-lg flex items-center justify-center border border-slate-700">
                                <Trophy className="text-amber-500 w-10 h-10" />
                            </div>
                        )}
                        <div className="text-left">
                            <div className="text-slate-400 text-sm uppercase tracking-wider">Has Won The</div>
                            <div className="text-2xl font-bold text-white">{prize.name}</div>
                        </div>
                    </div>

                    <div className="flex gap-4 justify-center pt-6">
                        <Button variant="ghost" onClick={onClose}>
                            Close
                        </Button>
                        <Button size="xl" onClick={onNextRound}>
                            Back to Prizes <Trophy className="ml-2 w-5 h-5" />
                        </Button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};
