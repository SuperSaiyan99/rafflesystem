import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Trophy,
    ArrowLeft,
    Star,
    Search,
    Table as TableIcon,
    Tv,
    X,
    CheckCircle2,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    Award,
    Sparkles,
    Eye,
    Download
} from 'lucide-react';
import { Button } from './ui/Button';
import { getParticipantWinCount, getParticipantPrizes } from '../utils/eligibility';
import { exportWinnersToCsv } from '../utils/exportCsv';
import { Prize } from '../types';

export const WinnersList: React.FC = () => {
    const { state } = useApp();
    const navigate = useNavigate();

    // View mode: 'table' for searchable audit records, 'carousel' for stage showcase
    const [viewMode, setViewMode] = useState<'table' | 'carousel'>('table');

    // Carousel state
    const [currentIndex, setCurrentIndex] = useState(0);

    // Search and filter state
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
    const [cycleFilter, setCycleFilter] = useState<number | 'ALL'>('ALL');
    const [sortField, setSortField] = useState<'name' | 'batch' | 'prize' | 'cycle'>('prize');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

    // Selected winner for dispute lookup modal
    const [selectedWinnerId, setSelectedWinnerId] = useState<string | null>(null);

    // Pagination state
    const [page, setPage] = useState(1);
    const PAGE_SIZE = 12;

    // Get all awarded prizes
    const awardedPrizes = useMemo(() => {
        return state.prizes.filter(p => p.isAwarded);
    }, [state.prizes]);

    // Available cycles in awarded prizes
    const availableCycles = useMemo(() => {
        const cycles = new Set<number>(awardedPrizes.map(p => p.cycle || 1));
        return Array.from(cycles).sort((a, b) => a - b);
    }, [awardedPrizes]);

    // Auto-cycle the carousel when in carousel mode
    useEffect(() => {
        if (viewMode !== 'carousel' || awardedPrizes.length <= 1) return;

        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % awardedPrizes.length);
        }, 5000);

        return () => clearInterval(interval);
    }, [viewMode, awardedPrizes.length]);

    // Reset pagination when search query or filter changes
    useEffect(() => {
        setPage(1);
    }, [searchQuery, categoryFilter, cycleFilter]);

    // Filtered and sorted winners list
    const filteredWinners = useMemo(() => {
        return awardedPrizes.filter((prize) => {
            // Category filter
            if (categoryFilter !== 'ALL') {
                if (prize.categoryId !== categoryFilter && prize.categoryName !== categoryFilter) {
                    return false;
                }
            }

            // Cycle filter
            if (cycleFilter !== 'ALL' && (prize.cycle || 1) !== cycleFilter) {
                return false;
            }

            // Search query filter (matches winner name, batch, prize name, or prize ID)
            if (searchQuery.trim()) {
                const query = searchQuery.toLowerCase();
                const nameMatch = (prize.winnerName || '').toLowerCase().includes(query);
                const batchMatch = (prize.winnerBatch || '').toLowerCase().includes(query);
                const prizeMatch = (prize.name || '').toLowerCase().includes(query);
                const idMatch = prize.id.toLowerCase().includes(query);
                const winnerIdMatch = (prize.winnerId || '').toLowerCase().includes(query);
                return nameMatch || batchMatch || prizeMatch || idMatch || winnerIdMatch;
            }

            return true;
        }).sort((a, b) => {
            if (sortField === 'cycle') {
                const cycleA = a.cycle || 1;
                const cycleB = b.cycle || 1;
                return sortOrder === 'asc' ? cycleA - cycleB : cycleB - cycleA;
            }

            let valA = '';
            let valB = '';

            if (sortField === 'name') {
                valA = a.winnerName || '';
                valB = b.winnerName || '';
            } else if (sortField === 'batch') {
                valA = a.winnerBatch || '';
                valB = b.winnerBatch || '';
            } else {
                valA = a.name || '';
                valB = b.name || '';
            }

            const cmp = valA.localeCompare(valB, undefined, { numeric: true });
            return sortOrder === 'asc' ? cmp : -cmp;
        });
    }, [awardedPrizes, searchQuery, categoryFilter, cycleFilter, sortField, sortOrder]);

    const totalPages = Math.max(1, Math.ceil(filteredWinners.length / PAGE_SIZE));
    const paginatedWinners = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE;
        return filteredWinners.slice(start, start + PAGE_SIZE);
    }, [filteredWinners, page]);

    const handleSort = (field: 'name' | 'batch' | 'prize' | 'cycle') => {
        if (sortField === field) {
            setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortOrder('asc');
        }
    };

    // Dispute details for selected winner
    const disputeWinnerParticipant = selectedWinnerId
        ? state.participants.find(p => p.id === selectedWinnerId)
        : null;
    const disputeWinnerPrizes: Prize[] = selectedWinnerId
        ? getParticipantPrizes(selectedWinnerId, state.prizes)
        : [];

    if (awardedPrizes.length === 0) {
        return (
            <div className="h-screen flex flex-col items-center justify-center p-8 bg-slate-950 text-slate-100 relative">
                <Button variant="ghost" onClick={() => navigate('/prizes')} className="absolute top-8 left-8">
                    <ArrowLeft className="mr-2" /> Back to Prizes
                </Button>
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-center space-y-6 max-w-md"
                >
                    <div className="w-24 h-24 bg-slate-900 rounded-full flex items-center justify-center mx-auto border border-slate-800 shadow-2xl">
                        <Trophy size={48} className="text-slate-700" />
                    </div>
                    <h1 className="text-4xl font-bold text-slate-400 uppercase tracking-widest">No Winners Yet</h1>
                    <p className="text-slate-500">
                        Once prizes are spun and confirmed, all winner records, ticket verifications, and dispute tools will appear here.
                    </p>
                    <Button size="lg" onClick={() => navigate('/prizes')}>
                        Go to Prize Pool
                    </Button>
                </motion.div>
            </div>
        );
    }

    const currentPrize = awardedPrizes[currentIndex] || awardedPrizes[0];
    const currentPrizeCat = state.categories.find(c => c.id === currentPrize.categoryId);

    return (
        <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col relative overflow-x-hidden">
            {/* Background elements */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-amber-600/10 blur-[150px] rounded-full animate-pulse" />
                <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-blue-600/10 blur-[150px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
            </div>

            {/* Top Bar Header */}
            <header className="relative z-20 px-8 py-5 flex flex-wrap justify-between items-center gap-4 backdrop-blur-md bg-slate-950/70 border-b border-slate-800">
                <div className="flex items-center gap-5">
                    <Button variant="ghost" onClick={() => navigate('/prizes')} className="hover:bg-slate-900">
                        <ArrowLeft className="mr-2" /> Back
                    </Button>
                    <div>
                        <h1 className="text-2xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-amber-200 to-amber-500 flex items-center gap-2">
                            <Award className="text-amber-500 w-6 h-6" />
                            HALL OF FAME & AUDIT LEDGER
                        </h1>
                        <p className="text-[11px] text-slate-400 uppercase tracking-[0.2em] font-medium">
                            {awardedPrizes.length} Total Win{awardedPrizes.length !== 1 ? 's' : ''} Awarded Across {availableCycles.length} Cycle{availableCycles.length !== 1 ? 's' : ''}
                        </p>
                    </div>
                </div>

                {/* Right controls: CSV Export and View Toggle */}
                <div className="flex items-center gap-3">
                    <Button variant="secondary" size="sm" onClick={() => exportWinnersToCsv(state.prizes, state.participants)}>
                        <Download size={14} className="mr-1.5" /> Export CSV Report
                    </Button>

                    <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 p-1 rounded-xl">
                        <button
                            onClick={() => setViewMode('table')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                                viewMode === 'table'
                                    ? 'bg-amber-500 text-slate-950 shadow-md'
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                            }`}
                        >
                            <TableIcon size={16} /> Table & Search
                        </button>
                        <button
                            onClick={() => setViewMode('carousel')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                                viewMode === 'carousel'
                                    ? 'bg-amber-500 text-slate-950 shadow-md'
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                            }`}
                        >
                            <Tv size={16} /> Spotlight Stream
                        </button>
                    </div>
                </div>
            </header>

            {/* --- TABLE VIEW --- */}
            {viewMode === 'table' && (
                <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-6 md:p-8 space-y-6">
                    {/* Search & Filter Controls */}
                    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 backdrop-blur-md flex flex-wrap gap-4 items-center justify-between shadow-xl">
                        {/* Search Input */}
                        <div className="relative flex-1 min-w-[260px]">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Search winner name, batch year, prize title, ID..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all font-medium"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>

                        {/* Dynamic Category Filter Pills */}
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold mr-1">
                                Category:
                            </span>
                            <button
                                onClick={() => setCategoryFilter('ALL')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wider ${
                                    categoryFilter === 'ALL'
                                        ? 'bg-amber-500 text-slate-950 shadow-amber-900/50 shadow'
                                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
                                }`}
                            >
                                All
                            </button>
                            {state.categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    onClick={() => setCategoryFilter(cat.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wider ${
                                        categoryFilter === cat.id
                                            ? 'text-slate-950 font-black shadow'
                                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
                                    }`}
                                    style={categoryFilter === cat.id ? { backgroundColor: cat.badgeColor || '#f59e0b' } : {}}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>

                        {/* Cycle Filter */}
                        {availableCycles.length > 1 && (
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold mr-1">
                                    Cycle:
                                </span>
                                <button
                                    onClick={() => setCycleFilter('ALL')}
                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                        cycleFilter === 'ALL'
                                            ? 'bg-amber-500 text-slate-950 font-black'
                                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
                                    }`}
                                >
                                    All
                                </button>
                                {availableCycles.map((c) => (
                                    <button
                                        key={c}
                                        onClick={() => setCycleFilter(c)}
                                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                            cycleFilter === c
                                                ? 'bg-amber-500 text-slate-950 font-black'
                                                : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
                                        }`}
                                    >
                                        C{c}
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Results Count */}
                        <div className="text-xs text-slate-400 font-mono">
                            Showing <span className="text-amber-400 font-bold">{filteredWinners.length}</span> of {awardedPrizes.length}
                        </div>
                    </div>

                    {/* Winners Table */}
                    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm border-collapse">
                                <thead>
                                    <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase text-xs tracking-wider">
                                        <th className="p-4 text-center w-14">#</th>
                                        <th
                                            className="p-4 cursor-pointer hover:text-amber-400 transition-colors select-none"
                                            onClick={() => handleSort('prize')}
                                        >
                                            <div className="flex items-center gap-1.5">
                                                Prize <ArrowUpDown size={12} />
                                            </div>
                                        </th>
                                        <th
                                            className="p-4 cursor-pointer hover:text-amber-400 transition-colors select-none"
                                            onClick={() => handleSort('name')}
                                        >
                                            <div className="flex items-center gap-1.5">
                                                Winning Alumnus <ArrowUpDown size={12} />
                                            </div>
                                        </th>
                                        <th
                                            className="p-4 cursor-pointer hover:text-amber-400 transition-colors select-none"
                                            onClick={() => handleSort('batch')}
                                        >
                                            <div className="flex items-center gap-1.5">
                                                Batch <ArrowUpDown size={12} />
                                            </div>
                                        </th>
                                        <th
                                            className="p-4 text-center cursor-pointer hover:text-amber-400 transition-colors select-none"
                                            onClick={() => handleSort('cycle')}
                                        >
                                            <div className="flex items-center justify-center gap-1.5">
                                                Cycle <ArrowUpDown size={12} />
                                            </div>
                                        </th>
                                        <th className="p-4 text-center">Category</th>
                                        <th className="p-4 text-right">Verification / Dispute</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60">
                                    {paginatedWinners.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="p-12 text-center text-slate-500">
                                                <Trophy className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                                                <p className="text-base font-semibold text-slate-400">
                                                    No winners found matching &quot;{searchQuery}&quot;
                                                </p>
                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    className="mt-4"
                                                    onClick={() => { setSearchQuery(''); setCategoryFilter('ALL'); setCycleFilter('ALL'); }}
                                                >
                                                    Reset Filter
                                                </Button>
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedWinners.map((prize, idx) => {
                                            const globalIndex = (page - 1) * PAGE_SIZE + idx + 1;
                                            const totalWinsForPerson = prize.winnerId
                                                ? getParticipantWinCount(prize.winnerId, state.prizes)
                                                : 1;
                                            const cat = state.categories.find(c => c.id === prize.categoryId);

                                            return (
                                                <tr
                                                    key={prize.id}
                                                    className="hover:bg-slate-800/40 transition-colors group"
                                                >
                                                    {/* Index */}
                                                    <td className="p-4 text-center font-mono text-slate-500 font-medium">
                                                        {globalIndex}
                                                    </td>

                                                    {/* Prize Info */}
                                                    <td className="p-4">
                                                        <div className="flex items-center gap-3">
                                                            {prize.image ? (
                                                                <img
                                                                    src={prize.image}
                                                                    alt={prize.name}
                                                                    className="w-11 h-11 rounded-lg object-cover bg-slate-800 border border-slate-700 flex-shrink-0"
                                                                />
                                                            ) : (
                                                                <div className="w-11 h-11 bg-slate-800 rounded-lg border border-slate-700 flex items-center justify-center text-amber-500 flex-shrink-0">
                                                                    <Trophy size={18} />
                                                                </div>
                                                            )}
                                                            <div>
                                                                <div className="font-bold text-white group-hover:text-amber-400 transition-colors">
                                                                    {prize.name}
                                                                </div>
                                                                <div className="text-[10px] font-mono text-slate-500">
                                                                    Prize ID: {prize.id.substring(0, 8)}...
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    {/* Winner Name & Multi-win Pill */}
                                                    <td className="p-4">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="font-bold text-base text-amber-300">
                                                                {prize.winnerName || 'Unknown'}
                                                            </span>
                                                            {totalWinsForPerson > 1 && (
                                                                <span className="inline-flex items-center gap-1 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full shadow">
                                                                    <Sparkles size={10} /> {totalWinsForPerson}x Winner
                                                                </span>
                                                            )}
                                                        </div>
                                                        {prize.winnerId && (
                                                            <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                                                                ID: {prize.winnerId.substring(0, 8)}...
                                                            </div>
                                                        )}
                                                    </td>

                                                    {/* Batch Year */}
                                                    <td className="p-4">
                                                        <span className="inline-block bg-amber-950/40 text-amber-400 font-bold px-3 py-1 rounded-full text-xs border border-amber-600/30">
                                                            Batch {prize.winnerBatch || 'N/A'}
                                                        </span>
                                                    </td>

                                                    {/* Cycle */}
                                                    <td className="p-4 text-center">
                                                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                                            (prize.cycle || 1) > 1
                                                                ? 'bg-blue-950/50 text-blue-300 border border-blue-600/40'
                                                                : 'bg-slate-800 text-slate-400 border border-slate-700'
                                                        }`}>
                                                            Cycle {prize.cycle || 1}
                                                        </span>
                                                    </td>

                                                    {/* Category */}
                                                    <td className="p-4 text-center">
                                                        <span
                                                            className="inline-block px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-slate-950"
                                                            style={{ backgroundColor: cat?.badgeColor || '#f59e0b' }}
                                                        >
                                                            {cat?.name || prize.categoryName || 'Major Prize'}
                                                        </span>
                                                    </td>

                                                    {/* Status / Verification */}
                                                    <td className="p-4 text-right">
                                                        <div className="inline-flex items-center gap-2">
                                                            <div className="inline-flex items-center gap-1.5 text-xs text-green-400 font-semibold bg-green-950/30 px-3 py-1 rounded-full border border-green-700/40">
                                                                <CheckCircle2 size={13} />
                                                                Verified Win
                                                            </div>
                                                            {prize.winnerId && totalWinsForPerson > 1 && (
                                                                <button
                                                                    onClick={() => setSelectedWinnerId(prize.winnerId || null)}
                                                                    title="View dispute breakdown"
                                                                    className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-lg transition-colors"
                                                                >
                                                                    <Eye size={15} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Footer */}
                        {totalPages > 1 && (
                            <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                                <div>
                                    Page <span className="text-amber-400 font-bold">{page}</span> of {totalPages}
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        size="sm"
                                        variant="secondary"
                                        disabled={page === 1}
                                        onClick={() => setPage(p => Math.max(1, p - 1))}
                                    >
                                        <ChevronLeft size={14} className="mr-1" /> Previous
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="secondary"
                                        disabled={page === totalPages}
                                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                    >
                                        Next <ChevronRight size={14} className="ml-1" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            )}

            {/* --- CAROUSEL STAGE VIEW --- */}
            {viewMode === 'carousel' && (
                <div className="flex-1 flex flex-col justify-between">
                    <main className="flex-1 relative z-10 flex items-center justify-center p-8 md:p-12">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={currentPrize.id}
                                initial={{ opacity: 0, scale: 0.9, y: 30 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 1.1, y: -30 }}
                                transition={{
                                    type: 'spring',
                                    stiffness: 100,
                                    damping: 20,
                                    duration: 0.8
                                }}
                                className="w-full max-w-6xl"
                            >
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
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

                                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-80" />

                                            <div className="absolute bottom-10 left-10 right-10">
                                                <div
                                                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider mb-4 text-slate-950"
                                                    style={{ backgroundColor: currentPrizeCat?.badgeColor || '#f59e0b' }}
                                                >
                                                    <Star size={12} fill="currentColor" />
                                                    {currentPrizeCat?.name || currentPrize.categoryName || 'Major Prize'} &bull; Cycle {currentPrize.cycle || 1}
                                                </div>
                                                <h2 className="text-5xl font-black text-white tracking-tighter drop-shadow-lg uppercase">
                                                    {currentPrize.name}
                                                </h2>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right: Winner Details */}
                                    <div className="space-y-10">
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
                                                className="text-6xl md:text-7xl lg:text-8xl leading-none font-black text-white tracking-tighter drop-shadow-2xl break-words"
                                            >
                                                {currentPrize.winnerName}
                                            </motion.h3>
                                        </div>

                                        <motion.div
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: 0.6 }}
                                            className="flex flex-wrap items-center gap-6"
                                        >
                                            <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700 px-8 py-4 rounded-2xl">
                                                <p className="text-slate-400 text-xs uppercase tracking-widest mb-1 font-bold">Batch Year</p>
                                                <p className="text-4xl font-black text-amber-400">Batch {currentPrize.winnerBatch}</p>
                                            </div>
                                            <div className="h-16 w-px bg-slate-800 hidden sm:block" />
                                            <div className="flex flex-col">
                                                <p className="text-slate-500 text-xs uppercase tracking-widest font-bold">Verification</p>
                                                <p className="text-xl font-bold text-green-500 flex items-center gap-2 uppercase">
                                                    <CheckCircle2 size={20} /> Verified Winner
                                                </p>
                                            </div>
                                        </motion.div>
                                    </div>
                                </div>
                            </motion.div>
                        </AnimatePresence>
                    </main>

                    {/* Carousel Navigation Dots */}
                    <footer className="relative z-20 p-6 flex items-center justify-center gap-3 bg-slate-950/60 backdrop-blur-sm border-t border-slate-900">
                        <div className="flex items-center gap-2 max-w-full overflow-x-auto py-2 px-4">
                            {awardedPrizes.map((_, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setCurrentIndex(idx)}
                                    className={`h-2 rounded-full transition-all duration-500 ${
                                        idx === currentIndex
                                            ? 'w-12 bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                                            : 'w-3 bg-slate-800 hover:bg-slate-700'
                                    }`}
                                />
                            ))}
                        </div>
                    </footer>
                </div>
            )}

            {/* Winner Dispute Audit Modal */}
            <AnimatePresence>
                {selectedWinnerId && disputeWinnerParticipant && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-2xl w-full shadow-2xl space-y-6"
                        >
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="text-2xl font-bold text-white">{disputeWinnerParticipant.name}</h3>
                                        <span className="bg-amber-950/50 text-amber-400 border border-amber-600/30 text-xs px-2.5 py-0.5 rounded-full font-bold">
                                            Batch {disputeWinnerParticipant.batch}
                                        </span>
                                        {disputeWinnerParticipant.ticketNumber && (
                                            <span className="bg-slate-800 text-slate-300 border border-slate-700 text-xs font-mono px-2.5 py-0.5 rounded-full">
                                                Ticket: {disputeWinnerParticipant.ticketNumber}
                                            </span>
                                        )}
                                    </div>
                                    {disputeWinnerParticipant.department && (
                                        <p className="text-xs text-slate-300 mt-1">{disputeWinnerParticipant.department}</p>
                                    )}
                                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">ID: {disputeWinnerParticipant.id}</p>
                                </div>
                                <button
                                    onClick={() => setSelectedWinnerId(null)}
                                    className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div>
                                <h4 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                                    <Trophy size={16} className="text-amber-500" />
                                    Total Prizes Won ({disputeWinnerPrizes.length})
                                </h4>
                                <div className="space-y-2 max-h-60 overflow-y-auto">
                                    {disputeWinnerPrizes.map((p) => {
                                        const cat = state.categories.find(c => c.id === p.categoryId);
                                        return (
                                            <div key={p.id} className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    {p.image ? (
                                                        <img src={p.image} alt={p.name} className="w-10 h-10 rounded-lg object-cover" />
                                                    ) : (
                                                        <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center text-amber-500">
                                                            <Trophy size={16} />
                                                        </div>
                                                    )}
                                                    <div>
                                                        <div className="font-bold text-sm text-white">{p.name}</div>
                                                        <div className="text-[10px] text-slate-500 font-mono">Prize ID: {p.id.substring(0, 8)}...</div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className="text-[10px] font-black px-2 py-0.5 rounded-full uppercase text-slate-950"
                                                        style={{ backgroundColor: cat?.badgeColor || '#f59e0b' }}
                                                    >
                                                        {cat?.name || p.categoryName || 'Major Prize'}
                                                    </span>
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-950 text-blue-300 border border-blue-800">
                                                        Cycle {p.cycle || 1}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="text-right">
                                <Button size="sm" onClick={() => setSelectedWinnerId(null)}>
                                    Close
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};
