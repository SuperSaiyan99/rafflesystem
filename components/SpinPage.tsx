import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { SlotMachine } from './SlotMachine';
import { Button } from './ui/Button';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Trophy, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { WinnerModal } from './WinnerModal'; // Import Modal

export const SpinPage: React.FC = () => {
    const { state, dispatch } = useApp();
    const navigate = useNavigate();
    const [isSpinning, setIsSpinning] = useState(false);

    // Local state for the game flow within this page
    // steps: 'BATCH' | 'NAME'
    const [step, setStep] = useState<'BATCH' | 'NAME'>('BATCH');
    const [showWinnerModal, setShowWinnerModal] = useState(false); // Modal State

    const [targetBatch, setTargetBatch] = useState<string>('');
    const [targetName, setTargetName] = useState<string>('');

    const currentPrize = state.prizes.find(p => p.id === state.currentPrizeId);

    // Redirect if no prize selected
    useEffect(() => {
        if (!state.currentPrizeId) {
            navigate('/prizes');
        } else if (currentPrize?.category === 'SPECIAL') {
            setStep('NAME');
        }
    }, [state.currentPrizeId, currentPrize?.category, navigate]);

    // Data Sources
    const candidates = state.participants.filter(p =>
        currentPrize?.category === 'SPECIAL' || !p.hasWon
    );

    const batches = Array.from(new Set(candidates.map(p => p.batch))).sort();

    // Batch Spin Logic
    const handleSpinBatch = () => {
        if (batches.length === 0) return;
        setIsSpinning(true);
        const randomBatch = batches[Math.floor(Math.random() * batches.length)];
        setTargetBatch(randomBatch);
        setTargetName(''); // Clear name if batch changes
    };

    // Name Spin Logic
    const handleSpinName = () => {
        const nameCandidates = currentPrize?.category === 'SPECIAL'
            ? candidates
            : candidates.filter(p => p.batch === targetBatch);

        if (nameCandidates.length === 0) {
            alert("No eligible participants found!");
            return;
        }
        setIsSpinning(true);
        const winner = nameCandidates[Math.floor(Math.random() * nameCandidates.length)];
        setTargetName(winner.name);
        if (currentPrize?.category === 'SPECIAL' && winner.batch) {
            setTargetBatch(winner.batch); // Record the batch for display/storage
        }
    };

    const handleSpinEnd = () => {
        setIsSpinning(false);
    };

    const confirmWinner = () => {
        const winner = state.participants.find(p =>
            p.name === targetName &&
            (currentPrize?.category === 'SPECIAL' ? true : p.batch === targetBatch)
        );
        if (winner && currentPrize) {
            dispatch({ type: 'SET_WINNER', payload: winner.id });
            setShowWinnerModal(true); // Show Modal instead of navigating
        }
    };

    const handleNextRound = () => {
        dispatch({ type: 'RESET_ROUND' });
        navigate('/prizes');
    };

    if (!currentPrize) return null;

    const winner = state.participants.find(p => p.name === targetName && p.batch === targetBatch);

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
                className="mb-12 bg-slate-900/80 border border-amber-500/30 px-8 py-4 rounded-full backdrop-blur-md shadow-lg flex items-center gap-6"
            >
                <div className="bg-amber-500/20 p-3 rounded-full">
                    <Trophy className="text-amber-500 w-8 h-8" />
                </div>
                <div>
                    <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Playing For Prize</div>
                    <div className="text-2xl font-bold text-white flex items-center gap-3">
                        {currentPrize.name}
                        {currentPrize.image && <img src={currentPrize.image} className="w-10 h-10 rounded border border-slate-600 object-cover" />}
                    </div>
                </div>
            </motion.div>

            {/* Main Spin Area */}
            <div className="flex-1 w-full max-w-6xl flex flex-col items-center justify-center gap-8 px-4">

                {step === 'BATCH' && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="flex flex-col items-center gap-8 w-full"
                    >
                        <h2 className="text-4xl text-amber-100 font-light uppercase tracking-[0.2em]">Select Batch</h2>

                        <SlotMachine
                            items={batches}
                            targetItem={targetBatch}
                            isSpinning={isSpinning}
                            onSpinEnd={handleSpinEnd}
                            label="Winning Batch"
                            width="w-[550px] max-w-lg"
                            height="h-[360px]"
                            fontSize="text-8xl"
                        />

                        <div className="flex gap-4 min-h-[80px] items-center">
                            {!isSpinning && !targetBatch && (
                                <Button size="xl" onClick={handleSpinBatch}>SPIN BATCH</Button>
                            )}

                            {!isSpinning && targetBatch && (
                                <>
                                    <Button variant="secondary" onClick={() => { setTargetBatch(''); handleSpinBatch(); }}>
                                        <RefreshCw className="mr-2" /> Reroll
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
                        {currentPrize?.category !== 'SPECIAL' && (
                            <div className="text-center mb-4">
                                <div className="text-slate-500 uppercase tracking-widest text-sm mb-2">Selected Batch</div>
                                <div className="text-7xl font-bold text-amber-500">{targetBatch}</div>
                            </div>
                        )}

                        <SlotMachine
                            items={currentPrize?.category === 'SPECIAL'
                                ? candidates.map(p => p.name)
                                : state.participants.filter(p => p.batch === targetBatch).map(p => p.name)
                            }
                            targetItem={targetName}
                            isSpinning={isSpinning}
                            onSpinEnd={handleSpinEnd}
                            label="The Winner Is"
                            width="w-[800px] max-w-full"
                            height="h-[360px]"
                            fontSize="text-6xl md:text-7xl"
                        />

                        <div className="flex gap-4 min-h-[80px] items-center">
                            {!isSpinning && !targetName && (
                                <Button size="xl" onClick={handleSpinName}>SPIN WINNER</Button>
                            )}

                            {!isSpinning && targetName && (
                                <>
                                    <Button variant="secondary" onClick={() => { setTargetName(''); handleSpinName(); }}>
                                        <RefreshCw className="mr-2" /> Reroll
                                    </Button>
                                    <Button size="xl" variant="primary" className="bg-amber-500 hover:bg-amber-600 text-slate-900" onClick={confirmWinner}>
                                        <Trophy className="mr-2" /> Confirm Winner
                                    </Button>
                                </>
                            )}
                        </div>

                        {!isSpinning && !targetName && currentPrize?.category !== 'SPECIAL' && (
                            <Button variant="ghost" size="sm" onClick={() => setStep('BATCH')} className="mt-8 text-slate-500">
                                <ArrowLeft size={16} className="mr-1" /> Back to Batch Selection
                            </Button>
                        )}
                    </motion.div>
                )}

            </div>

            {/* Modal Portal */}
            <AnimatePresence>
                {showWinnerModal && winner && (
                    <WinnerModal
                        winner={winner}
                        prize={currentPrize}
                        onClose={() => setShowWinnerModal(false)}
                        onNextRound={handleNextRound}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};
