export type GameId =
  | 'sound-monster'
  | 'rhyme-cauldron'
  | 'frog-bridge'
  | 'sorting-trucks'
  | 'syllable-rocket'
  | 'last-train-car'
  | 'letter-detective';

export type MonsterSkin = 'teal' | 'purple' | 'orange';

export type MonsterMood = 'idle' | 'anticipating' | 'happy' | 'wrong' | 'celebrating';

export type DifficultyMode = 'beginner' | 'all' | 'custom';

export type VowelId = 'a' | 'o' | 'i';

export interface WordItem {
  id: string;
  /** Base opening Hebrew letter key (e.g., 'ב', 'כ', 'פ', 'ש') */
  letter: string;
  /** Canonical opening Hebrew letter (hard variants for ב, כ, פ; שׁ for ש) */
  openingLetter: string;
  letterId: string;
  /** Hebrew word with accurate Nikud */
  word: string;
  /** Plain Israeli Hebrew (Ktiv Male) for accurate TTS fallback */
  plainWord: string;
  emoji: string;
  /** Non-sofit closing Hebrew letter, only for vetted closing-sound words */
  closingLetter?: string;
  /** Spoken Israeli Hebrew syllable count */
  syllableCount?: 1 | 2 | 3;
  /** Visual syllable breakdown (e.g., ['בָּ', 'נָ', 'נָה']) */
  syllables?: string[];
  /** Vetted rhyme group identifier (e.g., 'on', 'ag', 'ul') */
  rhymeGroup?: string;
}

export interface LetterEntry {
  /** Base Hebrew letter key (e.g., 'ב', 'כ', 'פ', 'ש') */
  letter: string;
  /** Display letter with hard dagesh or shin dot where pedagogically required (e.g., 'בּ', 'כּ', 'פּ', 'שׁ') */
  displayLetter: string;
  /** ASCII identifier used for audio keys and optional static files in public/audio/letters/{letterId}.mp3 */
  letterId: string;
  /** Hebrew letter name for parent reference */
  hebrewName: string;
  /** Coaching guide for parents recording the opening phonetic sound */
  phoneticGuide: string;
  /** Natural Hebrew TTS fallback text when no parent recording or static mp3 exists */
  ttsFallback: string;
  /** Vetted words starting with this letter's opening sound */
  words: WordItem[];
}

export interface PhraseEntry {
  id: string;
  label: string;
  description: string;
  defaultTts: string;
}

export interface RoundData {
  roundIndex: number;
  targetLetter: LetterEntry;
  correctWord: WordItem;
  choices: WordItem[];
}

export interface ParentSettings {
  difficulty: DifficultyMode;
  customLetters: string[];
  showTargetLetter: boolean;
  showWordText: boolean;
  soundEffectsEnabled: boolean;
  monsterSkin: MonsterSkin;
  visibleGames: Record<GameId, boolean>;
  detectiveVisualTwinMode: boolean;
  sortingTrucksCustomPair: [string, string] | null;
}

export interface ProgressStats {
  sessionsCompleted: number;
  totalCorrectMatches: number;
  lastPlayedIso: string | null;
}

export interface GameMeta {
  id: GameId;
  title: string;
  subtitle: string;
  emoji: string;
  cardBg: string;
  cardBorder: string;
  badgeBg: string;
  accentText: string;
}
