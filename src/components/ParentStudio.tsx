import React, { useEffect, useRef, useState } from 'react';
import { AudioManager } from '../audio/AudioManager';
import {
  deleteRecording,
  exportAllRecordingsToJson,
  importRecordingsFromJson,
  letterAudioKey,
  listRecordingKeys,
  phraseAudioKey,
  saveRecording,
  syllableAudioKey,
  wordAudioKey,
} from '../audio/recordingStore';
import {
  BEGINNER_LETTERS,
  ENCOURAGEMENT_PHRASES,
  HUB_GAMES,
  ROCKET_CONSONANTS,
  ROCKET_VOWELS,
  WORD_BANK,
} from '../data/wordBank';
import type {
  DifficultyMode,
  GameId,
  MonsterSkin,
  ParentSettings,
  ProgressStats,
} from '../types/game';
import { MONSTER_SKINS } from './Monster';

interface ParentStudioProps {
  settings: ParentSettings;
  progress: ProgressStats;
  onUpdateSettings: (next: ParentSettings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

type StudioTab = 'settings' | 'letters' | 'words' | 'syllables' | 'backup';

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

export const ParentStudio: React.FC<ParentStudioProps> = ({
  settings,
  progress,
  onUpdateSettings,
  onResetProgress,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('settings');
  const [recordedKeys, setRecordedKeys] = useState<Set<string>>(new Set());
  const [recordingKey, setRecordingKey] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [wordFilterLetter, setWordFilterLetter] = useState<string>('ALL');

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const staticCounts = AudioManager.getStaticAudioCounts();
  const lettersWithAtLeast3Words = WORD_BANK.filter((e) => e.words.length >= 3);

  const refreshRecordedKeys = async () => {
    const keys = await listRecordingKeys();
    setRecordedKeys(keys);
  };

  useEffect(() => {
    refreshRecordedKeys();
    return () => {
      stopActiveRecording(true);
      AudioManager.stopAllVoice();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopStreamTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopActiveRecording = (discard = false) => {
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      if (discard) {
        rec.onstop = null;
      }
      rec.stop();
    }
    recorderRef.current = null;
    stopStreamTracks();
    setRecordingKey(null);
    setRecordingSeconds(0);
  };

  const startRecordingForKey = async (key: string) => {
    setMicError(null);
    AudioManager.stopAllVoice();

    if (recordingKey === key) {
      stopActiveRecording(false);
      return;
    }
    if (recordingKey) {
      stopActiveRecording(true);
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicError('הדפדפן אינו תומך בהקלטת מיקרופון במצב הנוכחי.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMime });
        chunksRef.current = [];
        stopStreamTracks();
        if (blob.size > 0) {
          await saveRecording(key, blob);
          await refreshRecordedKeys();
        }
      };

      recorder.start();
      setRecordingKey(key);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      stopStreamTracks();
      setMicError('לא ניתן לגשת למיקרופון. ודאו שניתנה הרשאת מיקרופון בדפדפן.');
    }
  };

  const handleDeleteRecording = async (key: string) => {
    AudioManager.stopAllVoice();
    await deleteRecording(key);
    await refreshRecordedKeys();
  };

  const handleExportBackup = async () => {
    setBackupNotice(null);
    try {
      const json = await exportAllRecordingsToJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `sound-garden-voices-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupNotice({
        type: 'success',
        text: `קובץ הגיבוי הורד בהצלחה (${recordedKeys.size} הקלטות).`,
      });
    } catch {
      setBackupNotice({
        type: 'error',
        text: 'אירעה שגיאה בייצוא קובץ הגיבוי.',
      });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBackupNotice(null);
    try {
      const text = await file.text();
      const count = await importRecordingsFromJson(text);
      await refreshRecordedKeys();
      setBackupNotice({
        type: 'success',
        text: `יובאו בהצלחה ${count} הקלטות קוליות!`,
      });
    } catch {
      setBackupNotice({
        type: 'error',
        text: 'לא ניתן לייבא את הקובץ. ודאו שזהו קובץ גיבוי תקין של גן הצלילים או מפלצת הצלילים.',
      });
    }
  };

  const setDifficulty = (difficulty: DifficultyMode) => {
    onUpdateSettings({ ...settings, difficulty });
  };

  const toggleCustomLetter = (letter: string) => {
    const exists = settings.customLetters.includes(letter);
    let nextLetters: string[];
    if (exists) {
      if (settings.customLetters.length <= 1) return;
      nextLetters = settings.customLetters.filter((l) => l !== letter);
    } else {
      nextLetters = [...settings.customLetters, letter];
    }
    onUpdateSettings({ ...settings, difficulty: 'custom', customLetters: nextLetters });
  };

  const toggleGameVisibility = (gameId: GameId) => {
    const currentlyVisibleCount = HUB_GAMES.filter(
      (g) => settings.visibleGames[g.id] !== false,
    ).length;
    const isCurrentlyOn = settings.visibleGames[gameId] !== false;
    if (isCurrentlyOn && currentlyVisibleCount <= 1) return; // Always keep at least 1 game visible

    onUpdateSettings({
      ...settings,
      visibleGames: {
        ...settings.visibleGames,
        [gameId]: !isCurrentlyOn,
      },
    });
  };

  const recordedLetterCount = WORD_BANK.filter(
    (l) => recordedKeys.has(letterAudioKey(l.letterId)) || recordedKeys.has(letterAudioKey(l.letter)),
  ).length;

  const recordedSyllableCount = ROCKET_CONSONANTS.reduce((sum, c) => {
    return (
      sum +
      ROCKET_VOWELS.filter((v) => recordedKeys.has(syllableAudioKey(c.letter, v.id))).length
    );
  }, 0);

  const totalSyllables = ROCKET_CONSONANTS.length * ROCKET_VOWELS.length;

  const filteredWordGroups =
    wordFilterLetter === 'ALL'
      ? WORD_BANK
      : WORD_BANK.filter((entry) => entry.letter === wordFilterLetter);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 sm:p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-studio-title"
    >
      <div className="flex h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-l from-teal-50 via-white to-amber-50 px-5 py-4">
          <div>
            <h2
              id="parent-studio-title"
              className="text-xl sm:text-2xl font-extrabold text-slate-800"
            >
              הגדרות הורים ואולפן הקלטות — גן הצלילים 🎙️
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              הכל נשמר מקומית בדפדפן שלכם — ללא שרתים וללא אינטרנט
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopActiveRecording(true);
              AudioManager.stopAllVoice();
              onClose();
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 text-xl font-bold transition"
            aria-label="סגור הגדרות"
          >
            ✕
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
          {(
            [
              { id: 'settings', label: '⚙️ הגדרות משחקים' },
              { id: 'letters', label: `🔤 אותיות (${recordedLetterCount}/${WORD_BANK.length})` },
              { id: 'words', label: '🖼️ מילים' },
              { id: 'syllables', label: `🚀 הברות (${recordedSyllableCount}/${totalSyllables})` },
              { id: 'backup', label: '💾 עידוד וגיבוי' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (recordingKey) stopActiveRecording(true);
                setActiveTab(tab.id);
              }}
              className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                activeTab === tab.id
                  ? 'bg-teal-500 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/70'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {micError && (
          <div className="mx-5 mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800">
            ⚠️ {micError}
          </div>
        )}

        {/* Tab Body */}
        <div className="parent-scroll flex-1 overflow-y-auto p-5 space-y-6">
          {/* TAB 1: SETTINGS */}
          {activeTab === 'settings' && (
            <>
              {/* Hub Visibility Toggles */}
              <section className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-3">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-800">
                    משחקים מוצגים במסך הבית (גן הצלילים)
                  </h3>
                  <p className="text-xs text-slate-500">
                    הסתירו או הציגו משחקים כדי לחשוף אותם בהדרגה לפי קצב ההתקדמות
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {HUB_GAMES.map((game) => {
                    const visible = settings.visibleGames[game.id] !== false;
                    return (
                      <label
                        key={game.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2.5 border border-slate-200/80 cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{game.emoji}</span>
                          <div>
                            <div className="text-sm font-extrabold text-slate-800">
                              {game.title}
                            </div>
                            <div className="text-[11px] text-slate-500">{game.subtitle}</div>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={visible}
                          onChange={() => toggleGameVisibility(game.id)}
                          className="h-5 w-5 accent-teal-500 cursor-pointer"
                        />
                      </label>
                    );
                  })}
                </div>
              </section>

              {/* Difficulty / Letter Pool */}
              <section className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-3">
                <h3 className="text-lg font-extrabold text-slate-800">
                  רמת קושי ומאגר אותיות
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDifficulty('beginner')}
                    className={`rounded-2xl border-2 p-3.5 text-right transition ${
                      settings.difficulty === 'beginner'
                        ? 'border-teal-500 bg-teal-50/80 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="font-extrabold text-slate-800">מתחילים ⭐</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      12 אותיות מובחנות (א, בּ, ג, ד, ל, מ, נ, ס, פּ, ר, שׁ, ת)
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDifficulty('all')}
                    className={`rounded-2xl border-2 p-3.5 text-right transition ${
                      settings.difficulty === 'all'
                        ? 'border-teal-500 bg-teal-50/80 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="font-extrabold text-slate-800">כל האותיות</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      כל 21 האותיות במאגר המאושר
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDifficulty('custom')}
                    className={`rounded-2xl border-2 p-3.5 text-right transition ${
                      settings.difficulty === 'custom'
                        ? 'border-teal-500 bg-teal-50/80 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="font-extrabold text-slate-800">בחירה אישית</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {settings.customLetters.length} אותיות נבחרו
                    </div>
                  </button>
                </div>

                {settings.difficulty === 'custom' && (
                  <div className="pt-2 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-600">
                        לחצו על אותיות להפעלה או הסרה:
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              ...settings,
                              customLetters: WORD_BANK.map((l) => l.letter),
                            })
                          }
                          className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100"
                        >
                          בחר הכל
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              ...settings,
                              customLetters: [...BEGINNER_LETTERS],
                            })
                          }
                          className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100"
                        >
                          סט מתחילים
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-2">
                      {WORD_BANK.map((entry) => {
                        const checked = settings.customLetters.includes(entry.letter);
                        return (
                          <button
                            key={entry.letterId}
                            type="button"
                            onClick={() => toggleCustomLetter(entry.letter)}
                            className={`flex h-12 items-center justify-center rounded-xl border-2 text-xl font-extrabold transition ${
                              checked
                                ? 'border-teal-500 bg-teal-500 text-white shadow-sm'
                                : 'border-slate-200 bg-white text-slate-500 hover:border-teal-300'
                            }`}
                          >
                            {entry.displayLetter}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {/* Visual Hints & Game-Specific Options */}
              <section className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-3">
                <h3 className="text-lg font-extrabold text-slate-800">
                  רמזים חזותיים והגדרות משחקים
                </h3>

                <label className="flex items-center justify-between gap-4 rounded-xl bg-white p-3.5 border border-slate-200/80 cursor-pointer">
                  <div>
                    <div className="font-bold text-slate-800">הצג אות מטרה בבועה (מפלצת הצלילים)</div>
                    <div className="text-xs text-slate-500">
                      כבוי = מצב שמיעה בלבד (מאתגר יותר)
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showTargetLetter}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, showTargetLetter: e.target.checked })
                    }
                    className="h-5 w-5 accent-teal-500 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 rounded-xl bg-white p-3.5 border border-slate-200/80 cursor-pointer">
                  <div>
                    <div className="font-bold text-slate-800">הצג מילה מנוקדת מתחת לתמונה</div>
                    <div className="text-xs text-slate-500">
                      מומלץ להשאיר כבוי בתרגול צלילים, כדי לזהות לפי השמיעה ולא בהשוואה ויזואלית
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showWordText}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, showWordText: e.target.checked })
                    }
                    className="h-5 w-5 accent-teal-500 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 rounded-xl bg-white p-3.5 border border-slate-200/80 cursor-pointer">
                  <div>
                    <div className="font-bold text-slate-800">
                      בלש האותיות — אתגר אותיות דומות 🔎
                    </div>
                    <div className="text-xs text-slate-500">
                      מתמקד בזוגות אותיות דומות ויזואלית: ב/כ, ד/ר, ח/ה, ו/ז, ס/ם
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.detectiveVisualTwinMode}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        detectiveVisualTwinMode: e.target.checked,
                      })
                    }
                    className="h-5 w-5 accent-teal-500 cursor-pointer"
                  />
                </label>

                {/* Sorting Trucks Custom Pair Selector */}
                <div className="rounded-xl bg-white p-3.5 border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-800">
                        משאית המיון — בחירת זוג אותיות 🚚
                      </div>
                      <div className="text-xs text-slate-500">
                        ברירת מחדל: בחירה אוטומטית של שתי אותיות שונות מהמאגר הפעיל
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          sortingTrucksCustomPair: settings.sortingTrucksCustomPair
                            ? null
                            : ['מ', 'ב'],
                        })
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      {settings.sortingTrucksCustomPair ? 'חזור לאוטומטי' : 'בחר זוג ידנית'}
                    </button>
                  </div>

                  {settings.sortingTrucksCustomPair && (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                        <span>משאית 1:</span>
                        <select
                          value={settings.sortingTrucksCustomPair[0]}
                          onChange={(e) => {
                            const nextA = e.target.value;
                            const curB = settings.sortingTrucksCustomPair![1];
                            if (nextA === curB) return;
                            onUpdateSettings({
                              ...settings,
                              sortingTrucksCustomPair: [nextA, curB],
                            });
                          }}
                          className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-base font-extrabold"
                        >
                          {lettersWithAtLeast3Words.map((l) => (
                            <option key={l.letterId} value={l.letter}>
                              {l.displayLetter} ({l.hebrewName})
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                        <span>משאית 2:</span>
                        <select
                          value={settings.sortingTrucksCustomPair[1]}
                          onChange={(e) => {
                            const nextB = e.target.value;
                            const curA = settings.sortingTrucksCustomPair![0];
                            if (nextB === curA) return;
                            onUpdateSettings({
                              ...settings,
                              sortingTrucksCustomPair: [curA, nextB],
                            });
                          }}
                          className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-base font-extrabold"
                        >
                          {lettersWithAtLeast3Words.map((l) => (
                            <option key={l.letterId} value={l.letter}>
                              {l.displayLetter} ({l.hebrewName})
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}
                </div>

                <label className="flex items-center justify-between gap-4 rounded-xl bg-white p-3.5 border border-slate-200/80 cursor-pointer">
                  <div>
                    <div className="font-bold text-slate-800">אפקטים קוליים</div>
                    <div className="text-xs text-slate-500">
                      צלילי לעיסה, תוף, בועות, צופר משאית, טיל ורכבת
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.soundEffectsEnabled}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, soundEffectsEnabled: e.target.checked })
                    }
                    className="h-5 w-5 accent-teal-500 cursor-pointer"
                  />
                </label>
              </section>

              {/* Monster Skin + Local Progress */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <section className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-3">
                  <h3 className="text-base font-extrabold text-slate-800">צבע מפלצת הצלילים</h3>
                  <div className="flex gap-2.5">
                    {(['teal', 'purple', 'orange'] as MonsterSkin[]).map((skin) => (
                      <button
                        key={skin}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, monsterSkin: skin })}
                        className={`flex flex-1 flex-col items-center gap-1.5 rounded-xl border-2 py-2.5 transition ${
                          settings.monsterSkin === skin
                            ? 'border-slate-800 bg-white shadow-sm'
                            : 'border-slate-200 bg-white/70 hover:bg-white'
                        }`}
                      >
                        <span
                          className="h-7 w-7 rounded-full shadow-inner"
                          style={{ backgroundColor: MONSTER_SKINS[skin].bodyMain }}
                        />
                        <span className="text-xs font-bold text-slate-700">
                          {MONSTER_SKINS[skin].name}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-800">התקדמות מקומית</h3>
                    <div className="mt-2 flex gap-4 text-sm text-slate-600">
                      <div>
                        <span className="font-black text-teal-600 text-lg">
                          {progress.sessionsCompleted}
                        </span>{' '}
                        משחקים הושלמו
                      </div>
                      <div>
                        <span className="font-black text-amber-500 text-lg">
                          {progress.totalCorrectMatches}
                        </span>{' '}
                        הצלחות
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onResetProgress}
                    className="mt-3 self-start text-xs font-bold text-slate-400 hover:text-slate-600 underline"
                  >
                    איפוס נתוני התקדמות
                  </button>
                </section>
              </div>
            </>
          )}

          {/* TAB 2: LETTER SOUNDS */}
          {activeTab === 'letters' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-900">
                <p className="font-extrabold">הקלטת צלילי אותיות בקול שלכם 💡</p>
                <p className="mt-1 text-teal-800/90 leading-relaxed">
                  הקליטו את <strong>הצליל הפותח</strong> (למשל: &quot;מממ...&quot;, &quot;ששש...&quot;, &quot;בְּ...&quot;).
                  כל ההקלטות הקיימות ממפלצת הצלילים נשמרות ופועלות אוטומטית בכל המשחקים.
                </p>
              </div>

              <div className="space-y-2">
                {WORD_BANK.map((entry) => {
                  const key = letterAudioKey(entry.letterId);
                  const isRecorded =
                    recordedKeys.has(key) || recordedKeys.has(letterAudioKey(entry.letter));
                  const isRecNow = recordingKey === key;

                  return (
                    <div
                      key={entry.letterId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100/80 text-3xl font-black text-slate-800">
                          {entry.displayLetter}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-slate-800">
                              {entry.hebrewName}
                            </span>
                            {isRecorded ? (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                הוקלט ✓
                              </span>
                            ) : (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                                ברירת מחדל
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {entry.phoneticGuide}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startRecordingForKey(key)}
                          className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition ${
                            isRecNow
                              ? 'bg-rose-500 text-white animate-pulse'
                              : 'bg-teal-500 text-white hover:bg-teal-600'
                          }`}
                        >
                          {isRecNow ? `⏹ עצור (${recordingSeconds} שנ׳)` : '🎙️ הקלט'}
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(recordingKey)}
                          onClick={() => AudioManager.playLetterPreview(entry)}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                        >
                          ▶ השמע
                        </button>
                        {isRecorded && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRecording(key)}
                            className="rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100"
                            title="מחק הקלטה"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: WORDS */}
          {activeTab === 'words' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setWordFilterLetter('ALL')}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    wordFilterLetter === 'ALL'
                      ? 'bg-teal-500 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  כל האותיות
                </button>
                {WORD_BANK.map((entry) => (
                  <button
                    key={entry.letterId}
                    type="button"
                    onClick={() => setWordFilterLetter(entry.letter)}
                    className={`h-8 w-8 rounded-xl text-sm font-extrabold transition ${
                      wordFilterLetter === entry.letter
                        ? 'bg-teal-500 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {entry.displayLetter}
                  </button>
                ))}
              </div>

              <div className="space-y-4">
                {filteredWordGroups.map((entry) => (
                  <div key={entry.letterId} className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-slate-500">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-slate-800">
                        {entry.displayLetter}
                      </span>
                      <span>מילים באות {entry.hebrewName}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {entry.words.map((word) => {
                        const key = wordAudioKey(word.id);
                        const isRecorded = recordedKeys.has(key);
                        const isRecNow = recordingKey === key;

                        return (
                          <div
                            key={word.id}
                            className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="text-3xl">{word.emoji}</span>
                              <div>
                                <div className="font-extrabold text-slate-800">{word.word}</div>
                                {isRecorded && (
                                  <span className="text-[11px] font-bold text-emerald-600">
                                    הוקלט ✓
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => startRecordingForKey(key)}
                                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                                  isRecNow
                                    ? 'bg-rose-500 text-white animate-pulse'
                                    : 'bg-teal-500 text-white hover:bg-teal-600'
                                }`}
                              >
                                {isRecNow ? `⏹ ${recordingSeconds}ש׳` : '🎙️'}
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(recordingKey)}
                                onClick={() => AudioManager.playWord(word)}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                              >
                                ▶
                              </button>
                              {isRecorded && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRecording(key)}
                                  className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-100"
                                >
                                  🗑️
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: SYLLABLES (FOR SYLLABLE ROCKET) */}
          {activeTab === 'syllables' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-900">
                <p className="font-extrabold">הקלטת הברות עבור &quot;טיל ההברות&quot; 🚀</p>
                <p className="mt-1 text-indigo-800/90 leading-relaxed">
                  הקליטו הברות ברורות ונעימות (למשל: <strong>מָ</strong> = &quot;מה&quot;,{' '}
                  <strong>מוֹ</strong> = &quot;מו&quot;, <strong>מִ</strong> = &quot;מי&quot;).
                  הקלטות אלו מקבלות עדיפות ראשונה על פני הקראה אוטומטית.
                </p>
              </div>

              <div className="space-y-3">
                {ROCKET_CONSONANTS.map((cons) => (
                  <div
                    key={cons.letter}
                    className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5"
                  >
                    <div className="font-extrabold text-slate-700 text-sm">
                      האות <span className="text-lg text-slate-900">{cons.display}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {ROCKET_VOWELS.map((vowel) => {
                        const key = syllableAudioKey(cons.letter, vowel.id);
                        const isRecorded = recordedKeys.has(key);
                        const isRecNow = recordingKey === key;
                        const syl = cons.syllables[vowel.id];

                        return (
                          <div
                            key={key}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-2xl font-black text-slate-800">
                                {syl.display}
                              </span>
                              {syl.easterEgg && (
                                <span
                                  title={`מילה אמיתית: ${syl.easterEgg.word}`}
                                  className="text-base"
                                >
                                  {syl.easterEgg.emoji}
                                </span>
                              )}
                              {isRecorded && (
                                <span className="text-[11px] font-bold text-emerald-600">✓</span>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startRecordingForKey(key)}
                                className={`rounded-lg px-2 py-1 text-xs font-bold transition ${
                                  isRecNow
                                    ? 'bg-rose-500 text-white animate-pulse'
                                    : 'bg-teal-500 text-white hover:bg-teal-600'
                                }`}
                              >
                                {isRecNow ? `⏹ ${recordingSeconds}ש׳` : '🎙️'}
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(recordingKey)}
                                onClick={() => AudioManager.playSyllable(cons.letter, vowel.id)}
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                              >
                                ▶
                              </button>
                              {isRecorded && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRecording(key)}
                                  className="rounded-lg border border-rose-200 bg-rose-50 px-1.5 py-1 text-xs text-rose-600"
                                >
                                  🗑️
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: ENCOURAGEMENTS & BACKUP */}
          {activeTab === 'backup' && (
            <div className="space-y-6">
              <section className="space-y-2.5">
                <h3 className="text-lg font-extrabold text-slate-800">
                  משפטי פתיחה ועידוד בקול שלכם
                </h3>
                {ENCOURAGEMENT_PHRASES.map((phrase) => {
                  const key = phraseAudioKey(phrase.id);
                  const isRecorded = recordedKeys.has(key);
                  const isRecNow = recordingKey === key;

                  return (
                    <div
                      key={phrase.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-800">{phrase.label}</span>
                          {isRecorded && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                              הוקלט ✓
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {phrase.description} — לדוגמה: &quot;{phrase.defaultTts}&quot;
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startRecordingForKey(key)}
                          className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition ${
                            isRecNow
                              ? 'bg-rose-500 text-white animate-pulse'
                              : 'bg-teal-500 text-white hover:bg-teal-600'
                          }`}
                        >
                          {isRecNow ? `⏹ עצור (${recordingSeconds} שנ׳)` : '🎙️ הקלט'}
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(recordingKey)}
                          onClick={() => AudioManager.playPhrase(phrase.id)}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                        >
                          ▶ השמע
                        </button>
                        {isRecorded && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRecording(key)}
                            className="rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </section>

              <section className="rounded-2xl border-2 border-sky-200 bg-sky-50/60 p-4 space-y-3">
                <h3 className="text-lg font-extrabold text-slate-800">
                  גיבוי ושחזור מאוחד לכל ההקלטות 💾
                </h3>
                <p className="text-sm text-slate-600">
                  קובץ JSON מקומי אחד הכולל את כל האותיות, המילים, ההברות ומשפטי העידוד. כרגע
                  שמורות בדפדפן <strong>{recordedKeys.size}</strong> הקלטות.
                </p>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    disabled={recordedKeys.size === 0}
                    className="rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-sky-700 disabled:opacity-40 transition"
                  >
                    ⬇️ ייצוא גיבוי לקובץ
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl border-2 border-sky-300 bg-white px-4 py-2.5 text-sm font-bold text-sky-700 hover:bg-sky-50 transition"
                  >
                    ⬆️ ייבוא מקובץ גיבוי
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </div>

                {backupNotice && (
                  <div
                    className={`rounded-xl px-3.5 py-2 text-sm font-bold ${
                      backupNotice.type === 'success'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {backupNotice.text}
                  </div>
                )}

                <div className="pt-1 text-xs text-slate-500">
                  קבצי אודיו סטטיים ב-<code className="bg-white px-1.5 py-0.5 rounded">public/audio/</code>:{' '}
                  {staticCounts.letters} אותיות, {staticCounts.words} מילים,{' '}
                  {staticCounts.syllables} הברות, {staticCounts.phrases} משפטים.
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 flex justify-end">
          <button
            type="button"
            onClick={() => {
              stopActiveRecording(true);
              AudioManager.stopAllVoice();
              onClose();
            }}
            className="rounded-2xl bg-teal-500 px-6 py-2.5 text-base font-extrabold text-white shadow-sm hover:bg-teal-600 active:scale-95 transition"
          >
            שמור וחזור לגן הצלילים
          </button>
        </div>
      </div>
    </div>
  );
};
