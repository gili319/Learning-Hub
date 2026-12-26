import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AudioManager } from '../audio/AudioManager';
import { ConfettiOverlay } from '../components/ConfettiOverlay';
import { GameLayout } from '../components/GameLayout';
import { ProgressBar } from '../components/ProgressBar';
import type { ParentSettings } from '../types/game';
import { type DetectiveRoundData, generateDetectiveRound } from '../utils/gameLogic';

interface LetterDetectiveGameProps {
  settings: ParentSettings;
  onRecordCorrect: (sessionFinished: boolean) => void;
  onHome: () => void;
}

type SceneId = 'park' | 'playroom' | 'ocean';

interface SlotCoord {
  xPct: number;
  yPct: number;
}

const SCENES: readonly { id: SceneId; label: string; slots: readonly SlotCoord[] }[] = [
  {
    id: 'park',
    label: 'פארק 🌳',
    // 12 non-overlapping natural placements (clouds, trees, sun, hill, rocks, pond, bushes)
    slots: [
      { xPct: 16, yPct: 18 },
      { xPct: 48, yPct: 15 },
      { xPct: 82, yPct: 20 },
      { xPct: 28, yPct: 38 },
      { xPct: 68, yPct: 37 },
      { xPct: 13, yPct: 58 },
      { xPct: 46, yPct: 56 },
      { xPct: 84, yPct: 58 },
      { xPct: 26, yPct: 79 },
      { xPct: 54, yPct: 82 },
      { xPct: 76, yPct: 80 },
      { xPct: 62, yPct: 22 },
    ],
  },
  {
    id: 'playroom',
    label: 'חדר משחקים 🧸',
    slots: [
      { xPct: 18, yPct: 18 },
      { xPct: 50, yPct: 17 },
      { xPct: 82, yPct: 19 },
      { xPct: 22, yPct: 42 },
      { xPct: 52, yPct: 40 },
      { xPct: 80, yPct: 42 },
      { xPct: 14, yPct: 67 },
      { xPct: 38, yPct: 63 },
      { xPct: 65, yPct: 65 },
      { xPct: 87, yPct: 68 },
      { xPct: 30, yPct: 84 },
      { xPct: 72, yPct: 84 },
    ],
  },
  {
    id: 'ocean',
    label: 'מתחת לים 🐠',
    slots: [
      { xPct: 17, yPct: 18 },
      { xPct: 48, yPct: 16 },
      { xPct: 80, yPct: 20 },
      { xPct: 30, yPct: 38 },
      { xPct: 66, yPct: 36 },
      { xPct: 14, yPct: 56 },
      { xPct: 47, yPct: 58 },
      { xPct: 83, yPct: 55 },
      { xPct: 25, yPct: 80 },
      { xPct: 54, yPct: 83 },
      { xPct: 78, yPct: 80 },
      { xPct: 36, yPct: 22 },
    ],
  },
];

