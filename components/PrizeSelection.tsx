import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Trophy, ArrowLeft, Star, Sparkles, Gift, Crown, Award } from 'lucide-react';
import { Button } from './ui/Button';
import { Prize, Category } from '../types';

export const PrizeSelection: React.FC = () => {
    const { state, dispatch } = useApp();
    const navigate = useNavigate();

    const availablePrizes = useMemo(() => state.prizes.filter(p => !p.isAwarded), [state.prizes]);
    const awardedPrizes = useMemo(() => state.prizes.filter(p => p.isAwarded), [state.prizes]);

    const handleSelectPrize = async (prizeId: string) => {
        try {
            await dispatch({ type: 'RESET_ROUND' });
            await dispatch({ type: 'SET_CURRENT_PRIZE', payload: prizeId });
            navigate('/spin');
        } catch (error) {
            console.error('Error during prize selection transition:', error);
            navigate('/spin');
        }
    };

    // Helper to render icon
    const renderCategoryIcon = (iconName?: string) => {
        switch (iconName) {
            case 'Star': return <Star size={18} />;
            case 'Sparkles': return <Sparkles size={18} />;
            case 'Gift': return <Gift size={18} />;
            case 'Crown': return <Crown size={18} />;
            case 'Award': return <Award size={18} />;
            default: return <Trophy size={18} />;
        }
    };

    // Group unawarded prizes by category
    const groupedPrizes = useMemo(() => {
        const groups: { category: Category | null; categoryName: string; prizes: Prize[] }[] = [];

        // First add registered categories in order
        for (const cat of state.categories) {
            const prizesInCat = availablePrizes.filter(p => p.categoryId === cat.id);
            if (prizesInCat.length > 0) {
                groups.push({
                    category: cat,
                    categoryName: cat.name,
                    prizes: prizesInCat
                });
            }
        }

        // Catch uncategorized prizes
        const uncategorized = availablePrizes.filter(
            p => !p.categoryId || !state.categories.some(c => c.id === p.categoryId)
        );
        if (uncategorized.length > 0) {
            groups.push({
                category: null,
                categoryName: 'General Alumni Prizes',
                prizes: uncategorized
            });
        }

        return groups;
    }, [state.categories, availablePrizes]);

    const renderPrizeCard = (prize: Prize, idx: number, badgeColor?: string) => (
        <motion.div
            key={prize.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.05 }}
            whileHover={{ scale: 1.03, borderColor: badgeColor || '#f59e0b' }}
            onClick={() => handleSelectPrize(prize.id)}
            className="bg-slate-800/60 backdrop-blur-sm border border-slate-700 rounded-2xl overflow-hidden cursor-pointer group shadow-xl hover:shadow-amber-900/20 transition-all flex flex-col"
        >
            <div className="h-48 w-full bg-slate-950 overflow-hidden relative flex items-center justify-center">
                {prize.image ? (
                    <img
                        src={prize.image}
                        alt={prize.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-700">
                        <Trophy size={48} />
                    </div>
                )}

                {/* Category Pill */}
                <div
                    className="absolute top-3 right-3 text-slate-950 text-[10px] font-black uppercase px-2.5 py-1 rounded-full shadow-lg z-20"
                    style={{ backgroundColor: badgeColor || '#f59e0b' }}
                >
                    {prize.category?.name || prize.categoryName || 'Major Prize'}
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-70"></div>
                <div className="absolute bottom-4 left-4 right-4 text-center">
                    <h3 className="text-xl font-bold text-white group-hover:text-amber-400 transition-colors truncate">
                        {prize.name}
                    </h3>
                </div>
            </div>
        </motion.div>
    );

    return (
        <div className="min-h-screen p-8 flex flex-col items-center relative z-10">
            {/* Top Navigation */}
            <div className="absolute top-8 left-8 flex gap-4">
                <Button variant="ghost" onClick={() => navigate('/')}>
                    <ArrowLeft className="mr-2" /> Back to Home
                </Button>
                <Button variant="secondary" onClick={() => navigate('/winners')}>
                    Winners List
                </Button>
            </div>

            {/* Header */}
            <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="text-center mb-10 mt-12"
            >
                <h1 className="text-6xl font-black bg-clip-text text-transparent bg-gradient-to-b from-amber-200 to-amber-600 mb-2">
                    PRIZE POOL
                </h1>
                <p className="text-slate-400 text-base uppercase tracking-[0.3em] font-medium">
                    Grand Alumni Draw Catalog ({availablePrizes.length} Remaining)
                </p>
            </motion.div>

            <div className="w-full max-w-6xl space-y-12">
                {/* Notice if no participants */}
                {state.participants.length === 0 && (
                    <div className="bg-amber-900/20 border border-amber-700/50 rounded-xl p-5 flex items-start gap-3 text-amber-300">
                        <span className="text-xl mt-0.5">⚠</span>
                        <div>
                            <p className="font-semibold">No alumni registered</p>
                            <p className="text-sm text-amber-400/80 mt-1">
                                Go to <button onClick={() => navigate('/admin')} className="underline hover:text-amber-200">Admin Panel</button> to upload alumni before spinning.
                            </p>
                        </div>
                    </div>
                )}

                {/* Active Cycle Banner if Cycle > 1 */}
                {state.currentCycle > 1 && (
                    <div className="bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-500/50 rounded-xl p-4 flex items-center justify-between text-amber-300 text-sm">
                        <div className="flex items-center gap-2 font-bold">
                            <span className="text-lg">⭐</span>
                            Second Chance &bull; Cycle {state.currentCycle} Active
                        </div>
                        <span className="text-xs text-amber-400/80">
                            Eligible alumni have been re-entered for remaining surplus prizes
                        </span>
                    </div>
                )}

                {/* Dynamic Category Sections */}
                {groupedPrizes.map((group, groupIdx) => {
                    const cat = group.category;
                    const badgeColor = cat?.badgeColor || '#f59e0b';

                    return (
                        <section key={cat?.id || `group-${groupIdx}`} className="space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                                <div className="flex items-center gap-3">
                                    <div
                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-950 font-bold"
                                        style={{ backgroundColor: badgeColor }}
                                    >
                                        {renderCategoryIcon(cat?.icon)}
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                                            {group.categoryName}
                                        </h2>
                                        {cat?.description && (
                                            <p className="text-xs text-slate-400 mt-0.5">{cat.description}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 text-xs">
                                    <span className="bg-slate-800 text-slate-300 border border-slate-700 px-3 py-1 rounded-full font-mono">
                                        {cat?.repeatType === 'UNLIMITED'
                                            ? '🔄 Unlimited Draws'
                                            : cat?.repeatType === 'ONCE_PER_CYCLE'
                                            ? '🔁 1x Per Cycle'
                                            : '🔒 1x Per Event'}
                                    </span>
                                    <span className="bg-slate-800 text-amber-400 border border-slate-700 font-bold px-3 py-1 rounded-full">
                                        {group.prizes.length} Available
                                    </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                                {group.prizes.map((p, i) => renderPrizeCard(p, i, badgeColor))}
                            </div>
                        </section>
                    );
                })}

                {/* Empty State */}
                {availablePrizes.length === 0 && (
                    <div className="col-span-full text-center py-20 bg-slate-800/30 rounded-2xl border border-dashed border-slate-700">
                        <Trophy className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                        <h3 className="text-2xl font-bold text-slate-300">All Prizes Have Been Awarded!</h3>
                        <p className="text-sm text-slate-500 mt-1">
                            Check out the Hall of Fame in the Winners List or add more prizes in the Admin Panel.
                        </p>
                    </div>
                )}
            </div>

            {/* Awarded Prizes (Dimmed Showcase) */}
            {awardedPrizes.length > 0 && (
                <div className="mt-20 max-w-6xl w-full">
                    <h2 className="text-xl font-bold text-slate-500 mb-4 border-b border-slate-800 pb-2">
                        Already Awarded ({awardedPrizes.length})
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 opacity-50 grayscale hover:grayscale-0 transition-all">
                        {awardedPrizes.map((prize) => (
                            <div key={prize.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex gap-3 items-center">
                                {prize.image ? (
                                    <img src={prize.image} alt={prize.name} className="w-12 h-12 rounded-lg object-cover" />
                                ) : (
                                    <div className="w-12 h-12 bg-slate-800 rounded-lg flex items-center justify-center text-slate-600">
                                        <Trophy size={16} />
                                    </div>
                                )}
                                <div className="flex flex-col min-w-0">
                                    <span className="font-bold text-sm text-slate-300 truncate line-through">{prize.name}</span>
                                    {prize.winnerName && (
                                        <span className="text-xs text-amber-400 font-medium truncate">
                                            Won by {prize.winnerName} (Batch {prize.winnerBatch})
                                        </span>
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
