import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';

export const StandbyView: React.FC = () => {
  const { state } = useApp();
  const [batchIndex, setBatchIndex] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);

  // Group participants by batch
  const batches = React.useMemo(() => {
    const map = new Map<string, string[]>();
    state.participants.forEach(p => {
      if (!map.has(p.batch)) map.set(p.batch, []);
      map.get(p.batch)?.push(p.name);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [state.participants]);

  useEffect(() => {
    if (batches.length === 0) return;

    const pageSize = 25;
    const namesForCurrent = batches[batchIndex]?.[1] ?? [];
    const pageCount = Math.max(1, Math.ceil(namesForCurrent.length / pageSize));

    const interval = setInterval(() => {
      setPageIndex((prevPage) => {
        const nextPage = prevPage + 1;
        if (nextPage < pageCount) {
          return nextPage;
        }
        // Move to next batch and reset to first page
        setBatchIndex((prevBatch) => (prevBatch + 1) % batches.length);
        return 0;
      });
    }, 5000); // 5 seconds per page
    return () => clearInterval(interval);
  }, [batches, batchIndex]);

  if (batches.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-slate-500 text-2xl animate-pulse">
        Waiting for entries...
      </div>
    );
  }

  const [currentBatch, names] = batches[batchIndex];
  const pageSize = 25;
  const pageCount = Math.max(1, Math.ceil(names.length / pageSize));
  const safePageIndex = Math.min(pageIndex, pageCount - 1);
  const visibleNames = names.slice(safePageIndex * pageSize, (safePageIndex + 1) * pageSize);

  return (
    <div className="w-full max-w-7xl mx-auto p-8 flex flex-col items-center justify-center h-full relative">
      {/* Event Logo */}
      {state.eventLogo && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-8 left-1/2 -translate-x-1/2 mb-8"
        >
           <img src={state.eventLogo} alt="Event Logo" className="h-24 md:h-32 object-contain" />
        </motion.div>
      )}

      <AnimatePresence mode='wait'>
        <motion.div
          key={`${currentBatch}-page-${safePageIndex}`}
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -100 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          className="w-full mt-24" // Added margin top for logo space
        >
          <div className="text-center mb-12">
            <h2 className="text-3xl text-amber-500 uppercase tracking-widest mb-2 font-bold">Welcome Batch</h2>
            <h1 className="text-[8rem] leading-none font-bold text-transparent bg-clip-text bg-gradient-to-br from-white to-slate-400 drop-shadow-2xl">
              {currentBatch}
            </h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
            {visibleNames.map((name, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="glass-panel p-4 rounded-lg text-center text-lg text-slate-200 border border-slate-700/50 shadow-lg"
              >
                {name}
              </motion.div>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="absolute bottom-8 flex gap-2">
        {batches.map((_, idx) => (
          <div 
            key={idx} 
            className={`h-2 rounded-full transition-all duration-500 ${idx === batchIndex ? 'w-8 bg-amber-500' : 'w-2 bg-slate-700'}`} 
          />
        ))}
      </div>
    </div>
  );
};