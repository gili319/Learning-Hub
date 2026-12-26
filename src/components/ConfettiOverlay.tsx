import React, { useMemo } from 'react';

const CONFETTI_COLORS = [
  '#2DD4BF',
  '#FBBF24',
  '#F472B6',
  '#60A5FA',
  '#A78BFA',
  '#FB923C',
  '#34D399',
];

export const ConfettiOverlay: React.FC = () => {
  const pieces = useMemo(
    () =>
      Array.from({ length: 42 }, (_, idx) => ({
        id: idx,
        left: `${(idx * 2.4 + ((idx * 17) % 11)) % 100}%`,
        color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
        duration: `${2.6 + (idx % 5) * 0.45}s`,
        delay: `${(idx % 9) * 0.22}s`,
        width: idx % 3 === 0 ? 14 : 10,
        height: idx % 2 === 0 ? 14 : 20,
        rounded: idx % 3 === 0 ? '9999px' : '4px',
      })),
    [],
  );

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-30" aria-hidden="true">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="confetti-piece absolute top-0"
          style={
            {
              left: p.left,
              width: `${p.width}px`,
              height: `${p.height}px`,
              backgroundColor: p.color,
              borderRadius: p.rounded,
              '--fall-duration': p.duration,
              '--fall-delay': p.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
