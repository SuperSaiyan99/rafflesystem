import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { SlotMachine } from './SlotMachine';
import { Button } from './ui/Button';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Trophy, ChevronRight, AlertTriangle, Info, FastForward, Sparkles, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { WinnerModal } from './WinnerModal';
import { getEligibleCandidates, getParticipantWinCount } from '../utils/eligibility';

export const SpinPage: React.FC = () => {
    const { state, dispatch } = useApp();
    const navigate = useNavigate();
    const [isSpinning, setIsSpinning] = useState(false);
    const [isSkipped, setIsSkipped] = useState(false);

    // Flow step: BATCH first (if category requires batch selection), then NAME
    const [step, setStep] = useState<'BATCH' | 'NAME'>('BATCH');
    const [showWinnerModal, setShowWinnerModal] = useState(false);

    // Prevent double-confirm
    const [isConfirming, setIsConfirming] = useState(false);
    const [confirmError, setConfirmError] = useState<string | null>(null);

    const [targetBatch, setTargetBatch] = useState<string>('');
    const [targetName, setTargetName] = useState<string>('');
    const [targetWinnerId, setTargetWinnerId] = useState<string>('');

    const currentPrize = state.prizes.find(p => p.id === state.currentPrizeId);
    const category = currentPrize?.category || state.categories.find(c => c.id === currentPrize?.categoryId);
    const isDirectSpin = Boolean(category?.skipBatchStep);

    // Redirect if no prize selected; skip batch step for direct spin categories
    useEffect(() => {
        if (!state.currentPrizeId) {
            navigate('/prizes');
        } else if (isDirectSpin) {
            setStep('NAME');
        }
    }, [state.currentPrizeId, isDirectSpin, navigate]);

    // Eligible candidates evaluated against Category repeatType and Draw Cycle
    const candidates = useMemo(() => {
        return getEligibleCandidates(
            state.participants,
            state.prizes,
            currentPrize,
            state.repeatMode,
            state.currentCycle
        );
    }, [state.participants, state.prizes, currentPrize, state.repeatMode, state.currentCycle]);

    const batches = useMemo(() => {
        return Array.from(new Set(candidates.map(p => p.batch))).sort();
    }, [candidates]);

    // Stable memoized arrays for SlotMachine
    const batchSlotItems = useMemo(
        () => batches,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [batches.join(',')]
    );

    const nameSlotItems = useMemo(() => {
        if (isDirectSpin) {
            return candidates.map(p => p.name);
        }
        return candidates.filter(p => p.batch === targetBatch).map(p => p.name);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isDirectSpin, candidates.map(p => p.id).join(','), targetBatch]);

    // Spacebar shortcut to skip animation when spinning
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space' && isSpinning) {
                e.preventDefault();
                setIsSkipped(true);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isSpinning]);

    // --- Spin Handlers ---

    const handleSpinBatch = () => {
        if (batches.length === 0) return;
        setIsSkipped(false);
        setIsSpinning(true);
        const randomBatch = batches[Math.floor(Math.random() * batches.length)];
        setTargetBatch(randomBatch);
        setTargetName('');
        setTargetWinnerId('');
    };

    const handleSpinName = () => {
        const nameCandidates = isDirectSpin
            ? candidates
            : candidates.filter(p => p.batch === targetBatch);

        if (nameCandidates.length === 0) {
            alert('No eligible alumni found for this selection!');
            return;
        }
        setIsSkipped(false);
        setIsSpinning(true);
        const picked = nameCandidates[Math.floor(Math.random() * nameCandidates.length)];
        setTargetName(picked.name);
        setTargetWinnerId(picked.id);
        if (isDirectSpin && picked.batch) {
            setTargetBatch(picked.batch);
        }
    };

    const handleSkip = () => {
        setIsSkipped(true);
    };

    const handleSpinEnd = () => {
        setIsSpinning(false);
        setIsSkipped(false);
    };

    // Reroll clears the result so SPIN button reappears cleanly
    const handleRerollBatch = () => {
        setIsSkipped(false);
        setTargetBatch('');
        setTargetName('');
        setTargetWinnerId('');
    };

    const handleRerollName = () => {
        setIsSkipped(false);
        setTargetName('');
        setTargetWinnerId('');
    };

    // Confirm winner with cycle information
    const confirmWinner = async () => {
        if (isConfirming || !targetWinnerId || !currentPrize) return;
        setIsConfirming(true);
        setConfirmError(null);
        try {
            await dispatch({
                type: 'SET_WINNER',
                payload: { winnerId: targetWinnerId, cycle: state.currentCycle }
            });
            setShowWinnerModal(true);
        } catch (err: any) {
            setConfirmError(err?.message || 'Failed to confirm winner. Please try again.');
        } finally {
            setIsConfirming(false);
        }
    };

    const handleNextRound = () => {
        dispatch({ type: 'RESET_ROUND' });
        navigate('/prizes');
    };

    const handleStartNextCycle = async () => {
        await dispatch({ type: 'START_NEXT_CYCLE' });
    };

    if (!currentPrize) return null;

    const winner = state.participants.find(p => p.id === targetWinnerId);
    const winCount = winner ? getParticipantWinCount(winner.id, state.prizes) + 1 : 1;

    // Guard: Pool exhausted for current cycle
    if (candidates.length === 0) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-8 relative">
                <Button variant="ghost" onClick={() => navigate('/prizes')} className="absolute top-8 left-8">
                    <ArrowLeft className="mr-2" /> Back to Prizes
                </Button>

                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-slate-900 border border-amber-500/50 rounded-2xl p-10 max-w-lg w-full text-center space-y-6 shadow-2xl shadow-amber-900/40 backdrop-blur-md"
                >
                    <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto border border-amber-500/40">
                        <Sparkles className="w-10 h-10 text-amber-400" />
                    </div>

                    <div className="space-y-2">
                        <div className="text-xs font-bold text-amber-400 uppercase tracking-widest">
                            Cycle {state.currentCycle} Winner Pool Complete
                        </div>
                        <h2 className="text-3xl font-black text-white">All Eligible Alumni Have Won!</h2>
                        <p className="text-sm text-slate-300">
                            Every registered alumnus in this tier has received a prize in Cycle {state.currentCycle}. Unawarded prizes still remain in your prize pool.
                        </p>
                    </div>

                    <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 text-left text-xs text-slate-400 space-y-1">
                        <div className="flex justify-between">
                            <span>Playing for prize:</span>
                            <span className="font-bold text-white">{currentPrize.name}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Prize Category:</span>
                            <span className="font-bold text-amber-400">{category?.name || currentPrize.categoryName || 'Major Prize'}</span>
                        </div>
                    </div>

                    <div className="space-y-3 pt-2">
                        <Button
                            size="xl"
                            variant="primary"
                            className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black shadow-xl"
                            onClick={handleStartNextCycle}
                        >
                            <Sparkles className="mr-2 w-5 h-5" /> Start Second Chance (Cycle {state.currentCycle + 1})
                        </Button>
                        <Button variant="ghost" size="sm" className="w-full text-slate-400" onClick={() => navigate('/prizes')}>
                            Return to Prize Selection
                        </Button>
                    </div>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col items-center relative pt-20 pb-8 overflow-hidden">
            {/* Top Bar */}
            <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start z-10">
                <Button variant="ghost" onClick={() => navigate('/prizes')} disabled={isSpinning}>
                    <ArrowLeft className="mr-2" /> Change Prize
                </Button>

                {state.eventLogo && (
                    <div className="opacity-50">
                        <img src={state.eventLogo} alt="Logo" className="h-16 object-contain" />
                    </div>
                )}
            </div>

            {/* Current Prize Indicator */}
            <motion.div
                initial={{ y: -50 }}
                animate={{ y: 0 }}
                className="mb-4 bg-slate-900/80 border border-amber-500/30 px-8 py-4 rounded-full backdrop-blur-md shadow-lg flex items-center gap-6"
            >
                <div
                    className="p-3 rounded-full flex items-center justify-center text-slate-950 font-black"
                    style={{ backgroundColor: category?.badgeColor || '#f59e0b' }}
                >
                    <Trophy size={24} />
                </div>
                <div>
                    <div className="flex items-center gap-2">
                        <span className="text-slate-400 text-xs uppercase tracking-wider">Playing For Prize</span>
                        <span
                            className="text-[10px] font-black text-slate-950 px-2 py-0.5 rounded-full uppercase"
                            style={{ backgroundColor: category?.badgeColor || '#f59e0b' }}
                        >
                            {category?.name || currentPrize.categoryName || 'Major Prize'}
                        </span>
                    </div>
                    <div className="text-2xl font-bold text-white flex items-center gap-3 mt-0.5">
                        {currentPrize.name}
                        {currentPrize.image && (
                            <img src={currentPrize.image} className="w-10 h-10 rounded border border-slate-600 object-cover" />
                        )}
                    </div>
                </div>
            </motion.div>

            {/* Second Chance Cycle Active Badge */}
            {state.currentCycle > 1 && (
                <div className="flex items-center gap-2 bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 border border-amber-500/50 text-amber-300 px-5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider shadow-lg mb-3">
                    <Star size={14} fill="currentColor" /> Second Chance &bull; Cycle {state.currentCycle} Active ({candidates.length} Eligible Alumni)
                </div>
            )}

            {/* Category Policy Notice */}
            <div className="flex items-center gap-2 text-slate-300 bg-slate-900/60 border border-slate-700 px-5 py-1.5 rounded-full text-xs mb-4 font-medium">
                <Info size={14} className="text-amber-400" />
                {category?.repeatType === 'UNLIMITED' && 'Unlimited Draws: All alumni eligible regardless of prior wins.'}
                {category?.repeatType === 'ONCE_PER_CYCLE' && '1x Per Cycle: Winners in this cycle disqualified until next Second Chance cycle.'}
                {(!category || category.repeatType === 'ONCE_PER_EVENT') && '1x Per Event: Winning this prize permanently concludes eligibility for this tier.'}
            </div>

            {/* Error feedback */}
            {confirmError && (
                <div className="flex items-center gap-2 text-red-300 bg-red-900/30 border border-red-700/50 px-5 py-2 rounded-full text-sm mb-4">
                    <AlertTriangle size={14} />
                    {confirmError}
                </div>
            )}

            {/* Main Spin Area */}
            <div className="flex-1 w-full max-w-6xl flex flex-col items-center justify-center gap-8 px-4">

                {step === 'BATCH' && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="flex flex-col items-center gap-8 w-full"
                    >
                        <h2 className="text-4xl text-amber-100 font-light uppercase tracking-[0.2em]">Select Batch Year</h2>

                        <SlotMachine
                            items={batchSlotItems}
                            targetItem={targetBatch}
                            isSpinning={isSpinning}
                            isSkipped={isSkipped}
                            onSpinEnd={handleSpinEnd}
                            label="Winning Alumni Batch"
                            width="w-[550px] max-w-lg"
                            height="h-[360px]"
                            fontSize="text-8xl"
                        />

                        <div className="flex gap-4 min-h-[80px] items-center">
                            {!isSpinning && !targetBatch && (
                                <Button size="xl" onClick={handleSpinBatch}>SPIN BATCH</Button>
                            )}

                            {isSpinning && (
                                <Button
                                    size="lg"
                                    variant="secondary"
                                    className="bg-amber-500/20 text-amber-300 border border-amber-500/50 hover:bg-amber-500/30 shadow-lg animate-pulse px-6"
                                    onClick={handleSkip}
                                >
                                    <FastForward className="mr-2 w-5 h-5" /> Skip Animation
                                </Button>
                            )}

                            {!isSpinning && targetBatch && (
                                <>
                                    <Button variant="secondary" onClick={handleRerollBatch}>
                                        <RefreshCw className="mr-2" /> Reroll Batch
                                    </Button>
                                    <Button size="lg" onClick={() => setStep('NAME')}>
                                        Confirm Batch <ChevronRight />
                                    </Button>
                                </>
                            )}
                        </div>
                    </motion.div>
                )}

                {step === 'NAME' && (
                    <motion.div
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex flex-col items-center gap-8 w-full"
                    >
                        {!isDirectSpin && (
                            <div className="text-center mb-4">
                                <div className="text-slate-500 uppercase tracking-widest text-sm mb-2">Selected Batch</div>
                                <div className="text-7xl font-bold text-amber-500">Batch {targetBatch}</div>
                            </div>
                        )}

                        <SlotMachine
                            items={nameSlotItems}
                            targetItem={targetName}
                            isSpinning={isSpinning}
                            isSkipped={isSkipped}
                            onSpinEnd={handleSpinEnd}
                            label="The Winning Alumnus Is"
                            width="w-[800px] max-w-full"
                            height="h-[360px]"
                            fontSize="text-6xl md:text-7xl"
                        />

                        <div className="flex gap-4 min-h-[80px] items-center">
                            {!isSpinning && !targetName && (
                                <Button size="xl" onClick={handleSpinName}>SPIN WINNER</Button>
                            )}

                            {isSpinning && (
                                <Button
                                    size="lg"
                                    variant="secondary"
                                    className="bg-amber-500/20 text-amber-300 border border-amber-500/50 hover:bg-amber-500/30 shadow-lg animate-pulse px-6"
                                    onClick={handleSkip}
                                >
                                    <FastForward className="mr-2 w-5 h-5" /> Skip Animation
                                </Button>
                            )}

                            {!isSpinning && targetName && (
                                <>
                                    <Button variant="secondary" onClick={handleRerollName}>
                                        <RefreshCw className="mr-2" /> Reroll
                                    </Button>
                                    <Button
                                        size="xl"
                                        variant="primary"
                                        className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold disabled:opacity-60 disabled:cursor-not-allowed"
                                        onClick={confirmWinner}
                                        disabled={isConfirming}
                                    >
                                        <Trophy className="mr-2" />
                                        {isConfirming ? 'Confirming...' : 'Confirm Winner'}
                                    </Button>
                                </>
                            )}
                        </div>

                        {!isSpinning && !targetName && !isDirectSpin && (
                            <Button variant="ghost" size="sm" onClick={() => setStep('BATCH')} className="mt-8 text-slate-500">
                                <ArrowLeft size={16} className="mr-1" /> Back to Batch Selection
                            </Button>
                        )}
                    </motion.div>
                )}

            </div>

            {/* Winner Modal */}
            <AnimatePresence>
                {showWinnerModal && winner && (
                    <WinnerModal
                        winner={winner}
                        prize={currentPrize}
                        winCount={winCount}
                        cycle={state.currentCycle}
                        onClose={() => setShowWinnerModal(false)}
                        onNextRound={handleNextRound}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};
