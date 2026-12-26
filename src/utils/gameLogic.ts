import {
  BEGINNER_LETTERS,
  CLOSING_SOUND_WORDS,
  CONFUSABLE_LETTER_GROUPS,
  LETTER_BY_CHAR,
  RHYME_WORDS,
  SYLLABLE_WORDS,
  VISUAL_TWIN_GROUPS,
  WORD_BANK,
} from '../data/wordBank';
import type { LetterEntry, ParentSettings, RoundData, WordItem } from '../types/game';

export const TOTAL_ROUNDS = 6;

/**
 * Returns true if two Hebrew letters are identical or belong to the same
 * phonetically confusable pair/group.
 */
export function areLettersConfusable(letterA: string, letterB: string): boolean {
  if (letterA === letterB) return true;
  return CONFUSABLE_LETTER_GROUPS.some(
    (group) => group.includes(letterA) && group.includes(letterB),
  );
}

/**
 * Resolves the active pool of LetterEntry objects based on ParentSettings.
 */
export function getActiveLetterPool(settings: ParentSettings): LetterEntry[] {
  if (settings.difficulty === 'beginner') {
    return WORD_BANK.filter((entry) => BEGINNER_LETTERS.includes(entry.letter));
  }
  if (settings.difficulty === 'custom') {
    const selected = WORD_BANK.filter((entry) =>
      settings.customLetters.includes(entry.letter),
    );
    if (selected.length > 0) {
      return selected;
    }
  }
  return [...WORD_BANK];
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Game 1 (Sound Monster): Generates a 6-round opening sound session.
 */
export function generateSessionRounds(settings: ParentSettings): RoundData[] {
  const activePool = getActiveLetterPool(settings);
  const rounds: RoundData[] = [];
  const usedWordIds = new Set<string>();

  const targetSequence: LetterEntry[] = [];
  let bag = shuffleArray(activePool);

  for (let i = 0; i < TOTAL_ROUNDS; i++) {
    if (bag.length === 0) {
      bag = shuffleArray(activePool);
    }

    const prevLetter = targetSequence[targetSequence.length - 1]?.letter;
    let pickIndex = 0;
    if (prevLetter && bag.length > 1 && bag[0].letter === prevLetter) {
      pickIndex = 1;
    }

    const [chosen] = bag.splice(pickIndex, 1);
    targetSequence.push(chosen);
  }

  for (let roundIndex = 0; roundIndex < TOTAL_ROUNDS; roundIndex++) {
    const targetLetter = targetSequence[roundIndex];

    const unusedTargetWords = targetLetter.words.filter((w) => !usedWordIds.has(w.id));
    const correctWord = pickRandom(
      unusedTargetWords.length > 0 ? unusedTargetWords : targetLetter.words,
    );
    usedWordIds.add(correctWord.id);

    const distractors = pickDistractors(targetLetter, activePool, 2);
    const choices = shuffleArray<WordItem>([correctWord, ...distractors]);

    rounds.push({
      roundIndex,
      targetLetter,
      correctWord,
      choices,
    });
  }

  return rounds;
}

function pickDistractors(
  target: LetterEntry,
  preferredPool: readonly LetterEntry[],
  count: number,
): WordItem[] {
  const chosenLetters: LetterEntry[] = [];

  const isEligible = (candidate: LetterEntry): boolean => {
    if (areLettersConfusable(candidate.letter, target.letter)) return false;
    return chosenLetters.every((picked) => !areLettersConfusable(candidate.letter, picked.letter));
  };

  for (const candidate of shuffleArray(preferredPool)) {
    if (chosenLetters.length >= count) break;
    if (isEligible(candidate)) {
      chosenLetters.push(candidate);
    }
  }

  if (chosenLetters.length < count) {
    for (const candidate of shuffleArray(WORD_BANK)) {
      if (chosenLetters.length >= count) break;
      if (isEligible(candidate)) {
        chosenLetters.push(candidate);
      }
    }
  }

  return chosenLetters.map((entry) => pickRandom(entry.words));
}

/**
 * Game 2 (Rhyme Cauldron): Generates 6 rhyming rounds.
 * Each round picks a target word from a distinct rhyme group, 1 matching rhyme from the same group,
 * and 2 non-rhyming distractors from distinct other groups (also avoiding identical emojis like 🏠).
 */
export interface RhymeRoundData {
  roundIndex: number;
  targetWord: WordItem;
  matchingWord: WordItem;
  choices: WordItem[];
}

export function generateRhymeRounds(): RhymeRoundData[] {
  const byGroup = new Map<string, WordItem[]>();
  for (const w of RHYME_WORDS) {
    if (!w.rhymeGroup) continue;
    const list = byGroup.get(w.rhymeGroup) ?? [];
    list.push(w);
    byGroup.set(w.rhymeGroup, list);
  }

  const eligibleGroups = Array.from(byGroup.entries()).filter(([, list]) => list.length >= 2);
  const selectedGroups = shuffleArray(eligibleGroups).slice(0, TOTAL_ROUNDS);
  const rounds: RhymeRoundData[] = [];

  selectedGroups.forEach(([groupId, groupWords], roundIndex) => {
    const shuffledGroup = shuffleArray(groupWords);
    const targetWord = shuffledGroup[0];
    const matchingWord = shuffledGroup[1];

    const distractorCandidates = shuffleArray(
      RHYME_WORDS.filter(
        (w) =>
          w.rhymeGroup !== groupId &&
          w.id !== targetWord.id &&
          w.id !== matchingWord.id &&
          w.emoji !== targetWord.emoji &&
          w.emoji !== matchingWord.emoji,
      ),
    );

    const distractors: WordItem[] = [];
    const usedGroups = new Set<string>([groupId]);
    const usedEmojis = new Set<string>([targetWord.emoji, matchingWord.emoji]);

    for (const candidate of distractorCandidates) {
      if (distractors.length >= 2) break;
      if (candidate.rhymeGroup && usedGroups.has(candidate.rhymeGroup)) continue;
      if (usedEmojis.has(candidate.emoji)) continue;
      distractors.push(candidate);
      if (candidate.rhymeGroup) usedGroups.add(candidate.rhymeGroup);
      usedEmojis.add(candidate.emoji);
    }

    rounds.push({
      roundIndex,
      targetWord,
      matchingWord,
      choices: shuffleArray([matchingWord, ...distractors]),
    });
  });

  return rounds;
}

/**
 * Game 3 (Frog Bridge): Generates 6 syllable-counting rounds with a balanced mix of 1, 2, and 3 syllables.
 */
export function generateSyllableRounds(): WordItem[] {
  const one = shuffleArray(SYLLABLE_WORDS.filter((w) => w.syllableCount === 1));
  const two = shuffleArray(SYLLABLE_WORDS.filter((w) => w.syllableCount === 2));
  const three = shuffleArray(SYLLABLE_WORDS.filter((w) => w.syllableCount === 3));

  // Balanced 6-round mix: 2 one-syllable, 2 two-syllable, 2 three-syllable words
  const picked = [
    ...one.slice(0, 2),
    ...two.slice(0, 2),
    ...three.slice(0, 2),
  ];

  return shuffleArray(picked);
}

/**
 * Game 4 (Sorting Trucks): Picks 2 phonetically distinct letters with at least 3 words each,
 * and builds a shuffled 6-item queue (3 for Truck A, 3 for Truck B).
 */
export interface SortingTrucksSession {
  truckA: LetterEntry;
  truckB: LetterEntry;
  items: WordItem[];
}

export function generateSortingTrucksSession(
  settings: ParentSettings,
): SortingTrucksSession {
  const poolWith3 = getActiveLetterPool(settings).filter((e) => e.words.length >= 3);
  const fullPoolWith3 = WORD_BANK.filter((e) => e.words.length >= 3);

  let truckA: LetterEntry | undefined;
  let truckB: LetterEntry | undefined;

  // Respect parent custom pair if valid and both have >= 3 words
  if (settings.sortingTrucksCustomPair) {
    const [charA, charB] = settings.sortingTrucksCustomPair;
    const entryA = LETTER_BY_CHAR.get(charA);
    const entryB = LETTER_BY_CHAR.get(charB);
    if (entryA && entryB && entryA.words.length >= 3 && entryB.words.length >= 3) {
      truckA = entryA;
      truckB = entryB;
    }
  }

  if (!truckA || !truckB) {
    const candidates = shuffleArray(poolWith3.length >= 2 ? poolWith3 : fullPoolWith3);
    outer: for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        if (!areLettersConfusable(candidates[i].letter, candidates[j].letter)) {
          truckA = candidates[i];
          truckB = candidates[j];
          break outer;
        }
      }
    }
  }

  if (!truckA || !truckB) {
    truckA = fullPoolWith3[0];
    truckB = fullPoolWith3[1];
  }

  const itemsA = shuffleArray(truckA.words).slice(0, 3);
  const itemsB = shuffleArray(truckB.words).slice(0, 3);

  return {
    truckA,
    truckB,
    items: shuffleArray([...itemsA, ...itemsB]),
  };
}

