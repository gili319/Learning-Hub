import React from 'react';
import { ProgressBar } from './ProgressBar';

interface GameLayoutProps {
  title: string;
  backdropClass?: string;
  progress?: { completed: number; total: number };
  extraHeaderLeft?: React.ReactNode;
  onHome: () => void;
  onReplayAudio?: () => void;
  children: React.ReactNode;
}

export const GameLayout: React.FC<GameLayoutProps> = ({
  title,
  backdropClass = 'game-backdrop',
  progress,
  extraHeaderLeft,
  onHome,
  onReplayAudio,
  children,
}) => {
  return (
    <div
      className={`${backdropClass} relative min-h-screen w-full flex flex-col justify-between overflow-hidden px-3 py-3 sm:px-6 sm:py-5`}
    >
      {/* Subtle decorative soft clouds */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div className="absolute top-12 right-[8%] h-14 w-32 rounded-full bg-white/55 blur-sm animate-float-slow" />
        <div className="absolute top-24 left-[10%] h-12 w-28 rounded-full bg-white/50 blur-sm animate-float-slow" />
      </div>

      {/* Consistent Top Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-4xl items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {/* Large Home button */}
          <button
            type="button"
            onClick={onHome}
            aria-label="חזרה לגן הצלילים"
            title="חזרה לגן הצלילים"
            className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-white/90 text-2xl sm:text-3xl shadow-sm border-2 border-white hover:scale-105 hover:bg-white active:scale-95 transition"
          >
            🏠
          </button>
          {extraHeaderLeft}
        </div>

        {/* Center progress bar or title pill */}
        <div className="flex items-center justify-center">
          {progress ? (
            <ProgressBar completed={progress.completed} total={progress.total} />
          ) : (
            <div className="rounded-full bg-white/85 px-5 py-2 text-base sm:text-lg font-extrabold text-slate-700 shadow-sm border-2 border-white">
              {title}
            </div>
          )}
        </div>

        {/* Large Replay Audio button */}
        <div className="flex items-center justify-end min-w-[3rem] sm:min-w-[3.5rem]">
          {onReplayAudio && (
            <button
              type="button"
              onClick={onReplayAudio}
              aria-label="השמע שוב"
              title="השמע שוב"
              className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-amber-100/95 text-2xl sm:text-3xl text-amber-700 shadow-sm border-2 border-white hover:bg-amber-200 hover:scale-105 active:scale-95 transition"
            >
              🔊
            </button>
          )}
        </div>
      </header>

      {/* Game Stage */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center py-2">
        {children}
      </main>

      <footer className="h-1" />
    </div>
  );
};
