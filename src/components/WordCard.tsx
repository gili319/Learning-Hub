import React, { useRef, useState } from 'react';
import type { WordItem } from '../types/game';

interface WordCardProps {
  word: WordItem;
  showWordText: boolean;
  disabled: boolean;
  isNudging: boolean;
  isHidden: boolean;
  flyDelta: { dx: number; dy: number } | null;
  onSpeakWord: (word: WordItem) => void;
  onDragStart: (word: WordItem) => void;
  onDragMove: (word: WordItem, clientX: number, clientY: number) => void;
  onDragEnd: (
    word: WordItem,
    clientX: number,
    clientY: number,
    cardCenter: { x: number; y: number },
  ) => void;
  onTapFeed: (word: WordItem, cardCenter: { x: number; y: number }) => void;
}

const DRAG_THRESHOLD_PX = 10;

export const WordCard: React.FC<WordCardProps> = ({
  word,
  showWordText,
  disabled,
  isNudging,
  isHidden,
  flyDelta,
  onSpeakWord,
  onDragStart,
  onDragMove,
  onDragEnd,
  onTapFeed,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isSpeakingPulse, setIsSpeakingPulse] = useState(false);

  const pointerState = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    hasCrossedThreshold: boolean;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    hasCrossedThreshold: false,
  });

  const getCardCenter = (): { x: number; y: number } => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return { x: window.innerWidth / 2, y: window.innerHeight * 0.75 };
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  };

  const handleSpeakerClick = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
    setIsSpeakingPulse(true);
    onSpeakWord(word);
    window.setTimeout(() => setIsSpeakingPulse(false), 650);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || isHidden || flyDelta) return;
    // Ignore right-click
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const target = e.target as HTMLElement;
    if (target.closest('[data-speaker-btn="true"]')) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    pointerState.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      hasCrossedThreshold: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = pointerState.current;
    if (state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (!state.hasCrossedThreshold && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
      state.hasCrossedThreshold = true;
      setIsDragging(true);
      onDragStart(word);
    }

    if (state.hasCrossedThreshold) {
      setDragOffset({ x: dx, y: dy });
      onDragMove(word, e.clientX, e.clientY);
    }
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const state = pointerState.current;
    if (state.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const wasDragging = state.hasCrossedThreshold;
    pointerState.current.pointerId = null;
    pointerState.current.hasCrossedThreshold = false;

    const center = getCardCenter();
    setIsDragging(false);
    setDragOffset({ x: 0, y: 0 });

    if (cancelled) {
      if (wasDragging) {
        onDragEnd(word, -9999, -9999, center);
      }
      return;
    }

    if (wasDragging) {
      onDragEnd(word, e.clientX, e.clientY, center);
    } else if (!disabled && !isHidden) {
      onTapFeed(word, center);
    }
  };

  // Compute inline transform for either active dragging or smooth fly-to-mouth animation
  let transformStyle: React.CSSProperties = {};
  if (flyDelta) {
    transformStyle = {
      transform: `translate3d(${flyDelta.dx}px, ${flyDelta.dy}px, 0) scale(0.32) rotate(-8deg)`,
      opacity: 0.15,
      transition: 'transform 420ms cubic-bezier(0.32, 0.08, 0.24, 1), opacity 360ms ease-in 80ms',
      zIndex: 50,
    };
  } else if (isDragging) {
    const tilt = Math.max(-10, Math.min(10, dragOffset.x * 0.06));
    transformStyle = {
      transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) scale(1.09) rotate(${tilt}deg)`,
      transition: 'none',
      zIndex: 50,
    };
  } else {
    transformStyle = {
      transform: 'translate3d(0, 0, 0) scale(1)',
      transition: 'transform 280ms cubic-bezier(0.34, 1.56, 0.64, 1)',
    };
  }

  return (
    <div
      ref={cardRef}
      role="button"
      tabIndex={disabled || isHidden ? -1 : 0}
      aria-label={`כרטיס ${word.word}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishPointer(e, false)}
      onPointerCancel={(e) => finishPointer(e, true)}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled && !isHidden && !flyDelta) {
          e.preventDefault();
          onTapFeed(word, getCardCenter());
        }
      }}
      style={{
        touchAction: 'none',
        ...transformStyle,
      }}
      className={`relative flex flex-col items-center justify-center rounded-[28px] border-4 bg-white/95 px-3 py-4 sm:px-5 sm:py-6 shadow-[0_10px_25px_rgba(15,23,42,0.08)] select-none cursor-grab active:cursor-grabbing ${
        isDragging
          ? 'border-teal-400 shadow-[0_20px_38px_rgba(20,184,166,0.28)]'
          : isNudging
            ? 'border-amber-300 bg-amber-50/70 animate-card-nudge'
            : 'border-white hover:border-teal-200 hover:shadow-[0_14px_30px_rgba(15,23,42,0.12)]'
      } ${isHidden ? 'opacity-0 pointer-events-none scale-75' : ''}`}
    >
      {/* Small speaker button in the top corner to hear the word before deciding */}
      <button
        type="button"
        data-speaker-btn="true"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={handleSpeakerClick}
        aria-label={`השמע את המילה ${word.word}`}
        title="השמע מילה"
        className={`absolute top-2.5 left-2.5 z-10 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border-2 border-sky-200 bg-sky-50 text-sky-600 shadow-sm transition-all hover:bg-sky-100 hover:scale-105 active:scale-95 ${
          isSpeakingPulse ? 'ring-4 ring-sky-200 scale-110 bg-sky-100' : ''
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" opacity="0.2" />
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </svg>
      </button>

      {/* Crisp oversized emoji */}
      <div
        className={`flex items-center justify-center leading-none pointer-events-none ${
          showWordText
            ? 'mt-2 h-24 w-24 sm:h-28 sm:w-28 text-[4.5rem] sm:text-[5.5rem]'
            : 'my-3 h-28 w-28 sm:h-36 sm:w-36 text-[5.25rem] sm:text-[6.5rem]'
        }`}
        aria-hidden="true"
      >
        {word.emoji}
      </div>

      {/* Optional Hebrew word with Nikud */}
      {showWordText && (
        <span className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-wide text-slate-700 pointer-events-none">
          {word.word}
        </span>
      )}
    </div>
  );
};
