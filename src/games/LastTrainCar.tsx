import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AudioManager } from '../audio/AudioManager';
import { ConfettiOverlay } from '../components/ConfettiOverlay';
import { GameLayout } from '../components/GameLayout';
import { ProgressBar } from '../components/ProgressBar';
import { CLOSING_LETTER_DISPLAY } from '../data/wordBank';
import type { ParentSettings } from '../types/game';
import {
  TOTAL_ROUNDS,
  type ClosingRoundData,
  generateClosingSoundRounds,
} from '../utils/gameLogic';

interface LastTrainCarGameProps {
  settings: ParentSettings;
  onRecordCorrect: (sessionFinished: boolean) => void;
  onHome: () => void;
}

export const LastTrainCarGame: React.FC<LastTrainCarGameProps> = ({
  settings,
  onRecordCorrect,
  onHome,
}) => {
  const [rounds, setRounds] = useState<ClosingRoundData[]>(() => generateClosingSoundRounds());
  const [roundIndex, setRoundIndex] = useState(0);
  const [completedRounds, setCompletedRounds] = useState(0);
  const [celebrating, setCelebrating] = useState(false);

  const [lockedLetter, setLockedLetter] = useState<string | null>(null);
  const [trainAdvancing, setTrainAdvancing] = useState(false);
  const [nudgingLetter, setNudgingLetter] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Dragging letter tile into caboose
  const [draggingChar, setDraggingChar] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [hoverCaboose, setHoverCaboose] = useState(false);

  const cabooseRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);

  const currentRound = rounds[roundIndex];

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
    if (rounds[0]) {
      schedule(() => AudioManager.playWord(rounds[0].word), 300);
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
    const fresh = generateClosingSoundRounds();
    setRounds(fresh);
    setRoundIndex(0);
    setCompletedRounds(0);
    setCelebrating(false);
    setLockedLetter(null);
    setTrainAdvancing(false);
    setLocked(false);
    setFeedback(null);
    if (fresh[0]) {
      schedule(() => AudioManager.playWord(fresh[0].word), 300);
    }
  }, [clearTimers, schedule, settings.soundEffectsEnabled]);

  const evaluateLetter = useCallback(
    (char: string) => {
      if (locked || celebrating || !currentRound) return;
      AudioManager.unlock();

      if (char === currentRound.correctLetter) {
        setLocked(true);
        setLockedLetter(char);
        setFeedback(`צ'ו-צ'ו! ${currentRound.word.word} נגמר ב-${CLOSING_LETTER_DISPLAY[char]?.display ?? char}! 🚂`);

        const nextCompleted = completedRounds + 1;
        setCompletedRounds(nextCompleted);
        const isDone = nextCompleted >= TOTAL_ROUNDS;
        onRecordCorrect(isDone);

        AudioManager.playCorrectFeedback(settings.soundEffectsEnabled, 'train');

        schedule(() => {
          setTrainAdvancing(true);
        }, 700);

        schedule(() => {
          setFeedback(null);
          setTrainAdvancing(false);
          setLockedLetter(null);
          if (isDone) {
            setCelebrating(true);
            setLocked(false);
            AudioManager.playVictory(settings.soundEffectsEnabled, 'כל הכבוד! הרכבת הגיעה לתחנה!');
          } else {
            const nextIdx = roundIndex + 1;
            setRoundIndex(nextIdx);
            setLocked(false);
            if (rounds[nextIdx]) {
              schedule(() => AudioManager.playWord(rounds[nextIdx].word), 280);
            }
          }
        }, 1800);
      } else {
        setLocked(true);
        setNudgingLetter(char);
        setFeedback('נקשיב לצליל האחרון בסוף המילה וננסה שוב 💛');
        AudioManager.playWrongFeedback(settings.soundEffectsEnabled);
        schedule(() => setNudgingLetter(null), 500);
        schedule(() => setLocked(false), 900);
        schedule(() => setFeedback(null), 2000);
      }
    },
    [
      celebrating,
      completedRounds,
      currentRound,
      locked,
      onRecordCorrect,
      roundIndex,
      rounds,
      schedule,
      settings.soundEffectsEnabled,
    ],
  );

  const checkCabooseHit = (x: number, y: number): boolean => {
    const rect = cabooseRef.current?.getBoundingClientRect();
    if (!rect) return false;
    const pad = 34;
    return (
      x >= rect.left - pad &&
      x <= rect.right + pad &&
      y >= rect.top - pad &&
      y <= rect.bottom + pad
    );
  };

  return (
    <GameLayout
      title="הקרון האחרון"
      progress={!celebrating ? { completed: completedRounds, total: TOTAL_ROUNDS } : undefined}
      onHome={() => {
        clearTimers();
        AudioManager.stopAllVoice();
        onHome();
      }}
      onReplayAudio={
        !celebrating && currentRound
          ? () => AudioManager.playWord(currentRound.word)
          : undefined
      }
    >
      {!celebrating && currentRound && (
        <div className="flex w-full max-w-3xl flex-col items-center gap-5 sm:gap-7">
          {/* Train Tracks + Animated RTL Train */}
          <div className="relative w-full overflow-hidden rounded-[36px] border-4 border-white bg-gradient-to-b from-sky-100 via-rose-50/50 to-emerald-100 px-4 pt-8 pb-6 shadow-inner">
            {/* Train Group (Locomotive on right with emoji -> Caboose on left with ? in Hebrew RTL reading order, chugs left on success!) */}
            <div
              className={`flex items-end justify-center gap-2 sm:gap-3 transition-transform duration-700 ease-in ${
                trainAdvancing ? '-translate-x-[120%]' : 'translate-x-0'
              }`}
            >
              {/* Locomotive (Right side in RTL = Start of word) */}
              <div className="relative flex flex-col items-center">
                {/* Cute SVG Steam Puffs when matched */}
                {lockedLetter && (
                  <div className="absolute -top-9 right-8 flex gap-1.5 animate-bounce">
                    <span className="h-5 w-5 rounded-full bg-white/95 shadow-sm" />
                    <span className="h-7 w-7 -mt-2 rounded-full bg-white/90 shadow-sm" />
                    <span className="h-4 w-4 rounded-full bg-white/85 shadow-sm" />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => AudioManager.playWord(currentRound.word)}
                  aria-label="השמע מילה"
                  className="relative flex flex-col items-center rounded-[28px] border-4 border-rose-400 bg-rose-500 px-6 py-4 shadow-lg hover:scale-105 active:scale-95 transition"
                >
                  {/* Chimney */}
                  <div className="absolute -top-6 right-5 h-7 w-7 rounded-t-lg bg-slate-700" />
                  {/* Emoji Window */}
                  <div className="flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-2xl bg-white shadow-inner text-6xl sm:text-7xl leading-none">
                    {currentRound.word.emoji}
                  </div>
                  {settings.showWordText && (
                    <span className="mt-1.5 text-xl font-black text-white">
                      {currentRound.word.word}
                    </span>
                  )}
                  <span className="absolute top-2 left-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-sm">
                    🔊
                  </span>
                </button>
                {/* Locomotive Wheels */}
                <div className="flex gap-6 -mt-3">
                  <div className="h-9 w-9 rounded-full bg-slate-800 border-4 border-amber-300" />
                  <div className="h-9 w-9 rounded-full bg-slate-800 border-4 border-amber-300" />
                </div>
              </div>

              {/* Coupler Link */}
              <div className="mb-10 h-3 w-6 sm:w-10 rounded-full bg-slate-600" />

              {/* Empty Last Caboose with glowing ? (Left side in RTL = End of word!) */}
              <div ref={cabooseRef} className="relative flex flex-col items-center">
                <div
                  className={`flex h-32 w-28 sm:h-36 sm:w-32 flex-col items-center justify-center rounded-[28px] border-4 transition-all duration-300 shadow-lg ${
                    lockedLetter
                      ? 'border-emerald-400 bg-emerald-400 scale-105'
                      : hoverCaboose
                        ? 'border-amber-400 bg-amber-100 scale-110 ring-4 ring-amber-200'
                        : 'border-dashed border-amber-400 bg-amber-50/95'
                  }`}
                >
                  {lockedLetter ? (
                    <span className="text-6xl sm:text-7xl font-black text-white animate-pop-in">
                      {CLOSING_LETTER_DISPLAY[lockedLetter]?.display ?? lockedLetter}
                    </span>
                  ) : (
                    <span className="text-5xl sm:text-6xl font-black text-amber-500 animate-pulse">
                      ?
                    </span>
                  )}
                </div>
                {/* Caboose Wheels */}
                <div className="flex gap-5 -mt-3">
                  <div className="h-9 w-9 rounded-full bg-slate-800 border-4 border-amber-300" />
                  <div className="h-9 w-9 rounded-full bg-slate-800 border-4 border-amber-300" />
                </div>
              </div>
            </div>

            {/* Train Track Rail */}
            <div className="mt-1 h-2.5 w-full rounded-full bg-slate-500/70" />
          </div>

          {/* Feedback / Instruction Pill */}
          <div className="h-9 flex items-center justify-center">
            {feedback ? (
              <div className="rounded-full bg-rose-100 border-2 border-rose-200 px-5 py-1.5 text-base font-extrabold text-rose-900 animate-pop-in">
                {feedback}
              </div>
            ) : (
              <p className="text-sm sm:text-base font-bold text-slate-500">
                באיזה צליל המילה נגמרת? גררו אות לקרון האחרון או לחצו עליה!
              </p>
            )}
          </div>

          {/* 3 Large Letter Tiles */}
          <div className="grid w-full max-w-xl grid-cols-3 gap-4 sm:gap-6">
            {currentRound.choices.map((char) => {
              const display = CLOSING_LETTER_DISPLAY[char]?.display ?? char;
              const isNudging = nudgingLetter === char;
              const isBeingDragged = draggingChar === char;

              return (
                <div
                  key={`${roundIndex}-${char}`}
                  role="button"
                  tabIndex={locked ? -1 : 0}
                  style={{ touchAction: 'none' }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      evaluateLetter(char);
                    }
                  }}
                  onPointerDown={(e) => {
                    if (locked) return;
                    if ((e.target as HTMLElement).closest('[data-speaker-btn="true"]')) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setDraggingChar(char);
                    setDragPos({ x: e.clientX, y: e.clientY });
                  }}
                  onPointerMove={(e) => {
                    if (draggingChar !== char) return;
                    setDragPos({ x: e.clientX, y: e.clientY });
                    setHoverCaboose(checkCabooseHit(e.clientX, e.clientY));
                  }}
                  onPointerUp={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                    const wasDragging = draggingChar === char;
                    setDraggingChar(null);
                    setDragPos(null);
                    setHoverCaboose(false);
                    if (wasDragging) {
                      // Both tap and drop on caboose work!
                      evaluateLetter(char);
                    }
                  }}
                  onPointerCancel={() => {
                    setDraggingChar(null);
                    setDragPos(null);
                    setHoverCaboose(false);
                  }}
                  className={`relative flex h-28 sm:h-32 items-center justify-center rounded-[28px] border-4 bg-white shadow-lg select-none cursor-grab active:cursor-grabbing transition ${
                    isNudging
                      ? 'border-amber-300 bg-amber-50 animate-card-nudge'
                      : isBeingDragged
                        ? 'opacity-40 scale-95 border-rose-300'
                        : 'border-white hover:border-rose-300 hover:scale-105'
                  }`}
                >
                  <button
                    type="button"
                    data-speaker-btn="true"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      AudioManager.unlock();
                      AudioManager.playLetterByChar(char, true);
                    }}
                    aria-label={`השמע את הצליל ${display}`}
                    className="absolute top-2 left-2 flex h-9 w-9 items-center justify-center rounded-full bg-sky-50 border border-sky-200 text-sky-600 text-sm hover:bg-sky-100"
                  >
                    🔊
                  </button>
                  <span className="text-6xl sm:text-7xl font-black text-slate-800 pointer-events-none">
                    {display}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Floating dragged letter ghost */}
      {draggingChar && dragPos && (
        <div
          style={{ left: dragPos.x, top: dragPos.y }}
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-rose-400 bg-white text-6xl font-black text-slate-800 shadow-2xl scale-110"
        >
          {CLOSING_LETTER_DISPLAY[draggingChar]?.display ?? draggingChar}
        </div>
      )}

      {celebrating && (
        <>
          <ConfettiOverlay />
          <div className="relative z-40 flex flex-col items-center text-center space-y-5 animate-pop-in">
            <div className="text-7xl sm:text-8xl animate-bounce">🚂💨🎉</div>
            <h1 className="text-5xl sm:text-6xl font-black text-slate-800">
              הרכבת הגיעה לתחנה! 🎉
            </h1>
            <p className="text-xl sm:text-2xl font-bold text-rose-600">
              כל הכבוד! זיהיתם את כל הצלילים הסוגרים!
            </p>
            <ProgressBar completed={TOTAL_ROUNDS} total={TOTAL_ROUNDS} />
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={startNewSession}
                className="rounded-full bg-gradient-to-b from-rose-400 to-pink-500 px-10 py-4 text-2xl font-black text-white shadow-lg border-4 border-white hover:scale-105 active:scale-95 transition"
              >
                לשחק שוב 🚂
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
