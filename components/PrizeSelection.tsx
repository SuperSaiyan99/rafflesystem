import React from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Trophy, ArrowLeft } from 'lucide-react';
import { Button } from './ui/Button';

export const PrizeSelection: React.FC = () => {
    const { state, dispatch } = useApp();
    const navigate = useNavigate();

    // Filter available prizes
    const availablePrizes = state.prizes.filter(p => !p.isAwarded);
    const normalPrizes = availablePrizes.filter(p => p.category === 'NORMAL');
    const specialPrizes = availablePrizes.filter(p => p.category === 'SPECIAL');
    const awardedPrizes = state.prizes.filter(p => p.isAwarded);

    const handleSelectPrize = async (prizeId: string) => {
        // Reset round state first to clear previous winner/batch
        await dispatch({ type: 'RESET_ROUND' });
        // Then set the new prize
        await dispatch({ type: 'SET_CURRENT_PRIZE', payload: prizeId });
        navigate('/spin');
    };

    const renderPrizeCard = (prize: any, idx: number) => (
        <motion.div
            key={prize.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1 }}
            whileHover={{ scale: 1.03, borderColor: '#f59e0b' }}
            onClick={() => handleSelectPrize(prize.id)}
            className="bg-slate-800/50 backdrop-blur-sm border border-slate-600 rounded-xl overflow-hidden cursor-pointer group shadow-lg hover:shadow-amber-900/20 transition-all"
        >
            <div className={`h-48 w-full ${prize.category === 'SPECIAL' ? 'bg-indigo-950/30' : 'bg-slate-900'} overflow-hidden relative`}>
                {prize.image ? (
                    <img src={prize.image} alt={prize.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-800 text-slate-600">
                        <Trophy size={48} />
                    </div>
                )}

                {prize.category === 'SPECIAL' && (
                    <div className="absolute top-2 right-2 bg-purple-600 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-lg z-20 pulse">
                        SPECIAL EDITION
                    </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent opacity-60"></div>
                <div className="absolute bottom-4 left-4 right-4 text-center">
                    <h3 className="text-xl font-bold text-white group-hover:text-amber-400 transition-colors truncate">{prize.name}</h3>
                </div>
            </div>
        </motion.div>
    );

    return (
        <div className="min-h-screen p-8 flex flex-col items-center relative z-10">

            <div className="absolute top-8 left-8 flex gap-4">
                <Button variant="ghost" onClick={() => navigate('/')}>
                    <ArrowLeft className="mr-2" /> Back to Home
                </Button>
                <Button variant="secondary" onClick={() => navigate('/winners')}>
                    Winners List
                </Button>
            </div>

            <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="text-center mb-12 mt-12"
            >
                <h1 className="text-6xl font-black bg-clip-text text-transparent bg-gradient-to-b from-amber-200 to-amber-600 mb-2">
                    PRIZE POOL
                </h1>
                <p className="text-slate-400 text-lg uppercase tracking-[0.3em]">Choose Your Destiny</p>
            </motion.div>

            <div className="w-full max-w-6xl space-y-12">

                {specialPrizes.length > 0 && (
                    <section>
                        <h2 className="text-2xl font-bold text-purple-400 mb-6 flex items-center gap-3">
                            <div className="h-2 w-2 rounded-full bg-purple-500 animate-ping" />
                            Special Prizes (Everyone Eligible)
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {specialPrizes.map((p, i) => renderPrizeCard(p, i))}
                        </div>
                    </section>
                )}

                {normalPrizes.length > 0 && (
                    <section>
                        <h2 className="text-2xl font-bold text-amber-500 mb-6 flex items-center gap-3">
                            <div className="h-2 w-2 rounded-full bg-amber-500" />
                            Normal Prizes
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {normalPrizes.map((p, i) => renderPrizeCard(p, i))}
                        </div>
                    </section>
                )}

                {availablePrizes.length === 0 && (
                    <div className="col-span-full text-center py-20 bg-slate-800/30 rounded-xl border border-dashed border-slate-700">
                        <Trophy className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                        <h3 className="text-xl text-slate-400">No more prizes available</h3>
                        <p className="text-sm text-slate-500">Congrats to all the winners!</p>
                    </div>
                )}
            </div>

            {/* Awarded Prizes (Dimmed) */}
            {awardedPrizes.length > 0 && (
                <div className="mt-16">
                    <h2 className="text-2xl font-bold text-slate-500 mb-6 border-b border-slate-700 pb-2">Already Awarded</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 opacity-50 grayscale hover:grayscale-0 transition-all">
                        {awardedPrizes.map((prize) => (
                            <div key={prize.id} className="bg-slate-900 border border-slate-800 rounded-lg p-3 flex gap-3 items-center">
                                {prize.image ? (
                                    <img src={prize.image} alt={prize.name} className="w-12 h-12 rounded object-cover" />
                                ) : (
                                    <div className="w-12 h-12 bg-slate-800 rounded flex items-center justify-center"><Trophy size={16} /></div>
                                )}
                                <div className="flex flex-col">
                                    <span className="font-medium text-slate-400 line-through">{prize.name}</span>
                                    {prize.winnerName && (
                                        <span className="text-xs text-slate-500">Won by {prize.winnerName}</span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
