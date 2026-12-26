import React from 'react';

interface ProgressBarProps {
  completed: number;
  total: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ completed, total }) => {
  return (
    <div
      className="flex items-center gap-2 sm:gap-3 rounded-full bg-white/85 px-4 py-2 shadow-sm border-2 border-amber-100 backdrop-blur-sm"
      aria-label={`התקדמות: ${completed} מתוך ${total}`}
    >
      {Array.from({ length: total }, (_, idx) => {
        const isFilled = idx < completed;
        const isCurrent = idx === completed;
        return (
          <div
            key={idx}
            className={`relative flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full transition-all duration-300 ${
              isFilled
                ? 'bg-amber-100 scale-105 animate-pop-in'
                : isCurrent
                  ? 'bg-teal-50 ring-2 ring-teal-300/70'
                  : 'bg-slate-100/90'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className={`h-6 w-6 sm:h-7 sm:w-7 transition-all duration-300 ${
                isFilled ? 'text-amber-400 drop-shadow-sm scale-110' : 'text-slate-300 scale-90'
              }`}
              fill="currentColor"
            >
              <path d="M12 2.2l2.92 6.26 6.88.84-5.06 4.72 1.32 6.82L12 17.44l-6.06 3.4 1.32-6.82-5.06-4.72 6.88-.84L12 2.2z" />
            </svg>
          </div>
        );
      })}
    </div>
  );
};
