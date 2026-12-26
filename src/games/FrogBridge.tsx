import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AudioManager } from '../audio/AudioManager';
import { ConfettiOverlay } from '../components/ConfettiOverlay';
import { GameLayout } from '../components/GameLayout';
import { ProgressBar } from '../components/ProgressBar';
import type { ParentSettings, WordItem } from '../types/game';
import { TOTAL_ROUNDS, generateSyllableRounds } from '../utils/gameLogic';

interface FrogBridgeGameProps {
  settings: ParentSettings;
  onRecordCorrect: (sessionFinished: boolean) => void;
  onHome: () => void;
}

export const FrogBridgeGame: React.FC<FrogBridgeGameProps> = ({
  settings,
  onRecordCorrect,
  onHome,
}) => {
  const [words, setWords] = useState<WordItem[]>(() => generateSyllableRounds());
  const [roundIndex, setRoundIndex] = useState(0);
  const [completedRounds, setCompletedRounds] = useState(0);
  const [celebrating, setCelebrating] = useState(false);

  // 0 = right bank, 1..3 = lily pads, 4 = far left goal bank
  const [frogPosition, setFrogPosition] = useState(0);
  const [isHopping, setIsHopping] = useState(false);
  const [isSplashing, setIsSplashing] = useState(false);
  const [showSyllableReveal, setShowSyllableReveal] = useState(false);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const timersRef = useRef<number[]>([]);
  const currentWord = words[roundIndex];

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
    if (words[0]) {
      schedule(() => AudioManager.playWord(words[0]), 300);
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
    const fresh = generateSyllableRounds();
    setWords(fresh);
    setRoundIndex(0);
    setCompletedRounds(0);
    setCelebrating(false);
    setFrogPosition(0);
    setShowSyllableReveal(false);
    setLocked(false);
    setFeedback(null);
    if (fresh[0]) {
      schedule(() => AudioManager.playWord(fresh[0]), 300);
    }
  }, [clearTimers, schedule, settings.soundEffectsEnabled]);

  const triggerGentleReset = useCallback(
    (message: string) => {
      if (!currentWord) return;
      setLocked(true);
      setIsSplashing(true);
      setFeedback(message);
      AudioManager.playSplash(settings.soundEffectsEnabled);

      schedule(() => {
        setFrogPosition(0);
        setIsSplashing(false);
      }, 420);

      schedule(() => {
        AudioManager.playWord(currentWord);
        setLocked(false);
      }, 720);

      schedule(() => setFeedback(null), 2000);
    },
    [currentWord, schedule, settings.soundEffectsEnabled],
  );

  const handleDrumTap = useCallback(() => {
    if (locked || celebrating || !currentWord) return;
    AudioManager.unlock();

    const targetCount = currentWord.syllableCount ?? 1;
    const nextPos = frogPosition + 1;

    AudioManager.playDrum(settings.soundEffectsEnabled, frogPosition);
    setIsHopping(true);
    schedule(() => setIsHopping(false), 220);

    if (nextPos > targetCount) {
      // Gently splash back to start bank if tapped too many times
      setFrogPosition(Math.min(nextPos, 3));
      schedule(() => {
        triggerGentleReset('אופס, קצת יותר מדי קפיצות! בואו נקשיב שוב 🐸');
      }, 220);
      return;
    }

    setFrogPosition(nextPos);
  }, [
    celebrating,
    currentWord,
    frogPosition,
    locked,
    schedule,
    settings.soundEffectsEnabled,
    triggerGentleReset,
  ]);

  const handleConfirmJump = useCallback(() => {
    if (locked || celebrating || !currentWord) return;
    AudioManager.unlock();

    const targetCount = currentWord.syllableCount ?? 1;
    if (frogPosition === targetCount) {
      setLocked(true);
      setFrogPosition(4);
      setShowSyllableReveal(true);
      setFeedback('כל הכבוד! קפיצה מושלמת! 🌟');

      const nextCompleted = completedRounds + 1;
      setCompletedRounds(nextCompleted);
      const isDone = nextCompleted >= TOTAL_ROUNDS;
      onRecordCorrect(isDone);

      AudioManager.playCorrectFeedback(settings.soundEffectsEnabled, 'chime');

      schedule(() => {
        setFeedback(null);
        setShowSyllableReveal(false);
        if (isDone) {
          setCelebrating(true);
          setLocked(false);
          AudioManager.playVictory(settings.soundEffectsEnabled, 'כל הכבוד! הצפרדע חצתה את כל הגשר!');
        } else {
          const nextIdx = roundIndex + 1;
          setRoundIndex(nextIdx);
          setFrogPosition(0);
          setLocked(false);
          if (words[nextIdx]) {
            schedule(() => AudioManager.playWord(words[nextIdx]), 280);
          }
        }
      }, 2100);
    } else {
      triggerGentleReset('בואו נקשיב למילה ונקפוץ לפי הקצב! 🥁');
    }
  }, [
    celebrating,
    completedRounds,
    currentWord,
    frogPosition,
    locked,
    onRecordCorrect,
    roundIndex,
    schedule,
    settings.soundEffectsEnabled,
    triggerGentleReset,
    words,
  ]);

  // Support Spacebar for the Drum button (desktop ergonomics)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !celebrating) {
        e.preventDefault();
        handleDrumTap();
      } else if (e.code === 'Enter' && !celebrating && frogPosition > 0) {
        e.preventDefault();
        handleConfirmJump();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [celebrating, frogPosition, handleConfirmJump, handleDrumTap]);

  // RTL positions from right (0 = 88%) across lily pads (1=67%, 2=48%, 3=29%) to left bank (4 = 10%)
  const frogLeftPercent: Record<number, number> = {
    0: 88,
    1: 68,
    2: 49,
    3: 30,
    4: 10,
  };

  return (
    <GameLayout
      title="גשר הצפרדע"
      progress={!celebrating ? { completed: completedRounds, total: TOTAL_ROUNDS } : undefined}
      onHome={() => {
        clearTimers();
        AudioManager.stopAllVoice();
        onHome();
      }}
      onReplayAudio={
        !celebrating && currentWord ? () => AudioManager.playWord(currentWord) : undefined
      }
    >
      {!celebrating && currentWord && (
        <div className="flex w-full max-w-3xl flex-col items-center gap-4 sm:gap-6">
          {/* Word Prompt Card */}
          <button
            type="button"
            onClick={() => AudioManager.playWord(currentWord)}
            className="flex items-center gap-4 rounded-[30px] border-4 border-lime-200 bg-white px-7 py-3.5 shadow-md hover:scale-105 active:scale-95 transition"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-lime-100 text-green-700 text-xl">
              🔊
            </span>
            <span className="text-6xl sm:text-7xl leading-none">{currentWord.emoji}</span>
            {settings.showWordText && !showSyllableReveal && (
              <span className="text-2xl sm:text-3xl font-black text-slate-800">
                {currentWord.word}
              </span>
            )}
          </button>

          {/* Syllable Bubbles Reveal on Success */}
          <div className="min-h-[3.2rem] flex items-center justify-center">
            {showSyllableReveal && currentWord.syllables ? (
              <div className="flex items-center gap-2 sm:gap-3 animate-pop-in">
                {currentWord.syllables.map((syl, idx) => (
                  <React.Fragment key={idx}>
                    <span className="rounded-2xl border-[3px] border-emerald-300 bg-emerald-50 px-4 py-1.5 text-2xl sm:text-3xl font-black text-emerald-800 shadow-sm">
                      {syl}
                    </span>
                    {idx < (currentWord.syllables?.length ?? 0) - 1 && (
                      <span className="text-2xl font-black text-emerald-400">•</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            ) : feedback ? (
              <div className="rounded-full bg-amber-100 border-2 border-amber-200 px-5 py-1.5 text-base font-extrabold text-amber-900 animate-pop-in">
                {feedback}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {[1, 2, 3].map((dot) => (
                  <span
                    key={dot}
                    className={`h-4 w-4 rounded-full transition-all duration-200 ${
                      frogPosition >= dot
                        ? 'bg-amber-400 scale-125 shadow-sm'
                        : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Stream & Lily Pad Bridge (RTL: Frog starts on right bank, hops left toward golden crown!) */}
          <div className="relative w-full h-44 sm:h-52 rounded-[36px] border-4 border-white bg-gradient-to-b from-sky-200 via-sky-300 to-cyan-300 shadow-inner overflow-hidden">
            {/* Gentle water ripples */}
            <div className="pointer-events-none absolute inset-0 opacity-35">
              <div className="absolute top-10 left-[22%] h-2 w-16 rounded-full bg-white" />
              <div className="absolute bottom-12 left-[55%] h-2 w-20 rounded-full bg-white" />
              <div className="absolute top-16 right-[25%] h-2 w-12 rounded-full bg-white" />
            </div>

            {/* Right Start Bank */}
            <div className="absolute right-0 top-0 bottom-0 w-[18%] bg-gradient-to-l from-green-500 to-lime-400 rounded-l-[40px] border-l-4 border-lime-200" />

            {/* Left Goal Bank with Golden Crown */}
            <div className="absolute left-0 top-0 bottom-0 w-[18%] bg-gradient-to-r from-green-500 to-lime-400 rounded-r-[40px] border-r-4 border-lime-200 flex flex-col items-center justify-center">
              <span className="text-4xl sm:text-5xl drop-shadow-sm animate-bounce">👑</span>
            </div>

            {/* 3 Lily Pads (Pad 1 closest to right bank, Pad 3 closest to left bank) */}
            {[1, 2, 3].map((padNum) => {
              const leftPct = frogLeftPercent[padNum];
              const lit = frogPosition >= padNum;
              return (
                <div
                  key={padNum}
                  style={{ left: `${leftPct}%` }}
                  className="absolute bottom-8 -translate-x-1/2 flex flex-col items-center"
                >
                  <svg
                    viewBox="0 0 90 42"
                    className={`w-20 h-10 sm:w-24 sm:h-12 transition-transform duration-200 ${
                      lit ? 'scale-110' : 'scale-100'
                    }`}
                  >
                    <ellipse
                      cx="45"
                      cy="22"
                      rx="40"
                      ry="16"
                      fill={lit ? '#22C55E' : '#4ADE80'}
                      stroke="#DCFCE7"
                      strokeWidth="3"
                    />
                    <polygon points="45,22 84,14 82,27" fill="#7DD3FC" />
                  </svg>
                  <span
                    className={`-mt-7 text-sm font-black ${
                      lit ? 'text-white' : 'text-green-900/70'
                    }`}
                  >
                    {padNum}
                  </span>
                </div>
              );
            })}

            {/* Animated SVG Frog */}
            <div
              style={{ left: `${frogLeftPercent[frogPosition]}%` }}
              className={`absolute bottom-14 -translate-x-1/2 transition-all duration-300 ease-out ${
                isHopping ? '-translate-y-10 scale-110' : ''
              } ${isSplashing ? 'translate-y-4 opacity-70 scale-90' : ''}`}
            >
              <svg viewBox="0 0 96 86" className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-md">
                <circle cx="32" cy="24" r="13" fill="#16A34A" />
                <circle cx="64" cy="24" r="13" fill="#16A34A" />
                <circle cx="32" cy="24" r="8" fill="#FFFFFF" />
                <circle cx="64" cy="24" r="8" fill="#FFFFFF" />
                <circle cx="30" cy="24" r="4" fill="#1E293B" />
                <circle cx="62" cy="24" r="4" fill="#1E293B" />
                <ellipse cx="48" cy="52" rx="30" ry="23" fill="#22C55E" />
                <ellipse cx="48" cy="58" rx="19" ry="12" fill="#DCFCE7" />
                <circle cx="28" cy="50" r="5" fill="#FDA4AF" opacity="0.7" />
                <circle cx="68" cy="50" r="5" fill="#FDA4AF" opacity="0.7" />
                <path
                  d="M34 52 Q48 63 62 52"
                  stroke="#14532D"
                  strokeWidth="3.5"
                  fill="none"
                  strokeLinecap="round"
                />
                <ellipse cx="26" cy="73" rx="11" ry="6" fill="#15803D" />
                <ellipse cx="70" cy="73" rx="11" ry="6" fill="#15803D" />
              </svg>
              {isSplashing && (
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 text-2xl">💦</div>
              )}
            </div>
          </div>

          {/* Giant Drum Button + Green Check Button */}
          <div className="flex items-center justify-center gap-4 sm:gap-6">
            <button
              type="button"
              disabled={locked}
              onClick={handleDrumTap}
              className="flex items-center gap-3 rounded-[30px] border-4 border-white bg-gradient-to-b from-amber-400 to-orange-500 px-8 py-5 sm:px-12 sm:py-6 text-2xl sm:text-3xl font-black text-white shadow-[0_12px_26px_rgba(245,158,11,0.35)] hover:scale-105 active:scale-90 disabled:opacity-50 transition"
            >
              <span className="text-4xl sm:text-5xl">🥁</span>
              <span>תוף קפיצה</span>
            </button>

            <button
              type="button"
              disabled={locked || frogPosition === 0}
              onClick={handleConfirmJump}
              aria-label="בדוק וקפוץ לגדה"
              className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full border-4 border-white bg-gradient-to-b from-emerald-400 to-green-500 text-4xl sm:text-5xl font-black text-white shadow-[0_12px_26px_rgba(16,185,129,0.35)] hover:scale-105 active:scale-90 disabled:opacity-40 transition"
            >
              ✓
            </button>
          </div>
        </div>
      )}

      {celebrating && (
        <>
          <ConfettiOverlay />
          <div className="relative z-40 flex flex-col items-center text-center space-y-5 animate-pop-in">
            <div className="text-7xl sm:text-8xl animate-bounce">🐸👑</div>
            <h1 className="text-5xl sm:text-6xl font-black text-slate-800">
              הצפרדע הגיעה לכתר! 🎉
            </h1>
            <p className="text-xl sm:text-2xl font-bold text-green-600">
              איזה קצב נהדר! ספרתם את כל ההברות!
            </p>
            <ProgressBar completed={TOTAL_ROUNDS} total={TOTAL_ROUNDS} />
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={startNewSession}
                className="rounded-full bg-gradient-to-b from-emerald-400 to-green-500 px-10 py-4 text-2xl font-black text-white shadow-lg border-4 border-white hover:scale-105 active:scale-95 transition"
              >
                לשחק שוב 🐸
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