/**
 * Game 6 (Last Train Car): Generates 6 closing-sound rounds (non-sofit letters only)
 * with 2 non-confusable distractor letters per round.
 */
export interface ClosingRoundData {
  roundIndex: number;
  word: WordItem;
  correctLetter: string;
  choices: string[];
}

const ALL_CLOSING_LETTERS = ['ג', 'ב', 'ת', 'ל', 'ס', 'ר', 'ש', 'ד'];

export function generateClosingSoundRounds(): ClosingRoundData[] {
  // Prefer distinct closing letters across the 6 rounds
  const byClosing = new Map<string, WordItem[]>();
  for (const w of CLOSING_SOUND_WORDS) {
    if (!w.closingLetter) continue;
    const arr = byClosing.get(w.closingLetter) ?? [];
    arr.push(w);
    byClosing.set(w.closingLetter, arr);
  }

  const chosenLetters = shuffleArray(Array.from(byClosing.keys())).slice(0, TOTAL_ROUNDS);
  return chosenLetters.map((correctLetter, roundIndex) => {
    const word = pickRandom(byClosing.get(correctLetter)!);
    const distractors: string[] = [];

    for (const cand of shuffleArray(ALL_CLOSING_LETTERS)) {
      if (distractors.length >= 2) break;
      if (areLettersConfusable(cand, correctLetter)) continue;
      if (distractors.some((d) => areLettersConfusable(cand, d))) continue;
      distractors.push(cand);
    }

    return {
      roundIndex,
      word,
      correctLetter,
      choices: shuffleArray([correctLetter, ...distractors]),
    };
  });
}

