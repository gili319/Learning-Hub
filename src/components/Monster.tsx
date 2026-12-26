import React, { useEffect, useRef, useState } from 'react';
import type { MonsterMood, MonsterSkin } from '../types/game';

interface MonsterProps {
  skin: MonsterSkin;
  mood: MonsterMood;
  lookTarget?: { x: number; y: number } | null;
  mouthRef?: React.RefObject<HTMLDivElement>;
  onTap?: () => void;
  size?: 'normal' | 'large';
}

interface SkinPalette {
  name: string;
  bodyMain: string;
  bodyDark: string;
  bodyLight: string;
  belly: string;
  horn: string;
  cheek: string;
  spot: string;
  glow: string;
}

export const MONSTER_SKINS: Record<MonsterSkin, SkinPalette> = {
  teal: {
    name: 'טורקיז',
    bodyMain: '#2DD4BF',
    bodyDark: '#14B8A6',
    bodyLight: '#99F6E4',
    belly: '#FEF3C7',
    horn: '#F59E0B',
    cheek: '#FDA4AF',
    spot: '#0D9488',
    glow: 'rgba(45, 212, 191, 0.35)',
  },
  purple: {
    name: 'סגול',
    bodyMain: '#A78BFA',
    bodyDark: '#8B5CF6',
    bodyLight: '#DDD6FE',
    belly: '#FCE7F3',
    horn: '#F472B6',
    cheek: '#F9A8D4',
    spot: '#7C3AED',
    glow: 'rgba(167, 139, 250, 0.35)',
  },
  orange: {
    name: 'כתום',
    bodyMain: '#FB923C',
    bodyDark: '#F97316',
    bodyLight: '#FED7AA',
    belly: '#FEF9C3',
    horn: '#38BDF8',
    cheek: '#FB7185',
    spot: '#EA580C',
    glow: 'rgba(251, 146, 60, 0.35)',
  },
};

const STAR_BURST_VECTORS = [
  { tx: '-115px', ty: '-85px', color: '#FBBF24', delay: '0ms', size: 28 },
  { tx: '115px', ty: '-80px', color: '#F472B6', delay: '40ms', size: 26 },
  { tx: '-130px', ty: '15px', color: '#38BDF8', delay: '70ms', size: 22 },
  { tx: '132px', ty: '20px', color: '#34D399', delay: '30ms', size: 24 },
  { tx: '-65px', ty: '-125px', color: '#A78BFA', delay: '90ms', size: 22 },
  { tx: '68px', ty: '-122px', color: '#FB923C', delay: '60ms', size: 26 },
  { tx: '0px', ty: '-135px', color: '#FDE047', delay: '20ms', size: 30 },
];

