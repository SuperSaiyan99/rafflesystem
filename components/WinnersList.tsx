import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, ArrowLeft, Users, Star } from 'lucide-react';
import { Button } from './ui/Button';

export const WinnersList: React.FC = () => {
    const { state } = useApp();
    const navigate = useNavigate();
    const [currentIndex, setCurrentIndex] = useState(0);

    // Get all awarded prizes and sort them by latest won (if we had timestamps) or just ordered
    const awardedPrizes = useMemo(() => {
        return [...state.prizes].filter(p => p.isAwarded);
    }, [state.prizes]);

    // Auto-cycle the carousel
    useEffect(() => {
        if (awardedPrizes.length <= 1) return;

        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % awardedPrizes.length);
        }, 5000); // 5 seconds per winner

        return () => clearInterval(interval);
    }, [awardedPrizes.length]);

    // Parse Prize Name for Bulk display
    // Example: "Motorcycle #5" -> { name: "Motorcycle", number: "5" }
    const formatPrize = (fullName: string) => {
        const match = fullName.match(/(.+)\s*#(\d+)$/);
        if (match) {
            return { name: match[1].trim(), number: match[2] };
        }
        return { name: fullName, number: null };
    };

    if (awardedPrizes.length === 0) {
        return (
            <div className="h-screen flex flex-col items-center justify-center p-8 bg-slate-950 text-slate-100">
                <Button variant="ghost" onClick={() => navigate('/prizes')} className="absolute top-8 left-8">
                    <ArrowLeft className="mr-2" /> Back
                </Button>
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-center space-y-6"
                >
                    <div className="w-24 h-24 bg-slate-900 rounded-full flex items-center justify-center mx-auto border border-slate-800 shadow-2xl">
                        <Trophy size={48} className="text-slate-700" />
                    </div>
                    <h1 className="text-4xl font-bold text-slate-500 uppercase tracking-widest">No Winners Yet</h1>
                    <p className="text-slate-600">The Hall of Fame is waiting for its first legend.</p>
                </motion.div>
            </div>
        );
    }

    const currentPrize = awardedPrizes[currentIndex];
    const { name: prizeBaseName, number: prizeNumber } = formatPrize(currentPrize.name);

    return (
        <div className="h-screen w-full bg-slate-950 text-slate-100 overflow-hidden relative flex flex-col">
            {/* Background elements */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-amber-600/10 blur-[150px] rounded-full animate-pulse" />
                <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-blue-600/10 blur-[150px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
            </div>

            {/* Top Bar */}
            <header className="relative z-20 p-8 flex justify-between items-center backdrop-blur-sm bg-slate-950/50 border-b border-slate-800">
                <div className="flex items-center gap-6">
                    <Button variant="ghost" onClick={() => navigate('/prizes')} className="hover:bg-slate-900">
                        <ArrowLeft className="mr-2" /> BACK
                    </Button>
                    <div className="flex flex-col">
                        <h1 className="text-2xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-amber-200 to-amber-500">
                            HALL OF FAME
                        </h1>
                        <p className="text-[10px] text-slate-500 uppercase tracking-[0.3em] font-bold">Live Winner Stream</p>
                    </div>
                </div>

                <div className="flex items-center gap-4 bg-slate-900/80 px-4 py-2 rounded-full border border-slate-700">
                    <Users size={18} className="text-amber-500" />
                    <span className="font-bold text-sm tracking-widest uppercase">
                        {currentIndex + 1} / {awardedPrizes.length}
                    </span>
                </div>
            </header>

            {/* Main Stage */}
            <main className="flex-1 relative z-10 flex items-center justify-center p-12">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentPrize.id}
                        initial={{ opacity: 0, scale: 0.9, y: 30 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 1.1, y: -30 }}
                        transition={{
                            type: "spring",
                            stiffness: 100,
                            damping: 20,
                            duration: 0.8
                        }}
                        className="w-full max-w-6xl"
                    >
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                            {/* Left: Prize Image & Info */}
                            <div className="relative group">
                                <div className="absolute -inset-4 bg-gradient-to-tr from-amber-500/20 to-purple-500/20 rounded-[2.5rem] blur-2xl opacity-50 group-hover:opacity-100 transition duration-1000"></div>
                                <div className="relative bg-slate-900 border border-slate-700 rounded-[2rem] overflow-hidden aspect-square shadow-2xl">
                                    {currentPrize.image ? (
                                        <img
                                            src={currentPrize.image}
                                            alt={currentPrize.name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-slate-900">
                                            <Trophy size={160} className="text-slate-800" />
                                        </div>
                                    )}

                                    {prizeNumber && (
                                        <div className="absolute top-8 right-8 bg-amber-500 text-slate-950 font-black text-4xl w-20 h-20 rounded-2xl flex items-center justify-center shadow-2xl rotate-12 border-4 border-white/20">
                                            #{prizeNumber}
                                        </div>
                                    )}

                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-80" />

                                    <div className="absolute bottom-10 left-10 right-10">
                                        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mb-4 ${currentPrize.category === 'SPECIAL' ? 'bg-purple-600 text-white' : 'bg-amber-600 text-slate-950'}`}>
                                            <Star size={12} fill="currentColor" />
                                            {currentPrize.category} Edition
                                        </div>
                                        <h2 className="text-5xl font-black text-white tracking-tighter drop-shadow-lg uppercase">
                                            {prizeBaseName}
                                        </h2>
                                    </div>
                                </div>
                            </div>

                            {/* Right: Winner Details */}
                            <div className="space-y-12">
                                <div className="space-y-4">
                                    <motion.p
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.3 }}
                                        className="text-amber-500 text-xl font-bold tracking-[0.4em] uppercase"
                                    >
                                        The Winner Is
                                    </motion.p>
                                    <motion.h3
                                        initial={{ opacity: 0, x: -40 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.4 }}
                                        className="text-[7rem] leading-none font-black text-white tracking-tighter drop-shadow-2xl"
                                    >
                                        {currentPrize.winnerName}
                                    </motion.h3>
                                </div>

                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.6 }}
                                    className="flex items-center gap-8"
                                >
                                    <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700 px-8 py-4 rounded-2xl">
                                        <p className="text-slate-400 text-xs uppercase tracking-widest mb-1 font-bold">Batch Year</p>
                                        <p className="text-4xl font-black text-amber-400">{currentPrize.winnerBatch}</p>
                                    </div>
                                    <div className="h-16 w-px bg-slate-800" />
                                    <div className="flex flex-col">
                                        <p className="text-slate-500 text-xs uppercase tracking-widest font-bold">Status</p>
                                        <p className="text-xl font-bold text-green-500 flex items-center gap-2 uppercase">
                                            <Trophy size={20} /> Verified Winner
                                        </p>
                                    </div>
                                </motion.div>
                            </div>
                        </div>
                    </motion.div>
                </AnimatePresence>
            </main>

            {/* Carousel Progress */}
            <footer className="relative z-20 p-8 flex justify-center gap-3">
                {awardedPrizes.map((_, idx) => (
                    <motion.button
                        key={idx}
                        onClick={() => setCurrentIndex(idx)}
                        className={`h-1.5 rounded-full transition-all duration-500 ${idx === currentIndex ? 'w-12 bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 'w-4 bg-slate-800 hover:bg-slate-700'
                            }`}
                    />
                ))}
            </footer>
        </div>
    );
};

