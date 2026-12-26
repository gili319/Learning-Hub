import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AudioManager } from '../audio/AudioManager';
import { GameLayout } from '../components/GameLayout';
import { ROCKET_CONSONANTS, ROCKET_VOWELS, type RocketConsonant } from '../data/wordBank';
import type { ParentSettings, VowelId } from '../types/game';

interface SyllableRocketGameProps {
  settings: ParentSettings;
  onHome: () => void;
}

export const SyllableRocketGame: React.FC<SyllableRocketGameProps> = ({
  settings,
  onHome,
}) => {
  const [selectedConsonant, setSelectedConsonant] = useState<RocketConsonant>(
    ROCKET_CONSONANTS[4], // Start with friendly 'מ'
  );
  const [activeVowel, setActiveVowel] = useState<VowelId | null>(null);
  const [launching, setLaunching] = useState(false);
  const [easterEgg, setEasterEgg] = useState<{
    word: string;
    emoji: string;
    label: string;
  } | null>(null);

  // Dragging consonant into rocket cockpit
  const [draggingLetter, setDraggingLetter] = useState<RocketConsonant | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [hoverCockpit, setHoverCockpit] = useState(false);

  const cockpitRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    return () => {
      clearTimers();
      AudioManager.stopAllVoice();
    };
  }, [clearTimers]);

  const selectConsonant = (item: RocketConsonant) => {
    clearTimers();
    AudioManager.unlock();
    AudioManager.playUiPop(settings.soundEffectsEnabled);
    setSelectedConsonant(item);
    setActiveVowel(null);
    setEasterEgg(null);
    setLaunching(false);
    AudioManager.playLetterByChar(item.letter);
  };

  const fireFuel = (vowelId: VowelId) => {
    clearTimers();
    AudioManager.unlock();
    setActiveVowel(vowelId);
    setLaunching(true);

    const syllableInfo = selectedConsonant.syllables[vowelId];
    AudioManager.playRocket(settings.soundEffectsEnabled);
    AudioManager.playSyllable(selectedConsonant.letter, vowelId);

    if (syllableInfo.easterEgg) {
      setEasterEgg({
        word: syllableInfo.easterEgg.word,
        emoji: syllableInfo.easterEgg.emoji,
        label: syllableInfo.easterEgg.label,
      });
      schedule(() => {
        AudioManager.playSparkle(settings.soundEffectsEnabled);
      }, 280);
    } else {
      setEasterEgg(null);
    }

    schedule(() => {
      setLaunching(false);
    }, 950);
  };

  const replayCurrent = () => {
    AudioManager.unlock();
    if (activeVowel) {
      AudioManager.playSyllable(selectedConsonant.letter, activeVowel);
    } else {
      AudioManager.playLetterByChar(selectedConsonant.letter);
    }
  };

  const checkCockpitHit = (clientX: number, clientY: number): boolean => {
    const rect = cockpitRef.current?.getBoundingClientRect();
    if (!rect) return false;
    const pad = 42;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  const activeVowelMeta = activeVowel
    ? ROCKET_VOWELS.find((v) => v.id === activeVowel)
    : null;

  const cockpitDisplay = activeVowel
    ? selectedConsonant.syllables[activeVowel].display
    : selectedConsonant.display;

  return (
    <GameLayout
      title="טיל ההברות 🚀"
      backdropClass="bg-gradient-to-b from-indigo-950 via-slate-900 to-indigo-900"
      onHome={() => {
        clearTimers();
        AudioManager.stopAllVoice();
        onHome();
      }}
      onReplayAudio={replayCurrent}
    >
      {/* Decorative twinkling space stars */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        {[
          { top: '12%', left: '15%', size: 8 },
          { top: '20%', left: '78%', size: 10 },
          { top: '34%', left: '88%', size: 7 },
          { top: '42%', left: '10%', size: 9 },
          { top: '16%', left: '46%', size: 6 },
          { top: '55%', left: '82%', size: 8 },
          { top: '60%', left: '18%', size: 7 },
        ].map((st, idx) => (
          <span
            key={idx}
            style={{ top: st.top, left: st.left, width: st.size, height: st.size }}
            className="absolute rounded-full bg-yellow-200/80 animate-pulse"
          />
        ))}
      </div>

      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center gap-4 sm:gap-5">
        {/* Rocket Stage + Real-Word Easter Egg Sticker */}
        <div className="relative flex items-center justify-center min-h-[15.5rem] sm:min-h-[17.5rem] w-full">
          {/* Surprise Real-Word Easter Egg Sticker */}
          {easterEgg && (
            <div className="absolute right-2 sm:right-10 top-2 z-20 flex flex-col items-center rounded-[28px] border-4 border-yellow-300 bg-white px-5 py-3 shadow-[0_0_30px_rgba(253,224,71,0.55)] animate-pop-in">
              <span className="text-5xl sm:text-6xl leading-none">{easterEgg.emoji}</span>
              <span className="mt-1 text-2xl sm:text-3xl font-black text-indigo-800">
                {easterEgg.label}
              </span>
              <span className="text-xs font-extrabold text-amber-600">מילה אמיתית! ✨</span>
            </div>
          )}

          {/* Animated SVG Rocket */}
          <button
            type="button"
            onClick={replayCurrent}
            aria-label={`השמע את ההברה ${cockpitDisplay}`}
            className={`relative transition-transform duration-500 ease-out focus:outline-none ${
              launching
                ? '-translate-y-8 scale-110'
                : hoverCockpit
                  ? 'scale-105'
                  : 'animate-float-slow'
            }`}
          >
            <svg
              viewBox="0 0 220 260"
              className="w-48 h-56 sm:w-56 sm:h-64 drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)] overflow-visible"
            >
              {/* Launchpad base */}
              <ellipse cx="110" cy="242" rx="74" ry="11" fill="#334155" opacity="0.7" />

              {/* Rocket Thruster Flame (color matches fuel button!) */}
              <g
                className={`transition-all duration-300 ${
                  launching ? 'opacity-100 scale-y-125' : 'opacity-65'
                }`}
                style={{ transformOrigin: '110px 195px' }}
              >
                <path
                  d="M84 192 Q110 256 136 192 Z"
                  fill={activeVowelMeta?.flameColor ?? '#F59E0B'}
                />
                <path d="M95 192 Q110 232 125 192 Z" fill="#FEF08A" />
              </g>

              {/* Side Fins */}
              <path d="M62 146 L26 196 L68 186 Z" fill="#6366F1" />
              <path d="M158 146 L194 196 L152 186 Z" fill="#6366F1" />

              {/* Rocket Body */}
              <path
                d="M110 16 C152 46, 162 104, 158 188 L62 188 C58 104, 68 46, 110 16 Z"
                fill="#F8FAFC"
                stroke="#E2E8F0"
                strokeWidth="4"
              />

              {/* Nose Cone */}
              <path
                d="M110 16 C132 32, 146 54, 152 74 L68 74 C74 54, 88 32, 110 16 Z"
                fill={activeVowelMeta?.flameColor ?? '#F43F5E'}
                className="transition-colors duration-300"
              />

              {/* Thruster nozzle */}
              <rect x="82" y="186" width="56" height="14" rx="6" fill="#475569" />

              {/* Large Clear Cockpit Window */}
              <circle
                cx="110"
                cy="126"
                r="42"
                fill={hoverCockpit ? '#FEF9C3' : '#E0F2FE'}
                stroke={hoverCockpit ? '#FACC15' : '#38BDF8'}
                strokeWidth="7"
              />
            </svg>

            {/* Cockpit Syllable Display Anchor */}
            <div
              ref={cockpitRef}
              className="pointer-events-none absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 flex h-24 w-24 items-center justify-center"
            >
              <span
                key={`${selectedConsonant.letter}-${activeVowel ?? 'none'}`}
                className="text-5xl sm:text-6xl font-black text-slate-900 leading-none animate-pop-in"
              >
                {cockpitDisplay}
              </span>
            </div>
          </button>
        </div>

        {/* 3 Large Color-Coded Nikud Fuel Buttons */}
        <div className="flex items-center justify-center gap-4 sm:gap-6">
          {ROCKET_VOWELS.map((vowel) => {
            const isActive = activeVowel === vowel.id;
            return (
              <button
                key={vowel.id}
                type="button"
                onClick={() => fireFuel(vowel.id)}
                className={`flex flex-col items-center justify-center h-24 w-24 sm:h-28 sm:w-28 rounded-[28px] border-4 ${
                  vowel.colorBorder
                } ${vowel.colorBg} text-white shadow-xl transition hover:scale-105 active:scale-90 ${
                  isActive ? 'ring-4 ring-yellow-300 scale-105' : ''
                }`}
              >
                <span className="text-4xl sm:text-5xl font-black leading-none">{vowel.label}</span>
                <span className="mt-1 text-xs font-extrabold opacity-90">דלק</span>
              </button>
            );
          })}
        </div>

        {/* Starter Consonant Dock (Tap OR Drag into Rocket Cockpit!) */}
        <div className="w-full rounded-[28px] bg-white/10 border-2 border-white/20 p-3 sm:p-4 backdrop-blur-sm">
          <p className="mb-2.5 text-center text-xs sm:text-sm font-bold text-sky-200">
            בחרו או גררו אות לתוך הטיל, ואז לחצו על כפתורי הדלק!
          </p>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
            {ROCKET_CONSONANTS.map((item) => {
              const selected = selectedConsonant.letter === item.letter;
              return (
                <button
                  key={item.letter}
                  type="button"
                  style={{ touchAction: 'none' }}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setDraggingLetter(item);
                    setDragPos({ x: e.clientX, y: e.clientY });
                  }}
                  onPointerMove={(e) => {
                    if (!draggingLetter || draggingLetter.letter !== item.letter) return;
                    setDragPos({ x: e.clientX, y: e.clientY });
                    setHoverCockpit(checkCockpitHit(e.clientX, e.clientY));
                  }}
                  onPointerUp={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                    const dropped = draggingLetter;
                    setDraggingLetter(null);
                    setDragPos(null);
                    setHoverCockpit(false);
                    if (dropped) {
                      selectConsonant(dropped);
                    }
                  }}
                  onPointerCancel={() => {
                    setDraggingLetter(null);
                    setDragPos(null);
                    setHoverCockpit(false);
                  }}
                  className={`flex h-14 sm:h-16 items-center justify-center rounded-2xl border-[3px] text-3xl sm:text-4xl font-black shadow-md transition active:scale-95 ${
                    selected
                      ? 'border-yellow-300 bg-yellow-300 text-slate-900 scale-105'
                      : 'border-white/60 bg-white text-slate-800 hover:bg-sky-50'
                  }`}
                >
                  {item.display}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating dragged consonant ghost */}
      {draggingLetter && dragPos && (
        <div
          style={{
            left: dragPos.x,
            top: dragPos.y,
          }}
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 flex h-20 w-20 items-center justify-center rounded-3xl border-4 border-yellow-300 bg-white text-5xl font-black text-slate-900 shadow-2xl scale-110"
        >
          {draggingLetter.display}
        </div>
      )}
    </GameLayout>
  );
};
