import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AudioManager } from '../audio/AudioManager';
import { ConfettiOverlay } from '../components/ConfettiOverlay';
import { GameLayout } from '../components/GameLayout';
import { MONSTER_SKINS, Monster } from '../components/Monster';
import { ProgressBar } from '../components/ProgressBar';
import { WordCard } from '../components/WordCard';
import type {
  MonsterMood,
  MonsterSkin,
  ParentSettings,
  RoundData,
  WordItem,
} from '../types/game';
import { TOTAL_ROUNDS, generateSessionRounds } from '../utils/gameLogic';

interface SoundMonsterGameProps {
  settings: ParentSettings;
  onUpdateSkin: (skin: MonsterSkin) => void;
  onRecordCorrect: (sessionFinished: boolean) => void;
  onHome: () => void;
}

export const SoundMonsterGame: React.FC<SoundMonsterGameProps> = ({
  settings,
  onUpdateSkin,
  onRecordCorrect,
  onHome,
}) => {
  const [rounds, setRounds] = useState<RoundData[]>(() => generateSessionRounds(settings));
  const [roundIndex, setRoundIndex] = useState(0);
  const [completedRounds, setCompletedRounds] = useState(0);
  const [celebrating, setCelebrating] = useState(false);

  const [monsterMood, setMonsterMood] = useState<MonsterMood>('idle');
  const [lookTarget, setLookTarget] = useState<{ x: number; y: number } | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    kind: 'happy' | 'retry';
    text: string;
  } | null>(null);

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [flyingCard, setFlyingCard] = useState<{
    wordId: string;
    dx: number;
    dy: number;
  } | null>(null);
  const [eatenWordId, setEatenWordId] = useState<string | null>(null);
  const [nudgingWordId, setNudgingWordId] = useState<string | null>(null);

  const mouthRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);

  const currentRound = rounds[roundIndex];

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

  // Auto-play first round prompt on mount
  useEffect(() => {
    const first = rounds[0];
    if (first) {
      scheduleTimer(() => {
        AudioManager.playRoundPrompt(first.targetLetter);
      }, 280);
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

    const freshRounds = generateSessionRounds(settings);
    setRounds(freshRounds);
    setRoundIndex(0);
    setCompletedRounds(0);
    setCelebrating(false);
    setEatenWordId(null);
    setFlyingCard(null);
    setNudgingWordId(null);
    setIsEvaluating(false);
    setFeedbackBanner(null);
    setMonsterMood('idle');

    scheduleTimer(() => {
      if (freshRounds[0]) {
        AudioManager.playRoundPrompt(freshRounds[0].targetLetter);
      }
    }, 280);
  }, [clearScheduledTimers, scheduleTimer, settings]);

  const replayPrompt = useCallback(() => {
    if (!currentRound || celebrating) return;
    AudioManager.unlock();
    AudioManager.playRoundPrompt(currentRound.targetLetter);
  }, [celebrating, currentRound]);

  const getMouthCenter = (): { x: number; y: number } => {
    const rect = mouthRef.current?.getBoundingClientRect();
    if (!rect) {
      return { x: window.innerWidth / 2, y: window.innerHeight * 0.36 };
    }
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  };

  const evaluateChoice = useCallback(
    (chosenWord: WordItem) => {
      if (!currentRound) return;

      const isCorrect = chosenWord.letter === currentRound.targetLetter.letter;

      if (isCorrect) {
        setEatenWordId(chosenWord.id);
        setFlyingCard(null);
        setMonsterMood('happy');
        setFeedbackBanner({ kind: 'happy', text: `יאמי! ${chosenWord.word}! ⭐` });

        const nextCompleted = completedRounds + 1;
        setCompletedRounds(nextCompleted);
        const isDone = nextCompleted >= TOTAL_ROUNDS;
        onRecordCorrect(isDone);

        AudioManager.playCorrectFeedback(settings.soundEffectsEnabled, 'monster');

        scheduleTimer(() => {
          setFeedbackBanner(null);
          if (isDone) {
            setMonsterMood('celebrating');
            setCelebrating(true);
            setIsEvaluating(false);
            AudioManager.playVictory(settings.soundEffectsEnabled, 'יש! המפלצת שבעה! כל הכבוד!');
          } else {
            const nextIdx = roundIndex + 1;
            setRoundIndex(nextIdx);
            setEatenWordId(null);
            setMonsterMood('idle');
            setIsEvaluating(false);

            const upcomingRound = rounds[nextIdx];
            if (upcomingRound) {
              scheduleTimer(() => {
                AudioManager.playRoundPrompt(upcomingRound.targetLetter);
              }, 260);
            }
          }
        }, 1750);
      } else {
        setFlyingCard(null);
        setNudgingWordId(chosenWord.id);
        setMonsterMood('wrong');
        setFeedbackBanner({ kind: 'retry', text: 'אופס, צליל אחר! בואו ננסה שוב 💛' });
        AudioManager.playWrongFeedback(settings.soundEffectsEnabled);

        scheduleTimer(() => setNudgingWordId(null), 520);
        scheduleTimer(() => {
          setMonsterMood('idle');
          setIsEvaluating(false);
        }, 1050);
        scheduleTimer(() => setFeedbackBanner(null), 2100);
      }
    },
    [
      completedRounds,
      currentRound,
      onRecordCorrect,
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

      const mouth = getMouthCenter();
      setIsEvaluating(true);
      setMonsterMood('anticipating');
      setFlyingCard({
        wordId: word.id,
        dx: mouth.x - cardCenter.x,
        dy: mouth.y - cardCenter.y,
      });

      scheduleTimer(() => {
        evaluateChoice(word);
      }, 390);
    },
    [celebrating, evaluateChoice, isEvaluating, scheduleTimer, settings.soundEffectsEnabled],
  );

  const handleDragStart = useCallback(() => {
    AudioManager.unlock();
    AudioManager.playUiPop(settings.soundEffectsEnabled);
  }, [settings.soundEffectsEnabled]);

  const handleDragMove = useCallback(
    (_word: WordItem, clientX: number, clientY: number) => {
      setLookTarget({ x: clientX, y: clientY });
      const mouth = getMouthCenter();
      const dist = Math.hypot(clientX - mouth.x, clientY - mouth.y);
      setMonsterMood(dist < 220 ? 'anticipating' : 'idle');
    },
    [],
  );

  const handleDragEnd = useCallback(
    (
      word: WordItem,
      clientX: number,
      clientY: number,
      _cardCenter: { x: number; y: number },
    ) => {
      setLookTarget(null);
      if (isEvaluating || celebrating) {
        setMonsterMood('idle');
        return;
      }

      const mouth = getMouthCenter();
      const dist = Math.hypot(clientX - mouth.x, clientY - mouth.y);
      if (dist <= 170) {
        setIsEvaluating(true);
        evaluateChoice(word);
      } else {
        setMonsterMood('idle');
      }
    },
    [celebrating, evaluateChoice, isEvaluating],
  );

  const handleSpeakWord = useCallback((word: WordItem) => {
    AudioManager.unlock();
    AudioManager.playWord(word);
  }, []);

  const skinPicker = (
    <div
      className="flex items-center gap-1.5 rounded-full bg-white/85 p-1.5 shadow-sm border-2 border-white backdrop-blur-sm"
      role="group"
      aria-label="בחירת צבע למפלצת"
    >
      {(['teal', 'purple', 'orange'] as MonsterSkin[]).map((skin) => {
        const active = settings.monsterSkin === skin;
        return (
          <button
            key={skin}
            type="button"
            onClick={() => {
              AudioManager.unlock();
              AudioManager.playUiPop(settings.soundEffectsEnabled);
              onUpdateSkin(skin);
            }}
            aria-label={`מפלצת בצבע ${MONSTER_SKINS[skin].name}`}
            title={`מפלצת ${MONSTER_SKINS[skin].name}`}
            className={`h-7 w-7 sm:h-8 sm:w-8 rounded-full transition-transform ${
              active
                ? 'scale-110 ring-[3px] ring-slate-700 ring-offset-2 shadow-md'
                : 'opacity-80 hover:opacity-100 hover:scale-105'
            }`}
            style={{ backgroundColor: MONSTER_SKINS[skin].bodyMain }}
          />
        );
      })}
    </div>
  );

  return (
    <GameLayout
      title="מפלצת הצלילים"
      progress={!celebrating ? { completed: completedRounds, total: TOTAL_ROUNDS } : undefined}
      extraHeaderLeft={skinPicker}
      onHome={() => {
        clearScheduledTimers();
        AudioManager.stopAllVoice();
        onHome();
      }}
      onReplayAudio={!celebrating ? replayPrompt : undefined}
    >
      {!celebrating && currentRound && (
        <div className="flex w-full flex-col items-center justify-between gap-4 sm:gap-6">
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={replayPrompt}
              aria-label={
                settings.showTargetLetter
                  ? `הצליל של האות ${currentRound.targetLetter.hebrewName} — לחצו לשמיעה שוב`
                  : 'השמע שוב את צליל המטרה'
              }
              className="group relative mb-3 flex items-center gap-3.5 rounded-[30px] border-4 border-amber-200 bg-white px-7 py-3 sm:px-9 sm:py-3.5 shadow-[0_10px_24px_rgba(245,158,11,0.16)] transition hover:scale-105 active:scale-95"
            >
              <span className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600 animate-sound-pulse">
                <svg
                  viewBox="0 0 24 24"
                  className="h-7 w-7 sm:h-8 sm:w-8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" opacity="0.22" />
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              </span>

              {settings.showTargetLetter ? (
                <span className="text-6xl sm:text-7xl font-black leading-none text-slate-800 px-1">
                  {currentRound.targetLetter.displayLetter}
                </span>
              ) : (
                <span className="text-xl sm:text-2xl font-extrabold text-slate-700 px-2">
                  הקשיבו לצליל!
                </span>
              )}

              <span
                aria-hidden="true"
                className="absolute -bottom-3 left-1/2 -translate-x-1/2 h-5 w-5 rotate-45 border-b-4 border-r-4 border-amber-200 bg-white"
              />
            </button>

            <Monster
              skin={settings.monsterSkin}
              mood={monsterMood}
              lookTarget={lookTarget}
              mouthRef={mouthRef}
              onTap={replayPrompt}
            />

            <div className="h-10 flex items-center justify-center mt-1">
              {feedbackBanner ? (
                <div
                  className={`rounded-full px-5 py-1.5 text-base sm:text-lg font-extrabold shadow-sm animate-pop-in ${
                    feedbackBanner.kind === 'happy'
                      ? 'bg-emerald-100 text-emerald-800 border-2 border-emerald-200'
                      : 'bg-amber-100 text-amber-900 border-2 border-amber-200'
                  }`}
                >
                  {feedbackBanner.text}
                </div>
              ) : (
                <p className="text-sm sm:text-base font-bold text-slate-400">
                  גררו כרטיס לפה של המפלצת או לחצו עליו
                </p>
              )}
            </div>
          </div>

          <div className="grid w-full max-w-2xl grid-cols-3 gap-3 sm:gap-5 px-1">
            {currentRound.choices.map((word) => (
              <WordCard
                key={`${roundIndex}-${word.id}`}
                word={word}
                showWordText={settings.showWordText}
                disabled={isEvaluating}
                isNudging={nudgingWordId === word.id}
                isHidden={eatenWordId === word.id}
                flyDelta={
                  flyingCard?.wordId === word.id
                    ? { dx: flyingCard.dx, dy: flyingCard.dy }
                    : null
                }
                onSpeakWord={handleSpeakWord}
                onDragStart={handleDragStart}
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
            <div className="space-y-2">
              <h1 className="text-5xl sm:text-6xl font-black text-slate-800 drop-shadow-sm">
                המפלצת שבעה! 🎉
              </h1>
              <p className="text-xl sm:text-2xl font-bold text-teal-600">
                כל הכבוד! מצאתם את כל הצלילים!
              </p>
            </div>

            <ProgressBar completed={TOTAL_ROUNDS} total={TOTAL_ROUNDS} />

            <Monster
              skin={settings.monsterSkin}
              mood="celebrating"
              size="large"
              onTap={() =>
                AudioManager.playVictory(settings.soundEffectsEnabled, 'יש! המפלצת שבעה! כל הכבוד!')
              }
            />

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startNewSession}
                className="rounded-full bg-gradient-to-b from-amber-400 to-orange-400 px-10 py-4 text-2xl font-black text-white shadow-[0_14px_30px_rgba(245,158,11,0.38)] border-4 border-white transition hover:scale-105 active:scale-95"
              >
                לשחק שוב 🌟
              </button>
              <button
                type="button"
                onClick={onHome}
                className="rounded-full bg-white px-7 py-4 text-xl font-extrabold text-slate-700 shadow-md border-4 border-slate-100 transition hover:scale-105 active:scale-95"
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
