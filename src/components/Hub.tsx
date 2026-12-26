import React, { useRef, useState } from 'react';
import { AudioManager } from '../audio/AudioManager';
import { HUB_GAMES } from '../data/wordBank';
import type { GameId, ParentSettings } from '../types/game';

interface HubProps {
  settings: ParentSettings;
  onSelectGame: (gameId: GameId) => void;
  onRequestParentGate: () => void;
  onDirectOpenParentStudio: () => void;
}

const HOLD_DURATION_MS = 2000;

const GameArtwork: React.FC<{ gameId: GameId; emoji: string }> = ({ gameId, emoji }) => {
  if (gameId === 'sound-monster') {
    return (
      <svg viewBox="0 0 96 96" className="h-20 w-20 sm:h-24 sm:w-24 drop-shadow-sm">
        <path d="M26 24 Q18 10 28 8 Q35 10 37 22 Z" fill="#F59E0B" />
        <path d="M70 24 Q78 10 68 8 Q61 10 59 22 Z" fill="#F59E0B" />
        <path
          d="M18 54 C18 26, 30 18, 48 18 C66 18, 78 26, 78 54 C78 76, 68 86, 48 86 C28 86, 18 76, 18 54 Z"
          fill="#2DD4BF"
        />
        <ellipse cx="48" cy="70" rx="20" ry="12" fill="#FEF3C7" opacity="0.9" />
        <circle cx="36" cy="42" r="9" fill="#FFFFFF" />
        <circle cx="60" cy="42" r="9" fill="#FFFFFF" />
        <circle cx="37" cy="42" r="4.5" fill="#1E293B" />
        <circle cx="61" cy="42" r="4.5" fill="#1E293B" />
        <path
          d="M35 60 Q48 72 61 60"
          stroke="#1E293B"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }
  if (gameId === 'rhyme-cauldron') {
    return (
      <svg viewBox="0 0 96 96" className="h-20 w-20 sm:h-24 sm:w-24 drop-shadow-sm">
        <circle cx="38" cy="24" r="6" fill="#E879F9" opacity="0.85" />
        <circle cx="54" cy="18" r="8" fill="#A855F7" opacity="0.75" />
        <circle cx="62" cy="30" r="5" fill="#38BDF8" opacity="0.85" />
        <ellipse cx="48" cy="42" rx="28" ry="8" fill="#C084FC" />
        <path d="M22 42 C18 68, 28 82, 48 82 C68 82, 78 68, 74 42 Z" fill="#334155" />
        <ellipse cx="48" cy="42" rx="29" ry="7" fill="none" stroke="#1E293B" strokeWidth="4" />
        <circle cx="48" cy="60" r="8" fill="#FDE047" opacity="0.25" />
        <path d="M44 60 L48 52 L52 60 L48 68 Z" fill="#FDE047" />
      </svg>
    );
  }
  if (gameId === 'frog-bridge') {
    return (
      <svg viewBox="0 0 96 96" className="h-20 w-20 sm:h-24 sm:w-24 drop-shadow-sm">
        <ellipse cx="48" cy="78" rx="34" ry="10" fill="#4ADE80" />
        <path d="M48 78 L78 72 L76 82 Z" fill="#BAE6FD" />
        <circle cx="35" cy="34" r="11" fill="#22C55E" />
        <circle cx="61" cy="34" r="11" fill="#22C55E" />
        <circle cx="35" cy="34" r="6.5" fill="#FFFFFF" />
        <circle cx="61" cy="34" r="6.5" fill="#FFFFFF" />
        <circle cx="36" cy="34" r="3.5" fill="#1E293B" />
        <circle cx="62" cy="34" r="3.5" fill="#1E293B" />
        <ellipse cx="48" cy="56" rx="24" ry="19" fill="#22C55E" />
        <ellipse cx="48" cy="62" rx="16" ry="10" fill="#DCFCE7" />
        <path d="M36 56 Q48 65 60 56" stroke="#14532D" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (gameId === 'sorting-trucks') {
    return (
      <svg viewBox="0 0 96 96" className="h-20 w-20 sm:h-24 sm:w-24 drop-shadow-sm">
        <rect x="34" y="32" width="46" height="32" rx="8" fill="#FB923C" />
        <path d="M14 44 L36 44 L36 64 L14 64 Z" fill="#F59E0B" />
        <path d="M18 44 L24 32 L36 32 L36 44 Z" fill="#F59E0B" />
        <polygon points="21,42 25,35 33,35 33,42" fill="#E0F2FE" />
        <rect x="12" y="60" width="70" height="8" rx="4" fill="#475569" />
        <circle cx="28" cy="70" r="10" fill="#1E293B" />
        <circle cx="28" cy="70" r="4" fill="#CBD5E1" />
        <circle cx="66" cy="70" r="10" fill="#1E293B" />
        <circle cx="66" cy="70" r="4" fill="#CBD5E1" />
      </svg>
    );
  }
  if (gameId === 'syllable-rocket') {
    return (
      <svg viewBox="0 0 96 96" className="h-20 w-20 sm:h-24 sm:w-24 drop-shadow-sm">
        <path d="M48 12 C62 24, 66 44, 64 66 L32 66 C30 44, 34 24, 48 12 Z" fill="#F8FAFC" stroke="#38BDF8" strokeWidth="3" />
        <path d="M48 12 C56 18, 60 26, 62 32 L34 32 C36 26, 40 18, 48 12 Z" fill="#F43F5E" />
        <circle cx="48" cy="46" r="10" fill="#38BDF8" stroke="#0284C7" strokeWidth="3" />
        <path d="M32 54 L18 70 L32 66 Z" fill="#6366F1" />
        <path d="M64 54 L78 70 L64 66 Z" fill="#6366F1" />
        <path d="M40 68 Q48 88 56 68 Z" fill="#F59E0B" />
      </svg>
    );
  }
  if (gameId === 'last-train-car') {
    return (
      <svg viewBox="0 0 96 96" className="h-20 w-20 sm:h-24 sm:w-24 drop-shadow-sm">
        <circle cx="68" cy="20" r="6" fill="#E2E8F0" />
        <circle cx="58" cy="14" r="8" fill="#F1F5F9" />
        <rect x="64" y="28" width="10" height="16" rx="3" fill="#475569" />
        <rect x="20" y="38" width="58" height="28" rx="8" fill="#F43F5E" />
        <rect x="20" y="26" width="24" height="16" rx="5" fill="#FB7185" />
        <rect x="25" y="30" width="14" height="10" rx="2" fill="#E0F2FE" />
        <circle cx="32" cy="70" r="9" fill="#1E293B" />
        <circle cx="32" cy="70" r="3.5" fill="#FDE047" />
        <circle cx="64" cy="70" r="9" fill="#1E293B" />
        <circle cx="64" cy="70" r="3.5" fill="#FDE047" />
      </svg>
    );
  }
  return (
    <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center text-6xl sm:text-7xl leading-none">
      {emoji}
    </div>
  );
};

export const Hub: React.FC<HubProps> = ({
  settings,
  onSelectGame,
  onRequestParentGate,
  onDirectOpenParentStudio,
}) => {
  const [gearHoldProgress, setGearHoldProgress] = useState(0);
  const holdIntervalRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);
  const holdTriggeredRef = useRef<boolean>(false);

  const visibleGames = HUB_GAMES.filter((g) => settings.visibleGames[g.id] !== false);
  const gamesToRender = visibleGames.length > 0 ? visibleGames : [HUB_GAMES[0]];

  const clearGearHold = () => {
    if (holdIntervalRef.current) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    setGearHoldProgress(0);
  };

  const handleGearPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    holdTriggeredRef.current = false;
    holdStartRef.current = Date.now();

    if (holdIntervalRef.current) window.clearInterval(holdIntervalRef.current);
    holdIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - holdStartRef.current;
      const pct = Math.min(1, elapsed / HOLD_DURATION_MS);
      setGearHoldProgress(pct);
      if (pct >= 1) {
        holdTriggeredRef.current = true;
        clearGearHold();
        AudioManager.stopAllVoice();
        onDirectOpenParentStudio();
      }
    }, 40);
  };

  const handleGearPointerUp = () => {
    const wasTriggered = holdTriggeredRef.current;
    clearGearHold();
    if (!wasTriggered) {
      AudioManager.stopAllVoice();
      onRequestParentGate();
    }
  };

  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - gearHoldProgress);

  return (
    <div className="game-backdrop relative min-h-screen w-full flex flex-col px-4 py-4 sm:px-8 sm:py-6 overflow-x-hidden">
      {/* Decorative clouds */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div className="absolute top-10 right-[6%] h-16 w-36 rounded-full bg-white/65 blur-sm animate-float-slow" />
        <div className="absolute top-20 left-[8%] h-14 w-32 rounded-full bg-white/55 blur-sm animate-float-slow" />
      </div>

      {/* Top Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2 rounded-full bg-white/80 px-4 py-1.5 text-sm font-bold text-teal-700 shadow-sm border border-white">
          <span>🌻</span>
          <span>100% מקומי</span>
        </div>

        {/* Toddler-proof Parent Gear Button */}
        <button
          type="button"
          onPointerDown={handleGearPointerDown}
          onPointerUp={handleGearPointerUp}
          onPointerCancel={clearGearHold}
          onPointerLeave={() => {
            if (holdIntervalRef.current) clearGearHold();
          }}
          title="אזור הורים (לחיצה ארוכה של 2 שניות או תרגיל חיבור)"
          aria-label="אזור הורים"
          className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow-sm border-2 border-white hover:text-slate-700 hover:bg-white transition active:scale-95"
        >
          {gearHoldProgress > 0 && (
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
              viewBox="0 0 48 48"
            >
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke="#14B8A6"
                strokeWidth="4"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                strokeLinecap="round"
              />
            </svg>
          )}
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </header>

      {/* Main Title */}
      <div className="relative z-10 mx-auto mt-2 mb-6 sm:mb-8 text-center">
        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-slate-800 drop-shadow-sm">
          גן הצלילים 🌈
        </h1>
        <p className="mt-1.5 text-base sm:text-xl font-bold text-slate-500">
          איזה משחק נבחר לשחק היום?
        </p>
      </div>

      {/* 7 Illustrated Game Cards Grid */}
      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {gamesToRender.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => {
                AudioManager.unlock();
                AudioManager.playUiPop(settings.soundEffectsEnabled);
                onSelectGame(game.id);
              }}
              className={`group flex flex-col items-center justify-center rounded-[32px] border-4 bg-gradient-to-b ${game.cardBg} ${game.cardBorder} p-5 sm:p-6 shadow-[0_10px_24px_rgba(15,23,42,0.07)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_16px_32px_rgba(15,23,42,0.12)] active:scale-95`}
            >
              <div className="transition-transform duration-200 group-hover:scale-110">
                <GameArtwork gameId={game.id} emoji={game.emoji} />
              </div>
              <h2 className="mt-3 text-2xl sm:text-3xl font-black text-slate-800">
                {game.title}
              </h2>
              <span
                className={`mt-2 rounded-full px-3.5 py-1 text-sm font-extrabold ${game.badgeBg}`}
              >
                {game.subtitle}
              </span>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
};
