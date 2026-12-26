import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AudioManager } from '../audio/AudioManager';
import { ConfettiOverlay } from '../components/ConfettiOverlay';
import { GameLayout } from '../components/GameLayout';
import { ProgressBar } from '../components/ProgressBar';
import { WordCard } from '../components/WordCard';
import type { ParentSettings, WordItem } from '../types/game';
import { TOTAL_ROUNDS, type RhymeRoundData, generateRhymeRounds } from '../utils/gameLogic';

interface RhymeCauldronGameProps {
  settings: ParentSettings;
  onRecordCorrect: (sessionFinished: boolean) => void;
  onHome: () => void;
}

const POTION_COLORS = [
  { liquid: '#C084FC', bubble: '#E879F9', glow: 'rgba(192,132,252,0.4)' },
  { liquid: '#2DD4BF', bubble: '#5EEAD4', glow: 'rgba(45,212,191,0.4)' },
  { liquid: '#FB7185', bubble: '#FDA4AF', glow: 'rgba(251,113,133,0.4)' },
  { liquid: '#FBBF24', bubble: '#FDE047', glow: 'rgba(251,191,36,0.4)' },
  { liquid: '#38BDF8', bubble: '#7DD3FC', glow: 'rgba(56,189,248,0.4)' },
  { liquid: '#34D399', bubble: '#6EE7B7', glow: 'rgba(52,211,153,0.45)' },
];

