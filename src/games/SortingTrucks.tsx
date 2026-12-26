import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AudioManager } from '../audio/AudioManager';
import { ConfettiOverlay } from '../components/ConfettiOverlay';
import { GameLayout } from '../components/GameLayout';
import { ProgressBar } from '../components/ProgressBar';
import type { ParentSettings, WordItem } from '../types/game';
import {
  TOTAL_ROUNDS,
  type SortingTrucksSession,
  generateSortingTrucksSession,
} from '../utils/gameLogic';

interface SortingTrucksGameProps {
  settings: ParentSettings;
  onRecordCorrect: (sessionFinished: boolean) => void;
  onHome: () => void;
}

export const SortingTrucksGame: React.FC<SortingTrucksGameProps> = ({
  settings,
  onRecordCorrect,
  onHome,
}) => {
  const [session, setSession] = useState<SortingTrucksSession>(() =>
    generateSortingTrucksSession(settings),
  );
  const [itemIndex, setItemIndex] = useState(0);
  const [loadedA, setLoadedA] = useState<WordItem[]>([]);
  const [loadedB, setLoadedB] = useState<WordItem[]>([]);
  const [honkingTruck, setHonkingTruck] = useState<'A' | 'B' | null>(null);
  const [drivingOff, setDrivingOff] = useState(false);
  const [celebrating, setCelebrating] = useState(false);

  const [hoveredTruck, setHoveredTruck] = useState<'A' | 'B' | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [nudging, setNudging] = useState(false);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const truckARef = useRef<HTMLDivElement>(null);
  const truckBRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ pointerId: number | null; x: number; y: number }>({
    pointerId: null,
    x: 0,
    y: 0,
  });
  const timersRef = useRef<number[]>([]);

  const currentItem = session.items[itemIndex];
  const totalLoaded = loadedA.length + loadedB.length;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    if (session.items[0]) {
      schedule(() => AudioManager.playWord(session.items[0]), 300);
    }
    return () => {
      clearTimers();
      AudioManager.stopAllVoice();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startNewSession = useCallback(() => {
    clearTimers();
    AudioManager.unlock();
    AudioManager.playUiPop(settings.soundEffectsEnabled);
    const fresh = generateSortingTrucksSession(settings);
    setSession(fresh);
    setItemIndex(0);
    setLoadedA([]);
    setLoadedB([]);
    setHonkingTruck(null);
    setDrivingOff(false);
    setCelebrating(false);
    setLocked(false);
    setFeedback(null);
    if (fresh.items[0]) {
      schedule(() => AudioManager.playWord(fresh.items[0]), 300);
    }
  }, [clearTimers, schedule, settings]);

  const tryLoadIntoTruck = useCallback(
    (truck: 'A' | 'B') => {
      if (locked || !currentItem || celebrating) return;
      AudioManager.unlock();

      const targetLetter = truck === 'A' ? session.truckA.letter : session.truckB.letter;
      const isMatch = currentItem.letter === targetLetter;

      if (isMatch) {
        setLocked(true);
        const nextLoadedA = truck === 'A' ? [...loadedA, currentItem] : loadedA;
        const nextLoadedB = truck === 'B' ? [...loadedB, currentItem] : loadedB;
        setLoadedA(nextLoadedA);
        setLoadedB(nextLoadedB);

        const truckJustFilled =
          (truck === 'A' && nextLoadedA.length === 3) ||
          (truck === 'B' && nextLoadedB.length === 3);
        const allDone = nextLoadedA.length + nextLoadedB.length >= TOTAL_ROUNDS;

        onRecordCorrect(allDone);

        if (truckJustFilled) {
          setHonkingTruck(truck);
          AudioManager.playHonk(settings.soundEffectsEnabled);
          setFeedback('ביפ-ביפ! המשאית מלאה! 🚚✨');
        } else {
          AudioManager.playCorrectFeedback(settings.soundEffectsEnabled, 'truck');
          setFeedback(`מעולה! ${currentItem.word} במשאית! ⭐`);
        }

        schedule(() => {
          setHonkingTruck(null);
          setFeedback(null);

          if (allDone) {
            setDrivingOff(true);
            AudioManager.playHonk(settings.soundEffectsEnabled);
            schedule(() => {
              setCelebrating(true);
              setLocked(false);
              AudioManager.playVictory(settings.soundEffectsEnabled, 'כל הכבוד! שתי המשאיות יוצאות לדרך!');
            }, 950);
          } else {
            const nextIdx = itemIndex + 1;
            setItemIndex(nextIdx);
            setLocked(false);
            if (session.items[nextIdx]) {
              schedule(() => AudioManager.playWord(session.items[nextIdx]), 250);
            }
          }
        }, 1250);
      } else {
        setLocked(true);
        setNudging(true);
        setFeedback('אופס, נבדוק את המשאית השנייה! 💛');
        AudioManager.playWrongFeedback(settings.soundEffectsEnabled);
        schedule(() => setNudging(false), 500);
        schedule(() => setLocked(false), 900);
        schedule(() => setFeedback(null), 1900);
      }
    },
    [
      celebrating,
      currentItem,
      itemIndex,
      loadedA,
      loadedB,
      locked,
      onRecordCorrect,
      schedule,
      session.items,
      session.truckA.letter,
      session.truckB.letter,
      settings.soundEffectsEnabled,
    ],
  );

  const hitTestTruck = (clientX: number, clientY: number): 'A' | 'B' | null => {
    const check = (ref: React.RefObject<HTMLDivElement>) => {
      const rect = ref.current?.getBoundingClientRect();
      if (!rect) return false;
      const pad = 24;
      return (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      );
    };
    if (check(truckARef)) return 'A';
    if (check(truckBRef)) return 'B';
    return null;
  };

  const handleItemPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (locked || !currentItem) return;
    if ((e.target as HTMLElement).closest('[data-speaker-btn="true"]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY };
    setIsDragging(true);
    AudioManager.unlock();
    AudioManager.playUiPop(settings.soundEffectsEnabled);
  };

  const handleItemPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setDragOffset({ x: dx, y: dy });
    setHoveredTruck(hitTestTruck(e.clientX, e.clientY));
  };

  const handleItemPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStartRef.current.pointerId = null;
    setIsDragging(false);
    setDragOffset({ x: 0, y: 0 });
    const hit = hitTestTruck(e.clientX, e.clientY);
    setHoveredTruck(null);
    if (hit) {
      tryLoadIntoTruck(hit);
    }
  };

  const renderTruck = (
    side: 'A' | 'B',
    letterEntry: typeof session.truckA,
    cargo: WordItem[],
    colors: { body: string; cab: string; ring: string; bg: string },
    ref: React.RefObject<HTMLDivElement>,
  ) => {
    const isHovered = hoveredTruck === side;
    const isHonking = honkingTruck === side;
    const isFull = cargo.length >= 3;

    return (
      <div
        ref={ref}
        onClick={() => tryLoadIntoTruck(side)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            tryLoadIntoTruck(side);
          }
        }}
        className={`relative flex flex-col items-center rounded-[30px] border-4 p-3 sm:p-4 cursor-pointer transition-all duration-300 ${
          colors.bg
        } ${
          isHovered
            ? `${colors.ring} scale-105 shadow-xl`
            : 'border-white shadow-md hover:scale-[1.02]'
        } ${drivingOff ? '-translate-x-[130vw] duration-1000 ease-in' : ''}`}
      >
        {/* Stacked cargo emojis inside truck bed */}
        <div className="mb-1 flex h-12 sm:h-14 items-center justify-center gap-1.5">
          {[0, 1, 2].map((slot) => (
            <div
              key={slot}
              className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border-2 text-2xl sm:text-3xl transition-all ${
                cargo[slot]
                  ? 'border-white bg-white shadow-sm animate-pop-in'
                  : 'border-dashed border-slate-300/80 bg-white/40'
              }`}
            >
              {cargo[slot]?.emoji ?? ''}
            </div>
          ))}
        </div>

        {/* Animated SVG Dump Truck */}
        <div className={`relative w-44 sm:w-56 ${isHonking ? 'animate-bounce' : ''}`}>
          <svg viewBox="0 0 220 120" className="w-full h-auto drop-shadow-md">
            {/* Headlight flash when full/honking */}
            {(isHonking || isFull) && (
              <polygon points="18,68 0,56 0,84" fill="#FDE047" opacity="0.75" />
            )}
            {/* Cargo bed */}
            <rect x="78" y="20" width="128" height="66" rx="14" fill={colors.body} />
            {/* Cab */}
            <path d="M22 46 L76 46 L76 86 L22 86 Q16 86 16 78 L16 56 Q16 46 22 46 Z" fill={colors.cab} />
            <path d="M30 46 L42 26 L76 26 L76 46 Z" fill={colors.cab} />
            <polygon points="36,44 45,30 70,30 70,44" fill="#E0F2FE" />
            {/* Headlight */}
            <circle cx="19" cy="68" r="5" fill="#FEF08A" />
            {/* Chassis */}
            <rect x="14" y="80" width="194" height="12" rx="6" fill="#475569" />
            {/* Wheels */}
            <circle cx="54" cy="96" r="18" fill="#1E293B" />
            <circle cx="54" cy="96" r="7" fill="#CBD5E1" />
            <circle cx="164" cy="96" r="18" fill="#1E293B" />
            <circle cx="164" cy="96" r="7" fill="#CBD5E1" />
          </svg>

          {/* Giant target letter badge on the truck's cargo side (clickable to hear letter sound!) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              AudioManager.unlock();
              AudioManager.playLetterPreview(letterEntry);
            }}
            aria-label={`השמע את הצליל של האות ${letterEntry.hebrewName}`}
            title="לחצו לשמיעת הצליל"
            className="absolute top-[18%] right-[13%] flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-white/95 text-4xl sm:text-5xl font-black text-slate-800 shadow-md border-2 border-white hover:scale-110 active:scale-95 transition"
          >
            {letterEntry.displayLetter}
          </button>
        </div>

        {/* Counter badge */}
        <span className="mt-1 rounded-full bg-white/90 px-3 py-0.5 text-sm font-extrabold text-slate-600 shadow-sm">
          {cargo.length} / 3
        </span>
      </div>
    );
  };

  return (
    <GameLayout
      title="משאית המיון"
      progress={!celebrating ? { completed: totalLoaded, total: TOTAL_ROUNDS } : undefined}
      onHome={() => {
        clearTimers();
        AudioManager.stopAllVoice();
        onHome();
      }}
      onReplayAudio={
        !celebrating && currentItem ? () => AudioManager.playWord(currentItem) : undefined
      }
    >
      {!celebrating && (
        <div className="flex w-full max-w-3xl flex-col items-center gap-4 sm:gap-6">
          {/* Central Item Platform */}
          <div className="flex flex-col items-center">
            {currentItem && !drivingOff ? (
              <div
                onPointerDown={handleItemPointerDown}
                onPointerMove={handleItemPointerMove}
                onPointerUp={handleItemPointerUp}
                onPointerCancel={handleItemPointerUp}
                style={{
                  touchAction: 'none',
                  transform: isDragging
                    ? `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) scale(1.08)`
                    : 'translate3d(0, 0, 0)',
                  zIndex: isDragging ? 50 : 20,
                }}
                className={`relative flex flex-col items-center justify-center rounded-[32px] border-4 bg-white px-8 py-5 shadow-xl select-none cursor-grab active:cursor-grabbing ${
                  nudging ? 'border-amber-300 animate-card-nudge' : 'border-amber-200'
                }`}
              >
                <button
                  type="button"
                  data-speaker-btn="true"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    AudioManager.unlock();
                    AudioManager.playWord(currentItem);
                  }}
                  aria-label="השמע מילה"
                  className="absolute top-2.5 left-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-sky-50 border-2 border-sky-200 text-sky-600 hover:bg-sky-100 transition"
                >
                  🔊
                </button>
                <span className="text-[5rem] sm:text-[6rem] leading-none pointer-events-none">
                  {currentItem.emoji}
                </span>
                {settings.showWordText && (
                  <span className="mt-2 text-2xl font-black text-slate-700 pointer-events-none">
                    {currentItem.word}
                  </span>
                )}
              </div>
            ) : (
              <div className="h-36 flex items-center justify-center text-3xl font-black text-amber-600 animate-bounce">
                נוסעים! 🚚💨
              </div>
            )}

            <div className="h-9 mt-2 flex items-center justify-center">
              {feedback ? (
                <div className="rounded-full bg-amber-100 border-2 border-amber-200 px-5 py-1 text-base font-extrabold text-amber-900 animate-pop-in">
                  {feedback}
                </div>
              ) : (
                <p className="text-sm sm:text-base font-bold text-slate-500">
                  גררו למשאית המתאימה או לחצו על המשאית!
                </p>
              )}
            </div>
          </div>

          {/* Two Dump Trucks Side-by-Side */}
          <div className="grid w-full grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {renderTruck(
              'A',
              session.truckA,
              loadedA,
              {
                body: '#FB923C',
                cab: '#F59E0B',
                ring: 'border-orange-400 ring-4 ring-orange-200',
                bg: 'bg-orange-50/90',
              },
              truckARef,
            )}
            {renderTruck(
              'B',
              session.truckB,
              loadedB,
              {
                body: '#38BDF8',
                cab: '#0EA5E9',
                ring: 'border-sky-400 ring-4 ring-sky-200',
                bg: 'bg-sky-50/90',
              },
              truckBRef,
            )}
          </div>
        </div>
      )}

      {celebrating && (
        <>
          <ConfettiOverlay />
          <div className="relative z-40 flex flex-col items-center text-center space-y-5 animate-pop-in">
            <div className="text-7xl sm:text-8xl animate-bounce">🚚💨🎉</div>
            <h1 className="text-5xl sm:text-6xl font-black text-slate-800">
              המשאיות יצאו לדרך! 🎉
            </h1>
            <p className="text-xl sm:text-2xl font-bold text-orange-600">
              כל הכבוד! מיינתם את כל הצלילים!
            </p>
            <ProgressBar completed={TOTAL_ROUNDS} total={TOTAL_ROUNDS} />
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={startNewSession}
                className="rounded-full bg-gradient-to-b from-amber-400 to-orange-500 px-10 py-4 text-2xl font-black text-white shadow-lg border-4 border-white hover:scale-105 active:scale-95 transition"
              >
                לשחק שוב 🚚
              </button>
              <button
                type="button"
                onClick={onHome}
                className="rounded-full bg-white px-7 py-4 text-xl font-extrabold text-slate-700 shadow-md border-4 border-slate-100 hover:scale-105 active:scale-95 transition"
              >
                לגן הצלילים 🏠
              </button>
            </div>
          </div>
        </>
      )}
    </GameLayout>
  );
};
