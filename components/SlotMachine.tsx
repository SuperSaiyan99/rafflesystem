import React, { useEffect, useRef, useState } from 'react';
import { motion, useAnimation } from 'framer-motion';

interface SlotMachineProps {
  items: string[];
  targetItem: string;
  isSpinning: boolean;
  onSpinEnd: () => void;
  width?: string;
  height?: string;
  fontSize?: string;
  label?: string;
  isSkipped?: boolean;
}

export const SlotMachine: React.FC<SlotMachineProps> = ({
  items,
  targetItem,
  isSpinning,
  onSpinEnd,
  width = "w-64",
  height = "h-48",
  fontSize = "text-5xl",
  label,
  isSkipped = false
}) => {
  const controls = useAnimation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [strip, setStrip] = useState<string[]>([]);
  const [landingIndex, setLandingIndex] = useState<number | null>(null);

  // #25: Track previous items content to detect real changes vs reference churn.
  const prevItemsKey = useRef<string>('');
  // Track spin operation ID to cancel pending async animation steps on skip/cleanup
  const spinIdRef = useRef<number>(0);

  const itemHeight = 120; // Fixed pixels for calculation

  const skipToTarget = () => {
    spinIdRef.current++;
    controls.stop();
    const containerEl = containerRef.current;
    const viewportHeight = containerEl?.clientHeight ?? itemHeight;
    const centerTop = (viewportHeight - itemHeight) / 2;

    if (!targetItem) return;

    setStrip([targetItem]);
    setLandingIndex(0);
    setIsFinished(true);
    controls.set({ y: centerTop });
    onSpinEnd();
  };

  // Immediate skip trigger
  useEffect(() => {
    if (isSkipped && isSpinning && targetItem) {
      skipToTarget();
    }
  }, [isSkipped, isSpinning, targetItem]);

  useEffect(() => {
    const uniqueItems: string[] = Array.from(new Set(items));
    const itemsKey = uniqueItems.join('|||');

    if (!isSpinning && !targetItem) {
      // Idle state
      prevItemsKey.current = itemsKey;

      if (uniqueItems.length <= 1) {
        const containerEl = containerRef.current;
        const viewportHeight = containerEl?.clientHeight ?? itemHeight;
        const centerTop = (viewportHeight - itemHeight) / 2;

        setStrip(uniqueItems.length === 1 ? [uniqueItems[0]] : ['?']);
        controls.set({ y: uniqueItems.length === 1 ? centerTop : 0 });
        setIsFinished(false);
        setLandingIndex(null);
        return () => { controls.stop(); };
      }

      const idleStrip = [...uniqueItems, ...uniqueItems];
      setStrip(idleStrip);
      setIsFinished(false);
      setLandingIndex(null);

      const containerEl = containerRef.current;
      const viewportHeight = containerEl?.clientHeight ?? itemHeight;
      const centerTop = (viewportHeight - itemHeight) / 2;

      const startY = centerTop;
      const endY = centerTop - uniqueItems.length * itemHeight;

      controls.set({ y: startY });
      controls.start({
        y: [startY, endY],
        transition: {
          duration: 1,
          ease: 'linear',
          repeat: Infinity,
          repeatType: 'loop',
          repeatDelay: 0
        }
      });

    } else if (isSpinning && targetItem) {
      const itemsActuallyChanged = itemsKey !== prevItemsKey.current;
      prevItemsKey.current = itemsKey;

      if (uniqueItems.length === 1 || isSkipped) {
        skipToTarget();
        return () => { controls.stop(); };
      }

      if (itemsActuallyChanged || !isFinished) {
        setIsFinished(false);
        setLandingIndex(null);
        setStrip([...uniqueItems, ...uniqueItems]);
        startSpin([...uniqueItems]);
      }
    }

    return () => { controls.stop(); };
  }, [isSpinning, targetItem, items]);

  const startSpin = async (currentStrip: string[]) => {
    const currentSpinId = ++spinIdRef.current;
    setIsFinished(false);
    controls.stop();

    const baseItems = Array.from(new Set(currentStrip.filter(i => i !== '?')));

    const containerEl = containerRef.current;
    const viewportHeight = containerEl?.clientHeight ?? itemHeight;
    const centerTop = (viewportHeight - itemHeight) / 2;

    if (baseItems.length === 0) {
      setStrip(['?']);
      await controls.set({ y: 0 });
      setLandingIndex(null);
      setIsFinished(false);
      onSpinEnd();
      return;
    }

    if (baseItems.length === 1) {
      setStrip([baseItems[0]]);
      await controls.set({ y: centerTop });
      setLandingIndex(0);
      setIsFinished(true);
      onSpinEnd();
      return;
    }

    const idleCycleDuration = 1;
    const fastPhaseDuration = 5;
    const landingDuration = 5;

    const cyclesBeforeLanding = Math.max(1, Math.round(fastPhaseDuration / idleCycleDuration));

    const repeated: string[] = [];
    for (let c = 0; c < cyclesBeforeLanding + 1; c++) {
      repeated.push(...baseItems);
    }

    const targetIndexInCycle = Math.max(0, baseItems.indexOf(targetItem));
    const targetIdx = baseItems.length * cyclesBeforeLanding + targetIndexInCycle;

    while (repeated.length <= targetIdx) {
      repeated.push(...baseItems);
    }

    if (spinIdRef.current !== currentSpinId) return;
    setStrip(repeated);

    const startIndex = 0;
    const fastEndIndex = baseItems.length * cyclesBeforeLanding;

    const startY = centerTop - startIndex * itemHeight;
    const fastEndY = centerTop - fastEndIndex * itemHeight;
    const finalEndY = centerTop - targetIdx * itemHeight;

    if (spinIdRef.current !== currentSpinId) return;
    await controls.set({ y: startY });

    if (spinIdRef.current !== currentSpinId) return;
    await controls.start({
      y: fastEndY,
      transition: {
        duration: fastPhaseDuration,
        ease: 'linear'
      }
    });

    if (spinIdRef.current !== currentSpinId) return;
    await controls.start({
      y: finalEndY,
      transition: {
        duration: landingDuration,
        ease: [0.1, 1, 0.2, 1]
      }
    });

    if (spinIdRef.current !== currentSpinId) return;
    setLandingIndex(targetIdx);
    setIsFinished(true);
    onSpinEnd();
  };

  return (
    <div className="flex flex-col items-center">
      {label && <div className="text-amber-500 font-bold uppercase tracking-widest mb-4 text-sm">{label}</div>}
      <div className={`relative overflow-hidden bg-slate-900 border-4 border-amber-600/50 rounded-xl shadow-2xl shadow-amber-900/50 ${width} ${height}`}>

        {/* Decorative Gradients */}
        <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-slate-950 to-transparent z-10 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-slate-950 to-transparent z-10 pointer-events-none"></div>

        {/* Selection Line */}
        <div className="absolute top-1/2 left-0 right-0 h-1 bg-amber-500/30 -translate-y-1/2 z-20 shadow-[0_0_15px_rgba(245,158,11,0.5)]"></div>

        {/* Scrolling container */}
        <div className="absolute inset-0" ref={containerRef}>
          <motion.div
            animate={controls}
            className="flex flex-col items-center"
          >
            {strip.map((item, index) => (
              <div
                key={index}
                className={`flex items-center justify-center h-[120px] w-full flex-shrink-0 ${fontSize} font-bold text-slate-100 px-4 text-center`}
                style={{
                  textShadow: isFinished && landingIndex !== null && index === landingIndex ? '0 0 30px rgba(245, 158, 11, 0.6)' : 'none',
                  color: isFinished && landingIndex !== null && index === landingIndex ? '#fbbf24' : (item === '?' ? '#475569' : '#e2e8f0')
                }}
              >
                {item}
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </div>
  );
};