export const RhymeCauldronGame: React.FC<RhymeCauldronGameProps> = ({
  settings,
  onRecordCorrect,
  onHome,
}) => {
  const [rounds, setRounds] = useState<RhymeRoundData[]>(() => generateRhymeRounds());
  const [roundIndex, setRoundIndex] = useState(0);
  const [completedRounds, setCompletedRounds] = useState(0);
  const [celebrating, setCelebrating] = useState(false);

  const [cauldronState, setCauldronState] = useState<'idle' | 'hover' | 'splash' | 'wobble'>(
    'idle',
  );
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [flyingCard, setFlyingCard] = useState<{
    wordId: string;
    dx: number;
    dy: number;
  } | null>(null);
  const [hiddenWordId, setHiddenWordId] = useState<string | null>(null);
  const [nudgingWordId, setNudgingWordId] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    kind: 'happy' | 'retry';
    text: string;
  } | null>(null);

  const cauldronTargetRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);

  const currentRound = rounds[roundIndex];
  const potion = POTION_COLORS[completedRounds % POTION_COLORS.length];

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const playTargetPrompt = useCallback((word: WordItem) => {
    AudioManager.playWord(word);
  }, []);

  useEffect(() => {
    const first = rounds[0];
    if (first) {
      scheduleTimer(() => playTargetPrompt(first.targetWord), 300);
    }
    return () => {
      clearScheduledTimers();
      AudioManager.stopAllVoice();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startNewSession = useCallback(() => {
    clearScheduledTimers();
    AudioManager.unlock();
    AudioManager.playUiPop(settings.soundEffectsEnabled);

    const fresh = generateRhymeRounds();
    setRounds(fresh);
    setRoundIndex(0);
    setCompletedRounds(0);
    setCelebrating(false);
    setHiddenWordId(null);
    setFlyingCard(null);
    setNudgingWordId(null);
    setIsEvaluating(false);
    setCauldronState('idle');
    setFeedbackBanner(null);

    if (fresh[0]) {
      scheduleTimer(() => playTargetPrompt(fresh[0].targetWord), 300);
    }
  }, [clearScheduledTimers, playTargetPrompt, scheduleTimer, settings.soundEffectsEnabled]);

  const getCauldronCenter = (): { x: number; y: number } => {
    const rect = cauldronTargetRef.current?.getBoundingClientRect();
    if (!rect) return { x: window.innerWidth / 2, y: window.innerHeight * 0.42 };
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };

  const evaluateChoice = useCallback(
    (word: WordItem) => {
      if (!currentRound) return;

      const isMatch = word.rhymeGroup === currentRound.targetWord.rhymeGroup;
      if (isMatch) {
        setHiddenWordId(word.id);
        setFlyingCard(null);
        setCauldronState('splash');
        setFeedbackBanner({
          kind: 'happy',
          text: `${currentRound.targetWord.word} ו${word.word} — חרוזים! ✨`,
        });

        const nextCompleted = completedRounds + 1;
        setCompletedRounds(nextCompleted);
        const isDone = nextCompleted >= TOTAL_ROUNDS;
        onRecordCorrect(isDone);

        AudioManager.playCorrectFeedback(settings.soundEffectsEnabled, 'bubble');

        scheduleTimer(() => {
          setFeedbackBanner(null);
          if (isDone) {
            setCelebrating(true);
            setIsEvaluating(false);
            AudioManager.playVictory(settings.soundEffectsEnabled, 'המרק מוכן! כל הכבוד!');
          } else {
            const nextIdx = roundIndex + 1;
            setRoundIndex(nextIdx);
            setHiddenWordId(null);
            setCauldronState('idle');
            setIsEvaluating(false);
            if (rounds[nextIdx]) {
              scheduleTimer(() => playTargetPrompt(rounds[nextIdx].targetWord), 260);
            }
          }
        }, 1800);
      } else {
        setFlyingCard(null);
        setNudgingWordId(word.id);
        setCauldronState('wobble');
        setFeedbackBanner({ kind: 'retry', text: 'נקשיב שוב לסוף המילה וננסה חרוז אחר 💛' });
        AudioManager.playWrongFeedback(settings.soundEffectsEnabled);

        scheduleTimer(() => setNudgingWordId(null), 520);
        scheduleTimer(() => {
          setCauldronState('idle');
          setIsEvaluating(false);
        }, 1000);
        scheduleTimer(() => setFeedbackBanner(null), 2200);
      }
    },
    [
      completedRounds,
      currentRound,
      onRecordCorrect,
      playTargetPrompt,
      roundIndex,
      rounds,
      scheduleTimer,
      settings.soundEffectsEnabled,
    ],
  );

  const handleTapFeed = useCallback(
    (word: WordItem, cardCenter: { x: number; y: number }) => {
      if (isEvaluating || celebrating) return;
      AudioManager.unlock();
      AudioManager.playUiPop(settings.soundEffectsEnabled);
      const target = getCauldronCenter();
      setIsEvaluating(true);
      setCauldronState('hover');
      setFlyingCard({
        wordId: word.id,
        dx: target.x - cardCenter.x,
        dy: target.y - cardCenter.y,
      });
      scheduleTimer(() => evaluateChoice(word), 390);
    },
    [celebrating, evaluateChoice, isEvaluating, scheduleTimer, settings.soundEffectsEnabled],
  );

  const handleDragMove = useCallback((_word: WordItem, x: number, y: number) => {
    const center = getCauldronCenter();
    const dist = Math.hypot(x - center.x, y - center.y);
    setCauldronState(dist < 190 ? 'hover' : 'idle');
  }, []);

  const handleDragEnd = useCallback(
    (word: WordItem, x: number, y: number) => {
      if (isEvaluating || celebrating) {
        setCauldronState('idle');
        return;
      }
      const center = getCauldronCenter();
      if (Math.hypot(x - center.x, y - center.y) <= 170) {
        setIsEvaluating(true);
        evaluateChoice(word);
      } else {
        setCauldronState('idle');
      }
    },
    [celebrating, evaluateChoice, isEvaluating],
  );

  return (
    <GameLayout
      title="קדירת החרוזים"
      progress={!celebrating ? { completed: completedRounds, total: TOTAL_ROUNDS } : undefined}
      onHome={() => {
        clearScheduledTimers();
        AudioManager.stopAllVoice();
        onHome();
      }}
      onReplayAudio={
        !celebrating && currentRound ? () => playTargetPrompt(currentRound.targetWord) : undefined
      }
    >
      {!celebrating && currentRound && (
        <div className="flex w-full flex-col items-center justify-between gap-4 sm:gap-5">
          {/* Floating Target Word Card above the Cauldron */}
          <button
            type="button"
            onClick={() => playTargetPrompt(currentRound.targetWord)}
            className="group relative flex items-center gap-4 rounded-[30px] border-4 border-purple-200 bg-white px-6 py-3 shadow-[0_12px_28px_rgba(168,85,247,0.16)] transition hover:scale-105 active:scale-95 animate-float-slow"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-purple-100 text-purple-600 text-xl">
              🔊
            </span>
            <span className="text-6xl sm:text-7xl leading-none">{currentRound.targetWord.emoji}</span>
            {settings.showWordText && (
              <span className="text-2xl sm:text-3xl font-black text-slate-800">
                {currentRound.targetWord.word}
              </span>
            )}
          </button>

          {/* Animated Wizard + Magical Bubbling Cauldron */}
          <div className="relative flex items-center justify-center">
            <div
              className="pointer-events-none absolute inset-0 rounded-full blur-2xl transition-all duration-500"
              style={{
                backgroundColor: potion.glow,
                transform: cauldronState === 'hover' || cauldronState === 'splash' ? 'scale(1.15)' : 'scale(0.9)',
              }}
            />

            <div
              className={`relative flex items-end justify-center gap-2 ${
                cauldronState === 'wobble'
                  ? 'animate-monster-shake'
                  : cauldronState === 'splash'
                    ? 'scale-105 transition-transform duration-300'
                    : cauldronState === 'hover'
                      ? 'scale-105 transition-transform duration-200'
                      : ''
              }`}
            >
              {/* Cute Wizard Chef SVG */}
              <svg viewBox="0 0 120 155" className="w-24 h-32 sm:w-28 sm:h-36 drop-shadow-md">
                {/* Wizard hat */}
                <path d="M60 8 L28 60 L92 60 Z" fill="#7C3AED" />
                <ellipse cx="60" cy="60" rx="38" ry="8" fill="#6D28D9" />
                <circle cx="60" cy="36" r="6" fill="#FDE047" />
                <circle cx="48" cy="48" r="3" fill="#FDE047" />
                {/* Face */}
                <circle cx="60" cy="82" r="24" fill="#FDE68A" />
                <circle cx="51" cy="79" r="3.5" fill="#1E293B" />
                <circle cx="69" cy="79" r="3.5" fill="#1E293B" />
                <circle cx="45" cy="86" r="4" fill="#FDA4AF" opacity="0.7" />
                <circle cx="75" cy="86" r="4" fill="#FDA4AF" opacity="0.7" />
                <path d="M52 90 Q60 97 68 90" stroke="#1E293B" strokeWidth="3" fill="none" strokeLinecap="round" />
                {/* Robe */}
                <path d="M36 106 Q60 98 84 106 L94 150 L26 150 Z" fill="#8B5CF6" />
                {/* Magic wand */}
                <line x1="88" y1="115" x2="112" y2="90" stroke="#92400E" strokeWidth="4" strokeLinecap="round" />
                <polygon points="112,82 115,89 122,90 116,94 118,101 112,97 106,101 108,94 102,90 109,89" fill="#FDE047" />
              </svg>

              {/* Magical Cauldron */}
              <div className="relative">
                <svg viewBox="0 0 210 170" className="w-48 h-40 sm:w-56 sm:h-44 drop-shadow-lg overflow-visible">
                  {/* Rising Magical Bubbles */}
                  <circle
                    cx="78"
                    cy={cauldronState === 'splash' ? 12 : 28}
                    r={cauldronState === 'splash' ? 12 : 8}
                    fill={potion.bubble}
                    className="transition-all duration-300"
                    opacity="0.9"
                  />
                  <circle
                    cx="112"
                    cy={cauldronState === 'splash' ? 4 : 20}
                    r={cauldronState === 'splash' ? 15 : 10}
                    fill={potion.liquid}
                    className="transition-all duration-300"
                    opacity="0.85"
                  />
                  <circle
                    cx="138"
                    cy={cauldronState === 'splash' ? 18 : 34}
                    r={cauldronState === 'splash' ? 11 : 7}
                    fill="#FDE047"
                    className="transition-all duration-300"
                    opacity="0.9"
                  />

                  {/* Glowing rim & potion surface */}
                  <ellipse cx="105" cy="58" rx="68" ry="18" fill="#1E293B" />
                  <ellipse
                    cx="105"
                    cy="58"
                    rx="58"
                    ry="13"
                    fill={potion.liquid}
                    className="transition-colors duration-500"
                  />
                  <ellipse cx="92" cy="56" rx="16" ry="4" fill="#FFFFFF" opacity="0.4" />

                  {/* Cauldron Belly */}
                  <path
                    d="M40 60 C30 115, 52 152, 105 152 C158 152, 180 115, 170 60 Z"
                    fill="#334155"
                  />
                  {/* Metallic highlight */}
                  <path
                    d="M54 82 Q48 110 66 132"
                    stroke="#64748B"
                    strokeWidth="6"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.6"
                  />
                  {/* Rim collar */}
                  <rect x="30" y="50" width="150" height="16" rx="8" fill="#1E293B" />
                  {/* Little feet */}
                  <ellipse cx="64" cy="154" rx="14" ry="8" fill="#1E293B" />
                  <ellipse cx="146" cy="154" rx="14" ry="8" fill="#1E293B" />
                  {/* Cute star emblem */}
                  <path
                    d="M105 90 L109 100 L120 101 L111 108 L114 119 L105 113 L96 119 L99 108 L90 101 L101 100 Z"
                    fill="#FDE047"
                    opacity="0.85"
                  />
                </svg>
                {/* Drop zone target anchor */}
                <div
                  ref={cauldronTargetRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 h-24 w-24 rounded-full"
                />
              </div>
            </div>
          </div>

          {/* Encouraging Feedback Pill */}
          <div className="h-9 flex items-center justify-center">
            {feedbackBanner ? (
              <div
                className={`rounded-full px-5 py-1.5 text-base sm:text-lg font-extrabold shadow-sm animate-pop-in ${
                  feedbackBanner.kind === 'happy'
                    ? 'bg-purple-100 text-purple-900 border-2 border-purple-200'
                    : 'bg-amber-100 text-amber-900 border-2 border-amber-200'
                }`}
              >
                {feedbackBanner.text}
              </div>
            ) : (
              <p className="text-sm sm:text-base font-bold text-slate-500">
                איזו מילה מתחרזת? זרקו לקדירה או לחצו על הכרטיס!
              </p>
            )}
          </div>

          {/* 3 Choice Cards */}
          <div className="grid w-full max-w-2xl grid-cols-3 gap-3 sm:gap-5 px-1">
            {currentRound.choices.map((word) => (
              <WordCard
                key={`${roundIndex}-${word.id}`}
                word={word}
                showWordText={settings.showWordText}
                disabled={isEvaluating}
                isNudging={nudgingWordId === word.id}
                isHidden={hiddenWordId === word.id}
                flyDelta={
                  flyingCard?.wordId === word.id
                    ? { dx: flyingCard.dx, dy: flyingCard.dy }
                    : null
                }
                onSpeakWord={(w) => {
                  AudioManager.unlock();
                  AudioManager.playWord(w);
                }}
                onDragStart={() => {
                  AudioManager.unlock();
                  AudioManager.playUiPop(settings.soundEffectsEnabled);
                }}
                onDragMove={handleDragMove}
                onDragEnd={handleDragEnd}
                onTapFeed={handleTapFeed}
              />
            ))}
          </div>
        </div>
      )}

      {celebrating && (
        <>
          <ConfettiOverlay />
          <div className="relative z-40 flex flex-col items-center text-center space-y-5 animate-pop-in">
            <div className="text-7xl sm:text-8xl animate-bounce">🍲✨</div>
            <h1 className="text-5xl sm:text-6xl font-black text-slate-800">המרק מוכן! 🎉</h1>
            <p className="text-xl sm:text-2xl font-bold text-purple-600">
              כל הכבוד! מצאתם את כל החרוזים!
            </p>
            <ProgressBar completed={TOTAL_ROUNDS} total={TOTAL_ROUNDS} />
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={startNewSession}
                className="rounded-full bg-gradient-to-b from-purple-500 to-fuchsia-500 px-10 py-4 text-2xl font-black text-white shadow-lg border-4 border-white hover:scale-105 active:scale-95 transition"
              >
                לשחק שוב ✨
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