/**
 * Game 7 (Letter Detective): Generates target letter + 5 target placements and 7 distractor placements.
 */
export interface DetectiveToken {
  id: string;
  letter: string;
  displayLetter: string;
  isTarget: boolean;
  slotIndex: number;
}

export interface DetectiveRoundData {
  targetLetter: string;
  targetDisplay: string;
  tokens: DetectiveToken[];
}

const DETECTIVE_ALL_LETTERS = [
  'א',
  'ב',
  'ג',
  'ד',
  'ה',
  'ו',
  'ז',
  'ח',
  'ט',
  'י',
  'כ',
  'ל',
  'מ',
  'נ',
  'ס',
  'ע',
  'פ',
  'צ',
  'ק',
  'ר',
  'ש',
  'ת',
];

export function generateDetectiveRound(
  settings: ParentSettings,
  slotCount: number,
  previousTarget?: string,
): DetectiveRoundData {
  let targetLetter: string;
  let distractorPool: string[];

  if (settings.detectiveVisualTwinMode) {
    const eligibleTwins = VISUAL_TWIN_GROUPS.flatMap((pair) =>
      pair.filter((ch) => ch !== 'ם' && ch !== previousTarget),
    );
    targetLetter = pickRandom(eligibleTwins);
    const twinPair = VISUAL_TWIN_GROUPS.find((p) => p.includes(targetLetter)) ?? [];
    const twinPartner = twinPair.filter((c) => c !== targetLetter);
    const extraDistractors = shuffleArray(
      DETECTIVE_ALL_LETTERS.filter((l) => l !== targetLetter && !twinPartner.includes(l)),
    ).slice(0, 3);
    // Heavily weight the visual twin partner (4-5 copies + 2-3 other letters)
    distractorPool = [...twinPartner, ...twinPartner, ...twinPartner, ...twinPartner, ...extraDistractors];
  } else {
    const activeLetters = getActiveLetterPool(settings).map((e) => e.letter);
    const candidates = activeLetters.filter((l) => l !== previousTarget);
    targetLetter = pickRandom(candidates.length > 0 ? candidates : activeLetters);
    distractorPool = shuffleArray(
      DETECTIVE_ALL_LETTERS.filter((l) => l !== targetLetter),
    );
  }

  const targetCount = 5;
  const distractorCount = Math.min(7, Math.max(6, slotCount - targetCount));
  const chosenSlots = shuffleArray(Array.from({ length: slotCount }, (_, i) => i)).slice(
    0,
    targetCount + distractorCount,
  );

  const tokens: DetectiveToken[] = [];
  for (let i = 0; i < targetCount; i++) {
    tokens.push({
      id: `target-${i}`,
      letter: targetLetter,
      displayLetter: targetLetter,
      isTarget: true,
      slotIndex: chosenSlots[i],
    });
  }

  for (let i = 0; i < distractorCount; i++) {
    const distLetter = distractorPool[i % distractorPool.length];
    tokens.push({
      id: `dist-${i}`,
      letter: distLetter,
      displayLetter: distLetter,
      isTarget: false,
      slotIndex: chosenSlots[targetCount + i],
    });
  }

  return {
    targetLetter,
    targetDisplay: targetLetter,
    tokens,
  };
}
