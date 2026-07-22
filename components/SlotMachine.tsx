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
}

export const SlotMachine: React.FC<SlotMachineProps> = ({
  items,
  targetItem,
  isSpinning,
  onSpinEnd,
  width = "w-64",
  height = "h-48",
  fontSize = "text-5xl",
  label
}) => {
  const controls = useAnimation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [strip, setStrip] = useState<string[]>([]);
  const [landingIndex, setLandingIndex] = useState<number | null>(null);

  const itemHeight = 120; // Fixed pixels for calculation

  // On mount/update:
  // - If not spinning and no target, loop fast through items (idle spin) to build suspense.
  // - If spinning with a target, execute two-phase spin (fast 5s + land 5s).
  useEffect(() => {
    const uniqueItems = Array.from(new Set(items));

    if (!isSpinning && !targetItem) {
      // Idle state
      if (uniqueItems.length <= 1) {
        // Show single item centered (or '?' if no items)
        const containerEl = containerRef.current;
        const viewportHeight = containerEl?.clientHeight ?? itemHeight; // fallback
        const centerTop = (viewportHeight - itemHeight) / 2;

        setStrip(uniqueItems.length === 1 ? [uniqueItems[0]] : ['?']);
        controls.set({ y: uniqueItems.length === 1 ? centerTop : 0 });
        setIsFinished(false);
        setLandingIndex(null);
        return;
      }

      // Fast idle loop through items
      const idleStrip = [...uniqueItems, ...uniqueItems];
      setStrip(idleStrip);
      setIsFinished(false);
      setLandingIndex(null);

      const containerEl = containerRef.current;
      const viewportHeight = containerEl?.clientHeight ?? itemHeight; // fallback
      const centerTop = (viewportHeight - itemHeight) / 2;

      const startY = centerTop - 0;
      const endY = centerTop - uniqueItems.length * itemHeight;

      controls.set({ y: startY });
      controls.start({
        y: [startY, endY],
        transition: {
          duration: 1, // one full list per second (fast)
          ease: 'linear',
          repeat: Infinity,
          repeatType: 'loop',
          repeatDelay: 0
        }
      });
    } else if (isSpinning && targetItem) {
      // If there's only one unique item, immediately select it without spinning
      if (uniqueItems.length === 1) {
        const containerEl = containerRef.current;
        const viewportHeight = containerEl?.clientHeight ?? itemHeight; // fallback
        const centerTop = (viewportHeight - itemHeight) / 2; // center position for a single item

        setStrip([uniqueItems[0]]);
        setLandingIndex(0);
        setIsFinished(true);
        controls.set({ y: centerTop }); // center the single item
        onSpinEnd();
        return;
      }

      // Prepare and start two-phase spin (spin strip will be arranged inside startSpin)
      setIsFinished(false);
      setLandingIndex(null);
      // Set a quick interim strip to avoid flicker while startSpin prepares the long strip
      setStrip([...uniqueItems, ...uniqueItems]);
      startSpin([...uniqueItems]);
    }
  }, [isSpinning, targetItem, items]);

  const generateStrip = () => {
    const uniqueItems = Array.from(new Set(items));
    if (uniqueItems.length === 0) return ['?'];

    // If we only have 1 unique item, just return target and a trailing '?' for consistent centering
    if (uniqueItems.length === 1) return [targetItem || uniqueItems[0], '?'];

    // Build a unique, non-repeating strip: target once, then shuffled others
    const others = uniqueItems.filter(i => i !== targetItem);
    // Fisher-Yates shuffle
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }

    // Final strip: target, then others, then a trailing '?'
    return [targetItem, ...others, '?'];
  };

  const startSpin = async (currentStrip: string[]) => {
    setIsFinished(false);
    // Stop any idle loop
    controls.stop();

    // Base items from the provided strip (ignore placeholders)
    const baseItems = Array.from(new Set(currentStrip.filter(i => i !== '?')));

    const containerEl = containerRef.current;
    const viewportHeight = containerEl?.clientHeight ?? itemHeight; // fallback
    const centerTop = (viewportHeight - itemHeight) / 2; // centered position for any item

    // Safety: no items -> show '?'
    if (baseItems.length === 0) {
      setStrip(['?']);
      await controls.set({ y: 0 });
      setLandingIndex(null);
      setIsFinished(false);
      onSpinEnd();
      return;
    }

    // Safety: only one item -> no spin, select immediately
    if (baseItems.length === 1) {
      setStrip([baseItems[0]]);
      await controls.set({ y: centerTop });
      setLandingIndex(0);
      setIsFinished(true);
      onSpinEnd();
      return;
    }

    // Phase configurations
    const idleCycleDuration = 1;    // seconds per full list traversal (matches idle speed)
    const fastPhaseDuration = 5;    // fast spin time
    const landingDuration = 5;      // decelerated landing time

    // How many full list cycles to cover during the fast phase to match idle speed
    const cyclesBeforeLanding = Math.max(1, Math.round(fastPhaseDuration / idleCycleDuration));

    // Build a repeated strip that can accommodate fast phase cycles plus landing
    const repeated: string[] = [];
    for (let c = 0; c < cyclesBeforeLanding + 1; c++) {
      repeated.push(...baseItems);
    }

    // Target placement: choose the occurrence right after the fast phase
    const targetIndexInCycle = Math.max(0, baseItems.indexOf(targetItem));
    const targetIdx = baseItems.length * cyclesBeforeLanding + targetIndexInCycle;

    // Ensure the repeated strip is long enough to include the target index
    while (repeated.length <= targetIdx) {
      repeated.push(...baseItems);
    }

    // Set the actual strip used for the two-phase animation
    setStrip(repeated);

    // Compute Y positions
    const startIndex = 0;
    const fastEndIndex = baseItems.length * cyclesBeforeLanding;

    const startY = centerTop - startIndex * itemHeight;
    const fastEndY = centerTop - fastEndIndex * itemHeight;
    const finalEndY = centerTop - targetIdx * itemHeight;

    // Start from the beginning
    await controls.set({ y: startY });

    // Phase 1: fast linear spin for 5 seconds
    await controls.start({
      y: fastEndY,
      transition: {
        duration: fastPhaseDuration,
        ease: 'linear'
      }
    });

    // Phase 2: decelerated landing to the target over 5 seconds
    await controls.start({
      y: finalEndY,
      transition: {
        duration: landingDuration,
        ease: [0.1, 1, 0.2, 1] // decelerate
      }
    });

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

        {/* Scrolling container (top-aligned) */}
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
