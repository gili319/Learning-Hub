import { BEGINNER_LETTERS, HUB_GAMES } from '../data/wordBank';
import type { GameId, ParentSettings, ProgressStats } from '../types/game';

const SETTINGS_KEY = 'sound_monster_settings_v1';
const SETTINGS_WORD_TEXT_MIGRATED_KEY = 'sound_monster_word_text_default_off_v2';
const PROGRESS_KEY = 'sound_monster_progress_v1';

export const DEFAULT_VISIBLE_GAMES: Record<GameId, boolean> = HUB_GAMES.reduce(
  (acc, game) => {
    acc[game.id] = true;
    return acc;
  },
  {} as Record<GameId, boolean>,
);

export const DEFAULT_SETTINGS: ParentSettings = {
  difficulty: 'beginner',
  customLetters: [...BEGINNER_LETTERS],
  showTargetLetter: true,
  showWordText: false,
  soundEffectsEnabled: true,
  monsterSkin: 'teal',
  visibleGames: { ...DEFAULT_VISIBLE_GAMES },
  detectiveVisualTwinMode: false,
  sortingTrucksCustomPair: null,
};

export const DEFAULT_PROGRESS: ProgressStats = {
  sessionsCompleted: 0,
  totalCorrectMatches: 0,
  lastPlayedIso: null,
};

export function loadSettings(): ParentSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, visibleGames: { ...DEFAULT_VISIBLE_GAMES } };
    const parsed = JSON.parse(raw) as Partial<ParentSettings>;
    const migrated = localStorage.getItem(SETTINGS_WORD_TEXT_MIGRATED_KEY) === '1';
    let showWordText =
      typeof parsed.showWordText === 'boolean'
        ? parsed.showWordText
        : DEFAULT_SETTINGS.showWordText;

    if (!migrated) {
      showWordText = false;
    }

    const visibleGames: Record<GameId, boolean> = { ...DEFAULT_VISIBLE_GAMES };
    if (parsed.visibleGames && typeof parsed.visibleGames === 'object') {
      for (const game of HUB_GAMES) {
        if (typeof parsed.visibleGames[game.id] === 'boolean') {
          visibleGames[game.id] = parsed.visibleGames[game.id];
        }
      }
    }

    const customPair =
      Array.isArray(parsed.sortingTrucksCustomPair) &&
      parsed.sortingTrucksCustomPair.length === 2 &&
      typeof parsed.sortingTrucksCustomPair[0] === 'string' &&
      typeof parsed.sortingTrucksCustomPair[1] === 'string' &&
      parsed.sortingTrucksCustomPair[0] !== parsed.sortingTrucksCustomPair[1]
        ? ([parsed.sortingTrucksCustomPair[0], parsed.sortingTrucksCustomPair[1]] as [
            string,
            string,
          ])
        : null;

    const resolved: ParentSettings = {
      difficulty:
        parsed.difficulty === 'beginner' ||
        parsed.difficulty === 'all' ||
        parsed.difficulty === 'custom'
          ? parsed.difficulty
          : DEFAULT_SETTINGS.difficulty,
      customLetters:
        Array.isArray(parsed.customLetters) && parsed.customLetters.length > 0
          ? parsed.customLetters.filter((x): x is string => typeof x === 'string')
          : [...DEFAULT_SETTINGS.customLetters],
      showTargetLetter:
        typeof parsed.showTargetLetter === 'boolean'
          ? parsed.showTargetLetter
          : DEFAULT_SETTINGS.showTargetLetter,
      showWordText,
      soundEffectsEnabled:
        typeof parsed.soundEffectsEnabled === 'boolean'
          ? parsed.soundEffectsEnabled
          : DEFAULT_SETTINGS.soundEffectsEnabled,
      monsterSkin:
        parsed.monsterSkin === 'teal' ||
        parsed.monsterSkin === 'purple' ||
        parsed.monsterSkin === 'orange'
          ? parsed.monsterSkin
          : DEFAULT_SETTINGS.monsterSkin,
      visibleGames,
      detectiveVisualTwinMode:
        typeof parsed.detectiveVisualTwinMode === 'boolean'
          ? parsed.detectiveVisualTwinMode
          : false,
      sortingTrucksCustomPair: customPair,
    };

    if (!migrated) {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(resolved));
      localStorage.setItem(SETTINGS_WORD_TEXT_MIGRATED_KEY, '1');
    }

    return resolved;
  } catch {
    return { ...DEFAULT_SETTINGS, visibleGames: { ...DEFAULT_VISIBLE_GAMES } };
  }
}

export function saveSettings(settings: ParentSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    localStorage.setItem(SETTINGS_WORD_TEXT_MIGRATED_KEY, '1');
  } catch {
    // Ignore storage quota issues cleanly
  }
}

export function loadProgress(): ProgressStats {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<ProgressStats>;
    return {
      sessionsCompleted:
        typeof parsed.sessionsCompleted === 'number' ? parsed.sessionsCompleted : 0,
      totalCorrectMatches:
        typeof parsed.totalCorrectMatches === 'number' ? parsed.totalCorrectMatches : 0,
      lastPlayedIso: typeof parsed.lastPlayedIso === 'string' ? parsed.lastPlayedIso : null,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: ProgressStats): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota issues cleanly
  }
}