export const Monster: React.FC<MonsterProps> = ({
  skin,
  mood,
  lookTarget = null,
  mouthRef,
  onTap,
  size = 'normal',
}) => {
  const palette = MONSTER_SKINS[skin];
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [isBlinking, setIsBlinking] = useState(false);
  const [chewPhase, setChewPhase] = useState(false);

  // Natural occasional blinking in idle & anticipating states
  useEffect(() => {
    if (mood !== 'idle' && mood !== 'anticipating') {
      setIsBlinking(false);
      return;
    }

    let blinkTimeout: number | undefined;
    let closeTimeout: number | undefined;

    const scheduleBlink = () => {
      const waitMs = 2400 + Math.random() * 2600;
      blinkTimeout = window.setTimeout(() => {
        setIsBlinking(true);
        closeTimeout = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 150);
      }, waitMs);
    };

    scheduleBlink();
    return () => {
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
      if (closeTimeout) window.clearTimeout(closeTimeout);
    };
  }, [mood]);

  // Rhythmic chewing toggle during happy mood
  useEffect(() => {
    if (mood !== 'happy') {
      setChewPhase(false);
      return;
    }
    const interval = window.setInterval(() => {
      setChewPhase((prev) => !prev);
    }, 170);
    return () => window.clearInterval(interval);
  }, [mood]);

  // Compute pupil tracking offset from pointer/card coordinates
  let pupilX = 0;
  let pupilY = 0;
  if (lookTarget && svgRef.current) {
    const rect = svgRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height * 0.42;
    const dx = lookTarget.x - cx;
    const dy = lookTarget.y - cy;
    const dist = Math.hypot(dx, dy) || 1;
    const maxOffset = 7;
    const scale = Math.min(dist / 120, 1) * maxOffset;
    pupilX = (dx / dist) * scale;
    pupilY = (dy / dist) * scale;
  } else if (mood === 'wrong') {
    pupilX = 3;
    pupilY = -2;
  }

  const wrapperAnimation =
    mood === 'happy' || mood === 'celebrating'
      ? 'animate-monster-chew'
      : mood === 'wrong'
        ? 'animate-monster-shake'
        : mood === 'anticipating'
          ? 'scale-105 transition-transform duration-200'
          : 'animate-monster-breathe';

  const dimensions =
    size === 'large'
      ? 'w-56 h-56 sm:w-64 sm:h-64'
      : 'w-44 h-44 sm:w-56 sm:h-56 md:w-60 md:h-60';

  return (
    <div className="relative flex items-center justify-center">
      {/* Soft anticipation halo behind monster when a card approaches */}
      <div
        className={`pointer-events-none absolute inset-0 rounded-full blur-2xl transition-opacity duration-300 ${
          mood === 'anticipating' || mood === 'happy' || mood === 'celebrating'
            ? 'opacity-90 scale-110'
            : 'opacity-35 scale-95'
        }`}
        style={{ backgroundColor: palette.glow }}
      />

      {/* Star & sparkle burst on happy match */}
      {mood === 'happy' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20">
          {STAR_BURST_VECTORS.map((star, idx) => (
            <svg
              key={idx}
              viewBox="0 0 24 24"
              width={star.size}
              height={star.size}
              className="star-burst absolute"
              style={
                {
                  '--tx': star.tx,
                  '--ty': star.ty,
                  animationDelay: star.delay,
                } as React.CSSProperties
              }
            >
              <path
                d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 7.1-1.01L12 2z"
                fill={star.color}
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
            </svg>
          ))}
        </div>
      )}

      {/* Interactive monster container */}
      <button
        type="button"
        onClick={onTap}
        aria-label="המפלצת — לחצו לשמיעת הצליל שוב"
        className={`relative ${dimensions} cursor-pointer focus:outline-none active:scale-95 transition-transform ${wrapperAnimation}`}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 240 240"
          className="w-full h-full drop-shadow-[0_14px_20px_rgba(15,23,42,0.12)] overflow-visible"
        >
          {/* Celebration party hat */}
          {mood === 'celebrating' && (
            <g transform="translate(120, 26)">
              <polygon points="0,-32 -24,14 24,14" fill="#F472B6" stroke="#FFFFFF" strokeWidth="3" />
              <line x1="-13" y1="-6" x2="13" y2="-6" stroke="#FDE047" strokeWidth="4" strokeLinecap="round" />
              <line x1="-18" y1="5" x2="18" y2="5" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
              <circle cx="0" cy="-34" r="8" fill="#FDE047" />
            </g>
          )}

          {/* Ground shadow */}
          <ellipse cx="120" cy="224" rx="68" ry="11" fill="rgba(15, 23, 42, 0.1)" />

          {/* Cute horns / antennae (varies slightly per skin) */}
          {skin === 'purple' ? (
            <g>
              <path
                d="M78 58 Q64 26 52 30"
                stroke={palette.bodyDark}
                strokeWidth="9"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="50" cy="30" r="10" fill={palette.horn} />
              <path
                d="M162 58 Q176 26 188 30"
                stroke={palette.bodyDark}
                strokeWidth="9"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="190" cy="30" r="10" fill={palette.horn} />
            </g>
          ) : skin === 'orange' ? (
            <g>
              <path
                d="M96 48 Q106 16 120 34 Q134 14 144 48"
                fill={palette.horn}
                stroke={palette.bodyDark}
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <ellipse cx="52" cy="90" rx="14" ry="18" fill={palette.bodyDark} transform="rotate(-22 52 90)" />
              <ellipse cx="188" cy="90" rx="14" ry="18" fill={palette.bodyDark} transform="rotate(22 188 90)" />
            </g>
          ) : (
            <g>
              <path
                d="M72 64 Q56 32 74 28 Q88 30 92 54 Z"
                fill={palette.horn}
              />
              <path
                d="M168 64 Q184 32 166 28 Q152 30 148 54 Z"
                fill={palette.horn}
              />
            </g>
          )}

          {/* Cute little feet */}
          <ellipse cx="86" cy="212" rx="22" ry="13" fill={palette.bodyDark} />
          <ellipse cx="154" cy="212" rx="22" ry="13" fill={palette.bodyDark} />

          {/* Cute little waving arms */}
          <path
            d={
              mood === 'anticipating' || mood === 'happy' || mood === 'celebrating'
                ? 'M42 135 Q16 105 26 88'
                : 'M42 142 Q18 148 24 166'
            }
            stroke={palette.bodyDark}
            strokeWidth="18"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={
              mood === 'anticipating' || mood === 'happy' || mood === 'celebrating'
                ? 'M198 135 Q224 105 214 88'
                : 'M198 142 Q222 148 216 166'
            }
            stroke={palette.bodyDark}
            strokeWidth="18"
            strokeLinecap="round"
            fill="none"
          />

          {/* Main plump monster body */}
          <path
            d="M42 136 C42 64, 74 42, 120 42 C166 42, 198 64, 198 136 C198 192, 174 214, 120 214 C66 214, 42 192, 42 136 Z"
            fill={palette.bodyMain}
          />

          {/* Subtle top highlight */}
          <ellipse cx="96" cy="64" rx="34" ry="14" fill={palette.bodyLight} opacity="0.45" />

          {/* Decorative playful spots */}
          <circle cx="64" cy="118" r="7" fill={palette.spot} opacity="0.24" />
          <circle cx="176" cy="122" r="8" fill={palette.spot} opacity="0.24" />
          <circle cx="168" cy="182" r="6" fill={palette.spot} opacity="0.22" />

          {/* Soft belly patch */}
          <ellipse cx="120" cy="176" rx="48" ry="30" fill={palette.belly} opacity="0.88" />

          {/* Rosy cheeks */}
          <ellipse
            cx="68"
            cy="128"
            rx={mood === 'happy' || mood === 'celebrating' ? 14 : 11}
            ry={mood === 'happy' || mood === 'celebrating' ? 9 : 7}
            fill={palette.cheek}
            opacity={mood === 'happy' || mood === 'celebrating' ? 0.85 : 0.6}
          />
          <ellipse
            cx="172"
            cy="128"
            rx={mood === 'happy' || mood === 'celebrating' ? 14 : 11}
            ry={mood === 'happy' || mood === 'celebrating' ? 9 : 7}
            fill={palette.cheek}
            opacity={mood === 'happy' || mood === 'celebrating' ? 0.85 : 0.6}
          />

          {/* Eyes */}
          {mood === 'happy' || mood === 'celebrating' ? (
            /* Happy squinty crescent eyes ^ ^ */
            <g>
              <path
                d="M72 106 Q88 88 104 106"
                stroke="#1E293B"
                strokeWidth="6"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M136 106 Q152 88 168 106"
                stroke="#1E293B"
                strokeWidth="6"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          ) : (
            <g>
              {/* Left eye */}
              <circle cx="88" cy="100" r={mood === 'anticipating' ? 23 : 21} fill="#FFFFFF" />
              {isBlinking ? (
                <path
                  d="M71 100 Q88 108 105 100"
                  stroke="#1E293B"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : (
                <g transform={`translate(${pupilX}, ${pupilY})`}>
                  <circle cx="88" cy="100" r={mood === 'anticipating' ? 11 : 10} fill="#1E293B" />
                  <circle cx="84" cy="95" r="3.6" fill="#FFFFFF" />
                  <circle cx="92" cy="104" r="1.8" fill="#FFFFFF" />
                </g>
              )}

              {/* Right eye */}
              <circle cx="152" cy="100" r={mood === 'anticipating' ? 23 : 21} fill="#FFFFFF" />
              {isBlinking ? (
                <path
                  d="M135 100 Q152 108 169 100"
                  stroke="#1E293B"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : (
                <g transform={`translate(${pupilX}, ${pupilY})`}>
                  <circle cx="152" cy="100" r={mood === 'anticipating' ? 11 : 10} fill="#1E293B" />
                  <circle cx="148" cy="95" r="3.6" fill="#FFFFFF" />
                  <circle cx="156" cy="104" r="1.8" fill="#FFFFFF" />
                </g>
              )}

              {/* Gentle curious eyebrows on wrong match */}
              {mood === 'wrong' && (
                <g>
                  <path
                    d="M72 74 Q88 68 102 76"
                    stroke="#1E293B"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.7"
                  />
                  <path
                    d="M138 78 Q152 67 168 72"
                    stroke="#1E293B"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.7"
                  />
                </g>
              )}
            </g>
          )}

          {/* Expressive Mouth */}
          {mood === 'anticipating' ? (
            /* Wide open hungry mouth! */
            <g>
              <ellipse
                cx="120"
                cy="154"
                rx="40"
                ry="30"
                fill="#4C1D24"
                stroke="#1E293B"
                strokeWidth="4"
              />
              {/* Soft welcoming inner glow */}
              <ellipse cx="120" cy="154" rx="34" ry="23" fill="#6B2135" />
              {/* Cute pink tongue */}
              <path d="M96 172 Q120 154 144 172 Q120 184 96 172 Z" fill="#FB7185" />
              {/* Cute rounded top teeth */}
              <path d="M96 130 Q103 142 110 128 Z" fill="#FFFFFF" />
              <path d="M130 128 Q137 142 144 130 Z" fill="#FFFFFF" />
            </g>
          ) : mood === 'happy' ? (
            /* Animated chewing happy mouth */
            chewPhase ? (
              <g>
                <path
                  d="M84 146 Q120 184 156 146 Z"
                  fill="#5C1D2A"
                  stroke="#1E293B"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <ellipse cx="120" cy="166" rx="18" ry="8" fill="#FB7185" />
              </g>
            ) : (
              <g>
                <path
                  d="M88 152 Q120 170 152 152"
                  stroke="#1E293B"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path d="M108 159 L115 168 L122 160 Z" fill="#FFFFFF" />
              </g>
            )
          ) : mood === 'celebrating' ? (
            /* Big joyful celebration grin */
            <g>
              <path
                d="M78 142 Q120 192 162 142 Z"
                fill="#5C1D2A"
                stroke="#1E293B"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <ellipse cx="120" cy="168" rx="22" ry="9" fill="#FB7185" />
              <rect x="102" y="143" width="12" height="9" rx="3" fill="#FFFFFF" />
              <rect x="126" y="143" width="12" height="9" rx="3" fill="#FFFFFF" />
            </g>
          ) : mood === 'wrong' ? (
            /* Gentle playful "ooh" / friendly wavy mouth (never angry!) */
            <path
              d="M98 154 Q109 146 120 154 Q131 162 142 154"
              stroke="#1E293B"
              strokeWidth="5"
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            /* Friendly idle smile with one cute little tooth */
            <g>
              <path
                d="M88 146 Q120 174 152 146"
                stroke="#1E293B"
                strokeWidth="5.5"
                strokeLinecap="round"
                fill="none"
              />
              <path d="M104 156 L111 166 L118 159 Z" fill="#FFFFFF" />
            </g>
          )}
        </svg>

        {/* Invisible anchor centered directly over the monster's mouth for drop-zone & fly-to targeting */}
        <div
          ref={mouthRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[63%] -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full"
        />
      </button>
    </div>
  );
};
