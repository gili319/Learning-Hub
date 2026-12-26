import React, { useMemo, useState } from 'react';

interface ParentGateModalProps {
  onSuccess: () => void;
  onClose: () => void;
}

export const ParentGateModal: React.FC<ParentGateModalProps> = ({ onSuccess, onClose }) => {
  const challenge = useMemo(() => {
    const a = Math.floor(Math.random() * 5) + 2; // 2..6
    const b = Math.floor(Math.random() * 5) + 2; // 2..6
    const answer = a + b;
    const distractors = new Set<number>([answer]);
    while (distractors.size < 4) {
      const candidate = Math.max(2, answer + Math.floor(Math.random() * 7) - 3);
      distractors.add(candidate);
    }
    const options = Array.from(distractors).sort((x, y) => x - y);
    return { a, b, answer, options };
  }, []);

  const [wrongAttempt, setWrongAttempt] = useState(false);

  const handlePick = (value: number) => {
    if (value === challenge.answer) {
      onSuccess();
    } else {
      setWrongAttempt(true);
      window.setTimeout(() => setWrongAttempt(false), 600);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-gate-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border-2 border-slate-100 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 text-2xl">
          🔒
        </div>
        <h2 id="parent-gate-title" className="text-2xl font-extrabold text-slate-800">
          אזור הורים
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          פתרו את התרגיל כדי להיכנס להגדרות ולהקלטות
        </p>

        <div
          dir="ltr"
          className={`my-5 rounded-2xl bg-amber-50/80 py-4 text-3xl font-black text-slate-800 border-2 ${
            wrongAttempt ? 'border-amber-400 animate-card-nudge' : 'border-amber-100'
          }`}
        >
          {challenge.a} + {challenge.b} = ?
        </div>

        <div className="grid grid-cols-2 gap-3">
          {challenge.options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => handlePick(opt)}
              className="rounded-2xl border-2 border-slate-200 bg-slate-50 py-3.5 text-2xl font-extrabold text-slate-700 transition hover:border-teal-400 hover:bg-teal-50 active:scale-95"
            >
              {opt}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-100 transition"
        >
          חזרה למשחק
        </button>
      </div>
    </div>
  );
};