const SceneBackdrop: React.FC<{ sceneId: SceneId }> = ({ sceneId }) => {
  if (sceneId === 'park') {
    return (
      <svg viewBox="0 0 800 480" preserveAspectRatio="none" className="h-full w-full">
        <rect width="800" height="480" fill="#BAE6FD" />
        {/* Warm sun */}
        <circle cx="700" cy="80" r="46" fill="#FDE047" />
        {/* Fluffy clouds */}
        <g fill="#FFFFFF" opacity="0.92">
          <ellipse cx="140" cy="86" rx="58" ry="26" />
          <ellipse cx="170" cy="76" rx="40" ry="22" />
          <ellipse cx="390" cy="72" rx="64" ry="28" />
          <ellipse cx="430" cy="64" rx="42" ry="22" />
        </g>
        {/* Rolling hills */}
        <path d="M0 290 Q220 210 460 280 T800 265 L800 480 L0 480 Z" fill="#86EFAC" />
        <path d="M0 350 Q280 295 560 350 T800 330 L800 480 L0 480 Z" fill="#4ADE80" />
        {/* Cute trees */}
        <rect x="208" y="195" width="26" height="90" rx="8" fill="#92400E" />
        <circle cx="221" cy="180" r="64" fill="#22C55E" />
        <rect x="530" y="190" width="26" height="95" rx="8" fill="#92400E" />
        <circle cx="543" cy="175" r="68" fill="#16A34A" />
        {/* Pond */}
        <ellipse cx="430" cy="400" rx="115" ry="40" fill="#38BDF8" opacity="0.8" />
        {/* Rocks & bushes */}
        <ellipse cx="110" cy="295" rx="50" ry="30" fill="#15803D" />
        <ellipse cx="670" cy="290" rx="56" ry="32" fill="#22C55E" />
        <ellipse cx="210" cy="390" rx="44" ry="24" fill="#94A3B8" />
        <ellipse cx="620" cy="395" rx="48" ry="24" fill="#94A3B8" />
      </svg>
    );
  }

  if (sceneId === 'playroom') {
    return (
      <svg viewBox="0 0 800 480" preserveAspectRatio="none" className="h-full w-full">
        {/* Cozy pastel wall */}
        <rect width="800" height="340" fill="#FEF3C7" />
        {/* Warm wooden floor */}
        <rect y="340" width="800" height="140" fill="#FDE68A" />
        {/* Sunny window */}
        <rect x="315" y="42" width="170" height="130" rx="16" fill="#BAE6FD" stroke="#FFFFFF" strokeWidth="10" />
        <line x1="400" y1="42" x2="400" y2="172" stroke="#FFFFFF" strokeWidth="8" />
        <line x1="315" y1="107" x2="485" y2="107" stroke="#FFFFFF" strokeWidth="8" />
        {/* Wall shelves */}
        <rect x="65" y="135" width="160" height="14" rx="7" fill="#D97706" />
        <rect x="575" y="135" width="160" height="14" rx="7" fill="#D97706" />
        {/* Toy cabinet */}
        <rect x="75" y="220" width="180" height="120" rx="16" fill="#FB923C" />
        <rect x="550" y="220" width="180" height="120" rx="16" fill="#60A5FA" />
        {/* Colorful round rug */}
        <ellipse cx="400" cy="405" rx="220" ry="52" fill="#F472B6" opacity="0.65" />
        <ellipse cx="400" cy="405" rx="160" ry="34" fill="#A78BFA" opacity="0.65" />
        {/* Beanbag */}
        <ellipse cx="140" cy="375" rx="68" ry="42" fill="#34D399" />
        <ellipse cx="660" cy="380" rx="68" ry="42" fill="#FBBF24" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 800 480" preserveAspectRatio="none" className="h-full w-full">
      {/* Bright ocean gradient */}
      <defs>
        <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <rect width="800" height="480" fill="url(#seaGrad)" />
      {/* Sandy ocean floor */}
      <path d="M0 370 Q240 330 480 375 T800 355 L800 480 L0 480 Z" fill="#FDE68A" />
      {/* Floating bubbles */}
      <g fill="#E0F2FE" opacity="0.45">
        <circle cx="140" cy="95" r="26" />
        <circle cx="385" cy="78" r="32" />
        <circle cx="645" cy="98" r="28" />
        <circle cx="290" cy="112" r="22" />
      </g>
      {/* Seaweed */}
      <path d="M85 440 Q65 360 95 290 Q115 240 85 190" stroke="#10B981" strokeWidth="18" strokeLinecap="round" fill="none" />
      <path d="M705 440 Q730 350 695 280 Q675 230 710 185" stroke="#10B981" strokeWidth="18" strokeLinecap="round" fill="none" />
      {/* Friendly fish silhouettes */}
      <ellipse cx="240" cy="185" rx="48" ry="28" fill="#FB923C" />
      <polygon points="285,185 316,162 316,208" fill="#FB923C" />
      <ellipse cx="530" cy="175" rx="50" ry="28" fill="#F472B6" />
      <polygon points="482,175 450,152 450,198" fill="#F472B6" />
      {/* Coral & treasure chest */}
      <ellipse cx="200" cy="390" rx="56" ry="30" fill="#FB7185" />
      <rect x="380" y="348" width="110" height="72" rx="14" fill="#B45309" />
      <rect x="380" y="376" width="110" height="10" fill="#FBBF24" />
      <ellipse cx="625" cy="390" rx="54" ry="30" fill="#A78BFA" />
    </svg>
  );
};

export const LetterDetectiveGame: React.FC<LetterDetectiveGameProps> = ({
  settings,
  onRecordCorrect,
  onHome,
}) => {
  const [sceneIndex, setSceneIndex] = useState(0);
  const scene = SCENES[sceneIndex % SCENES.length];

  const [round, setRound] = useState<DetectiveRoundData>(() =>
    generateDetectiveRound(settings, scene.slots.length),
  );
  const [foundIds, setFoundIds] = useState<Set<string>>(new Set());
  const [justFoundId, setJustFoundId] = useState<string | null>(null);
  const [wigglingId, setWigglingId] = useState<string | null>(null);
  const [celebrating, setCelebrating] = useState(false);

  const timersRef = useRef<number[]>([]);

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

  const playTargetLetter = useCallback((letter: string) => {
    AudioManager.playLetterByChar(letter);
  }, []);

  useEffect(() => {
    schedule(() => playTargetLetter(round.targetLetter), 300);
    return () => {
      clearTimers();
      AudioManager.stopAllVoice();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startNextScene = useCallback(() => {
    clearTimers();
    AudioManager.unlock();
    AudioManager.playUiPop(settings.soundEffectsEnabled);
    const nextSceneIdx = (sceneIndex + 1) % SCENES.length;
    setSceneIndex(nextSceneIdx);
    const nextRound = generateDetectiveRound(
      settings,
      SCENES[nextSceneIdx].slots.length,
      round.targetLetter,
    );
    setRound(nextRound);
    setFoundIds(new Set());
    setJustFoundId(null);
    setWigglingId(null);
    setCelebrating(false);

    schedule(() => playTargetLetter(nextRound.targetLetter), 300);
  }, [clearTimers, playTargetLetter, round.targetLetter, sceneIndex, schedule, settings]);

  const handleTokenTap = (token: DetectiveRoundData['tokens'][number]) => {
    if (celebrating || foundIds.has(token.id)) return;
    AudioManager.unlock();

    if (token.isTarget) {
      const nextFound = new Set(foundIds);
      nextFound.add(token.id);
      setFoundIds(nextFound);
      setJustFoundId(token.id);
      AudioManager.playDing(settings.soundEffectsEnabled);

      const allFound = nextFound.size >= 5;
      onRecordCorrect(allFound);

      schedule(() => setJustFoundId(null), 650);

      if (allFound) {
        schedule(() => {
          setCelebrating(true);
          AudioManager.playVictory(settings.soundEffectsEnabled, 'כל הכבוד בלשית! מצאת את כל האותיות!');
        }, 700);
      }
    } else {
      // Gentle wiggle + speak the distractor letter without penalty
      setWigglingId(token.id);
      AudioManager.playBoing(settings.soundEffectsEnabled);
      AudioManager.playLetterByChar(token.letter);
      schedule(() => setWigglingId(null), 500);
    }
  };

  return (
    <GameLayout
      title="בלש האותיות"
      progress={!celebrating ? { completed: foundIds.size, total: 5 } : undefined}
      onHome={() => {
        clearTimers();
        AudioManager.stopAllVoice();
        onHome();
      }}
      onReplayAudio={!celebrating ? () => playTargetLetter(round.targetLetter) : undefined}
    >
      {!celebrating && (
        <div className="flex w-full max-w-4xl flex-col items-center gap-3 sm:gap-4">
          {/* Detective Magnifying Glass Target Badge */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => playTargetLetter(round.targetLetter)}
              className="flex items-center gap-3 rounded-full border-4 border-amber-300 bg-white px-6 py-2 shadow-md hover:scale-105 active:scale-95 transition"
            >
              <span className="text-3xl sm:text-4xl">🔎</span>
              <span className="text-lg sm:text-xl font-extrabold text-slate-600">
                מחפשים את האות:
              </span>
              <span className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-amber-100 text-4xl sm:text-5xl font-black text-slate-900">
                {round.targetDisplay}
              </span>
            </button>

            <span className="rounded-full bg-white/85 px-3.5 py-1.5 text-sm font-bold text-slate-600 shadow-sm border border-white">
              {scene.label}
              {settings.detectiveVisualTwinMode ? ' • אתגר אותיות דומות' : ''}
            </span>
          </div>

          {/* Illustrated Interactive Scene */}
          <div className="relative w-full aspect-[16/10] max-h-[62vh] rounded-[32px] border-4 border-white shadow-xl overflow-hidden select-none">
            <SceneBackdrop sceneId={scene.id} />

            {/* Hidden High-Contrast Letters */}
            {round.tokens.map((token) => {
              const slot = scene.slots[token.slotIndex];
              if (!slot) return null;
              const isFound = foundIds.has(token.id);
              const isJustFound = justFoundId === token.id;
              const isWiggling = wigglingId === token.id;

              return (
                <button
                  key={token.id}
                  type="button"
                  onClick={() => handleTokenTap(token)}
                  style={{ left: `${slot.xPct}%`, top: `${slot.yPct}%` }}
                  aria-label={`אות ${token.displayLetter}`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-12 w-12 sm:h-16 sm:w-16 items-center justify-center rounded-full border-[3px] text-3xl sm:text-4xl font-black shadow-md transition-all duration-200 ${
                    isFound
                      ? 'border-yellow-200 bg-gradient-to-b from-yellow-300 to-amber-400 text-slate-900 ring-4 ring-yellow-200/80 scale-110'
                      : 'border-white/95 bg-white/92 text-slate-800 hover:scale-110 active:scale-95'
                  } ${isWiggling ? 'animate-card-nudge' : ''}`}
                >
                  {token.displayLetter}
                  {/* Magnifying glass zoom burst on discovery */}
                  {isJustFound && (
                    <span className="pointer-events-none absolute -top-5 -right-4 text-3xl sm:text-4xl animate-pop-in">
                      🔎✨
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {celebrating && (
        <>
          <ConfettiOverlay />
          <div className="relative z-40 flex flex-col items-center text-center space-y-5 animate-pop-in">
            <div className="text-7xl sm:text-8xl animate-bounce">🔎⭐</div>
            <h1 className="text-5xl sm:text-6xl font-black text-slate-800">
              כל הכבוד בלשית! 🎉
            </h1>
            <p className="text-xl sm:text-2xl font-bold text-amber-600">
              מצאת את כל 5 האותיות <span className="font-black text-slate-800">{round.targetDisplay}</span>!
            </p>
            <ProgressBar completed={5} total={5} />
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={startNextScene}
                className="rounded-full bg-gradient-to-b from-amber-400 to-yellow-500 px-10 py-4 text-2xl font-black text-white shadow-lg border-4 border-white hover:scale-105 active:scale-95 transition"
              >
                תמונה חדשה 🔎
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
