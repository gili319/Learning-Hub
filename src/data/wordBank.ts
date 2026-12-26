import type { GameMeta, LetterEntry, PhraseEntry, VowelId, WordItem } from '../types/game';

/**
 * Phonetically confusable Hebrew letter groups.
 * Two letters belonging to the same group will NEVER appear together as target + distractor
 * (or as two distractors) in the same round.
 */
export const CONFUSABLE_LETTER_GROUPS: readonly (readonly string[])[] = [
  ['א', 'ע', 'ה'],
  ['כ', 'ק'],
  ['ט', 'ת'],
  ['ח', 'כ'],
  ['ס', 'ש'],
  ['ב', 'ו'],
];

/**
 * Visually similar Hebrew letter pairs for Letter Detective's Visual Twin Challenge.
 */
export const VISUAL_TWIN_GROUPS: readonly (readonly string[])[] = [
  ['ב', 'כ'],
  ['ד', 'ר'],
  ['ח', 'ה'],
  ['ו', 'ז'],
  ['ס', 'ם'],
];

/**
 * Beginner mode distinct letter pool (recommended starting set for age 3.5).
 */
export const BEGINNER_LETTERS: readonly string[] = [
  'א',
  'ב',
  'ג',
  'ד',
  'ל',
  'מ',
  'נ',
  'ס',
  'פ',
  'ר',
  'ש',
  'ת',
];

/**
 * Hub game definitions for all 7 Sound Garden games.
 */
export const HUB_GAMES: readonly GameMeta[] = [
  {
    id: 'sound-monster',
    title: 'מפלצת הצלילים',
    subtitle: 'צליל פותח',
    emoji: '👾',
    cardBg: 'from-teal-50 to-emerald-50',
    cardBorder: 'border-teal-200 hover:border-teal-400',
    badgeBg: 'bg-teal-100 text-teal-800',
    accentText: 'text-teal-700',
  },
  {
    id: 'rhyme-cauldron',
    title: 'קדירת החרוזים',
    subtitle: 'חרוזים',
    emoji: '🧙‍♀️',
    cardBg: 'from-purple-50 to-fuchsia-50',
    cardBorder: 'border-purple-200 hover:border-purple-400',
    badgeBg: 'bg-purple-100 text-purple-800',
    accentText: 'text-purple-700',
  },
  {
    id: 'frog-bridge',
    title: 'גשר הצפרדע',
    subtitle: 'הברות וקצב',
    emoji: '🐸',
    cardBg: 'from-lime-50 to-green-50',
    cardBorder: 'border-lime-300 hover:border-green-400',
    badgeBg: 'bg-lime-100 text-green-800',
    accentText: 'text-green-700',
  },
  {
    id: 'sorting-trucks',
    title: 'משאית המיון',
    subtitle: 'הבחנה בין 2 צלילים',
    emoji: '🚚',
    cardBg: 'from-amber-50 to-orange-50',
    cardBorder: 'border-amber-200 hover:border-orange-400',
    badgeBg: 'bg-amber-100 text-amber-800',
    accentText: 'text-orange-700',
  },
  {
    id: 'syllable-rocket',
    title: 'טיל ההברות',
    subtitle: 'חיבור אות + ניקוד',
    emoji: '🚀',
    cardBg: 'from-sky-50 to-indigo-50',
    cardBorder: 'border-sky-200 hover:border-indigo-400',
    badgeBg: 'bg-sky-100 text-indigo-800',
    accentText: 'text-indigo-700',
  },
  {
    id: 'last-train-car',
    title: 'הקרון האחרון',
    subtitle: 'צליל סוגר',
    emoji: '🚂',
    cardBg: 'from-rose-50 to-pink-50',
    cardBorder: 'border-rose-200 hover:border-rose-400',
    badgeBg: 'bg-rose-100 text-rose-800',
    accentText: 'text-rose-700',
  },
  {
    id: 'letter-detective',
    title: 'בלש האותיות',
    subtitle: 'זיהוי אותיות בתמונה',
    emoji: '🔎',
    cardBg: 'from-yellow-50 to-amber-50',
    cardBorder: 'border-yellow-300 hover:border-amber-400',
    badgeBg: 'bg-yellow-100 text-amber-900',
    accentText: 'text-amber-800',
  },
];

interface WordExtras {
  closingLetter?: string;
  syllableCount?: 1 | 2 | 3;
  syllables?: string[];
  rhymeGroup?: string;
}

function makeWord(
  id: string,
  letter: string,
  letterId: string,
  word: string,
  plainWord: string,
  emoji: string,
  extras: WordExtras = {},
): WordItem {
  return {
    id,
    letter,
    openingLetter: letter,
    letterId,
    word,
    plainWord,
    emoji,
    ...extras,
  };
}

/**
 * Unified vetted Hebrew phonological awareness word bank.
 * Preserves ALL original Sound Monster word IDs and adds vetted rhyme, syllable,
 * and closing-sound words for the 7-game Sound Garden hub.
 */
export const WORD_BANK: readonly LetterEntry[] = [
  {
    letter: 'א',
    displayLetter: 'א',
    letterId: 'alef',
    hebrewName: 'אָלֶף',
    phoneticGuide: 'אָ... (צליל פותח רך כמו אַרְיֵה, אַנָנָס)',
    ttsFallback: 'הצליל של האות אָלֶף, אָ',
    words: [
      makeWord('arye', 'א', 'alef', 'אַרְיֵה', 'אריה', '🦁', {
        syllableCount: 2,
        syllables: ['אַרְ', 'יֵה'],
      }),
      makeWord('avatiach', 'א', 'alef', 'אֲבַטִּיחַ', 'אבטיח', '🍉'),
      makeWord('ananas', 'א', 'alef', 'אַנָנָס', 'אננס', '🍍', {
        closingLetter: 'ס',
        syllableCount: 3,
        syllables: ['אַ', 'נָ', 'נָס'],
      }),
      makeWord('ozen', 'א', 'alef', 'אֹזֶן', 'אוזן', '👂'),
      makeWord('otobus', 'א', 'alef', 'אוֹטוֹבּוּס', 'אוטובוס', '🚌', {
        closingLetter: 'ס',
        rhymeGroup: 'us',
      }),
    ],
  },
  {
    letter: 'ב',
    displayLetter: 'בּ',
    letterId: 'bet',
    hebrewName: 'בֵּית דגושה',
    phoneticGuide: 'בְּ... (דגושה, כמו בָּנָנָה, בַּלּוֹן)',
    ttsFallback: 'הצליל בְּ, של האות בֵּית דגושה',
    words: [
      makeWord('banana', 'ב', 'bet', 'בָּנָנָה', 'בננה', '🍌', {
        syllableCount: 3,
        syllables: ['בָּ', 'נָ', 'נָה'],
      }),
      makeWord('balon', 'ב', 'bet', 'בַּלּוֹן', 'בלון', '🎈', {
        syllableCount: 2,
        syllables: ['בַּ', 'לּוֹן'],
        rhymeGroup: 'on',
      }),
      makeWord('bayit', 'ב', 'bet', 'בַּיִת', 'בית', '🏠', {
        closingLetter: 'ת',
        syllableCount: 2,
        syllables: ['בַּ', 'יִת'],
        rhymeGroup: 'ayit',
      }),
      makeWord('barvaz', 'ב', 'bet', 'בַּרְוָז', 'ברווז', '🦆'),
    ],
  },
  {
    letter: 'ג',
    displayLetter: 'ג',
    letterId: 'gimel',
    hebrewName: 'גִּימֶל',
    phoneticGuide: 'גְּ... (כמו גְּלִידָה, גָּמָל)',
    ttsFallback: 'הצליל גְּ, של האות גִּימֶל',
    words: [
      makeWord('glida', 'ג', 'gimel', 'גְּלִידָה', 'גלידה', '🍦'),
      makeWord('gezer', 'ג', 'gimel', 'גֶּזֶר', 'גזר', '🥕', {
        closingLetter: 'ר',
        syllableCount: 2,
        syllables: ['גֶּ', 'זֶר'],
      }),
      makeWord('gamal', 'ג', 'gimel', 'גָּמָל', 'גמל', '🐪', {
        closingLetter: 'ל',
        syllableCount: 2,
        syllables: ['גָּ', 'מָל'],
      }),
      makeWord('gitara', 'ג', 'gimel', 'גִּיטָרָה', 'גיטרה', '🎸'),
      makeWord('gag', 'ג', 'gimel', 'גָּג', 'גג', '🏠', {
        closingLetter: 'ג',
        syllableCount: 1,
        syllables: ['גָּג'],
        rhymeGroup: 'ag',
      }),
    ],
  },
  {
    letter: 'ד',
    displayLetter: 'ד',
    letterId: 'dalet',
    hebrewName: 'דָּלֶת',
    phoneticGuide: 'דְּ... (כמו דָּג, דֹּב)',
    ttsFallback: 'הצליל דְּ, של האות דָּלֶת',
    words: [
      makeWord('dag', 'ד', 'dalet', 'דָּג', 'דג', '🐟', {
        closingLetter: 'ג',
        syllableCount: 1,
        syllables: ['דָּג'],
        rhymeGroup: 'ag',
      }),
      makeWord('dov', 'ד', 'dalet', 'דֹּב', 'דוב', '🐻', {
        closingLetter: 'ב',
        syllableCount: 1,
        syllables: ['דֹּב'],
      }),
      makeWord('dvora', 'ד', 'dalet', 'דְּבוֹרָה', 'דבורה', '🐝'),
      makeWord('dinozaur', 'ד', 'dalet', 'דִּינוֹזָאוּר', 'דינוזאור', '🦖'),
    ],
  },
  {
    letter: 'ה',
    displayLetter: 'ה',
    letterId: 'he',
    hebrewName: 'הֵא',
    phoneticGuide: 'הְ... (נשיפה עדינה כמו הַר, הִפּוֹפּוֹטָם)',
    ttsFallback: 'הצליל הַ, של האות הֵא',
    words: [
      makeWord('har', 'ה', 'he', 'הַר', 'הר', '⛰️', {
        closingLetter: 'ר',
        syllableCount: 1,
        syllables: ['הַר'],
        rhymeGroup: 'ar',
      }),
      makeWord('helikopter', 'ה', 'he', 'הֶלִיקוֹפְּטֶר', 'הליקופטר', '🚁'),
      makeWord('hipopotam', 'ה', 'he', 'הִפּוֹפּוֹטָם', 'היפופוטם', '🦛'),
    ],
  },
  {
    letter: 'ז',
    displayLetter: 'ז',
    letterId: 'zayin',
    hebrewName: 'זַיִן',
    phoneticGuide: 'זזז... (כמו זֶבְּרָה, זַחַל)',
    ttsFallback: 'הצליל זְ, של האות זַיִן',
    words: [
      makeWord('zebra', 'ז', 'zayin', 'זֶבְּרָה', 'זברה', '🦓', {
        syllableCount: 2,
        syllables: ['זֶבְּ', 'רָה'],
      }),
      makeWord('zachal', 'ז', 'zayin', 'זַחַל', 'זחל', '🐛'),
      makeWord('zayit', 'ז', 'zayin', 'זַיִת', 'זית', '🫒', {
        closingLetter: 'ת',
        syllableCount: 2,
        syllables: ['זַ', 'יִת'],
        rhymeGroup: 'ayit',
      }),
    ],
  },
  {
    letter: 'ח',
    displayLetter: 'ח',
    letterId: 'chet',
    hebrewName: 'חֵית',
    phoneticGuide: 'חחח... (כמו חָתוּל, חַלּוֹן)',
    ttsFallback: 'הצליל חְ, של האות חֵית',
    words: [
      makeWord('chatul', 'ח', 'chet', 'חָתוּל', 'חתול', '🐱', {
        closingLetter: 'ל',
        syllableCount: 2,
        syllables: ['חָ', 'תוּל'],
        rhymeGroup: 'ul',
      }),
      makeWord('chilazon', 'ח', 'chet', 'חִלָּזוֹן', 'חילזון', '🐌'),
      makeWord('chalon', 'ח', 'chet', 'חַלּוֹן', 'חלון', '🪟', {
        syllableCount: 2,
        syllables: ['חַ', 'לּוֹן'],
        rhymeGroup: 'on',
      }),
      makeWord('chalav', 'ח', 'chet', 'חָלָב', 'חלב', '🥛', {
        closingLetter: 'ב',
        syllableCount: 2,
        syllables: ['חָ', 'לָב'],
        rhymeGroup: 'av',
      }),
      makeWord('chanut', 'ח', 'chet', 'חֲנוּת', 'חנות', '🏪', {
        closingLetter: 'ת',
        rhymeGroup: 'ut',
      }),
      makeWord('chut', 'ח', 'chet', 'חוּט', 'חוט', '🧵', {
        syllableCount: 1,
        syllables: ['חוּט'],
        rhymeGroup: 'ut',
      }),
    ],
  },
  {
    letter: 'ט',
    displayLetter: 'ט',
    letterId: 'tet',
    hebrewName: 'טֵית',
    phoneticGuide: 'טְ... (כמו טְרַקְטוֹר, טִיל)',
    ttsFallback: 'הצליל טְ, של האות טֵית',
    words: [
      makeWord('traktor', 'ט', 'tet', 'טְרַקְטוֹר', 'טרקטור', '🚜'),
      makeWord('til', 'ט', 'tet', 'טִיל', 'טיל', '🚀', {
        closingLetter: 'ל',
        syllableCount: 1,
        syllables: ['טִיל'],
        rhymeGroup: 'il',
      }),
      makeWord('telefon', 'ט', 'tet', 'טֶלֶפוֹן', 'טלפון', '☎️'),
    ],
  },
  {
    letter: 'י',
    displayLetter: 'י',
    letterId: 'yod',
    hebrewName: 'יוֹד',
    phoneticGuide: 'יְ... (כמו יָרֵחַ, יָד)',
    ttsFallback: 'הצליל יְ, של האות יוֹד',
    words: [
      makeWord('yareach', 'י', 'yod', 'יָרֵחַ', 'ירח', '🌙'),
      makeWord('yanshuf', 'י', 'yod', 'יַנְשׁוּף', 'ינשוף', '🦉'),
      makeWord('yad', 'י', 'yod', 'יָד', 'יד', '✋', {
        closingLetter: 'ד',
        syllableCount: 1,
        syllables: ['יָד'],
      }),
    ],
  },
  {
    letter: 'כ',
    displayLetter: 'כּ',
    letterId: 'kaf',
    hebrewName: 'כַּף דגושה',
    phoneticGuide: 'כְּ... (דגושה, כמו כֶּלֶב, כַּדּוּר)',
    ttsFallback: 'הצליל קְ, של האות כַּף דגושה',
    words: [
      makeWord('kelev', 'כ', 'kaf', 'כֶּלֶב', 'כלב', '🐶', {
        closingLetter: 'ב',
        syllableCount: 2,
        syllables: ['כֶּ', 'לֶב'],
      }),
      makeWord('kadur', 'כ', 'kaf', 'כַּדּוּר', 'כדור', '⚽', {
        closingLetter: 'ר',
        syllableCount: 2,
        syllables: ['כַּ', 'דּוּר'],
      }),
      makeWord('kochav', 'כ', 'kaf', 'כּוֹכָב', 'כוכב', '⭐', {
        closingLetter: 'ב',
        syllableCount: 2,
        syllables: ['כּוֹ', 'כָב'],
        rhymeGroup: 'av',
      }),
      makeWord('kise', 'כ', 'kaf', 'כִּיסֵּא', 'כיסא', '🪑'),
    ],
  },
  {
    letter: 'ל',
    displayLetter: 'ל',
    letterId: 'lamed',
    hebrewName: 'לָמֶד',
    phoneticGuide: 'ללל... (כמו לֵב, לִימוֹן)',
    ttsFallback: 'הצליל לְ, של האות לָמֶד',
    words: [
      makeWord('lev', 'ל', 'lamed', 'לֵב', 'לב', '❤️', {
        closingLetter: 'ב',
        syllableCount: 1,
        syllables: ['לֵב'],
      }),
      makeWord('limon', 'ל', 'lamed', 'לִימוֹן', 'לימון', '🍋', {
        syllableCount: 2,
        syllables: ['לִי', 'מוֹן'],
        rhymeGroup: 'on',
      }),
      makeWord('livyatan', 'ל', 'lamed', 'לִוְיָתָן', 'לווייתן', '🐋'),
    ],
  },
  {
    letter: 'מ',
    displayLetter: 'מ',
    letterId: 'mem',
    hebrewName: 'מֵם',
    phoneticGuide: 'מממ... (כמו מָטוֹס, מְכוֹנִית)',
    ttsFallback: 'הצליל מְ, של האות מֵם',
    words: [
      makeWord('matos', 'מ', 'mem', 'מָטוֹס', 'מטוס', '✈️', {
        closingLetter: 'ס',
        syllableCount: 2,
        syllables: ['מָ', 'טוֹס'],
      }),
      makeWord('mechonit', 'מ', 'mem', 'מְכוֹנִית', 'מכונית', '🚗', {
        closingLetter: 'ת',
        syllableCount: 3,
        syllables: ['מְ', 'כוֹ', 'נִית'],
      }),
      makeWord('mafteach', 'מ', 'mem', 'מַפְתֵּחַ', 'מפתח', '🔑'),
      makeWord('mitriya', 'מ', 'mem', 'מִטְרִיָּה', 'מטרייה', '☂️', {
        syllableCount: 3,
        syllables: ['מִטְ', 'רִי', 'יָה'],
      }),
      makeWord('manul', 'מ', 'mem', 'מַנְעוּל', 'מנעול', '🔒', {
        closingLetter: 'ל',
        syllableCount: 2,
        syllables: ['מַנְ', 'עוּל'],
        rhymeGroup: 'ul',
      }),
      makeWord('meil', 'מ', 'mem', 'מְעִיל', 'מעיל', '🧥', {
        closingLetter: 'ל',
        syllableCount: 2,
        syllables: ['מְ', 'עִיל'],
        rhymeGroup: 'il',
      }),
    ],
  },
  {
    letter: 'נ',
    displayLetter: 'נ',
    letterId: 'nun',
    hebrewName: 'נוּן',
    phoneticGuide: 'נננ... (כמו נָחָשׁ, נֵר)',
    ttsFallback: 'הצליל נְ, של האות נוּן',
    words: [
      makeWord('nachash', 'נ', 'nun', 'נָחָשׁ', 'נחש', '🐍', {
        closingLetter: 'ש',
        syllableCount: 2,
        syllables: ['נָ', 'חָשׁ'],
      }),
      makeWord('ner', 'נ', 'nun', 'נֵר', 'נר', '🕯️', {
        closingLetter: 'ר',
        syllableCount: 1,
        syllables: ['נֵר'],
        rhymeGroup: 'er',
      }),
      makeWord('naal', 'נ', 'nun', 'נַעַל', 'נעל', '👟'),
      makeWord('namer', 'נ', 'nun', 'נָמֵר', 'נמר', '🐆', {
        closingLetter: 'ר',
        syllableCount: 2,
        syllables: ['נָ', 'מֵר'],
        rhymeGroup: 'er',
      }),
    ],
  },
  {
    letter: 'ס',
    displayLetter: 'ס',
    letterId: 'samekh',
    hebrewName: 'סָמֶךְ',
    phoneticGuide: 'ססס... (כמו סוּס, סִירָה)',
    ttsFallback: 'הצליל סְ, של האות סָמֶךְ',
    words: [
      makeWord('sus', 'ס', 'samekh', 'סוּס', 'סוס', '🐴', {
        closingLetter: 'ס',
        syllableCount: 1,
        syllables: ['סוּס'],
        rhymeGroup: 'us',
      }),
      makeWord('sira', 'ס', 'samekh', 'סִירָה', 'סירה', '⛵'),
      makeWord('sukariya', 'ס', 'samekh', 'סֻכָּרִיָּה', 'סוכרייה', '🍬'),
      makeWord('sefer', 'ס', 'samekh', 'סֵפֶר', 'ספר', '📖'),
    ],
  },
  {
    letter: 'ע',
    displayLetter: 'ע',
    letterId: 'ayin',
    hebrewName: 'עַיִן',
    phoneticGuide: 'עָ/אֵ... (כמו עֻגָּה, עֵץ, עַנָּן)',
    ttsFallback: 'הצליל של האות עַיִן',
    words: [
      makeWord('uga', 'ע', 'ayin', 'עֻגָּה', 'עוגה', '🎂', {
        syllableCount: 2,
        syllables: ['עוּ', 'גָה'],
      }),
      makeWord('etz', 'ע', 'ayin', 'עֵץ', 'עץ', '🌳', {
        syllableCount: 1,
        syllables: ['עֵץ'],
      }),
      makeWord('anan', 'ע', 'ayin', 'עַנָּן', 'ענן', '☁️'),
      makeWord('anavim', 'ע', 'ayin', 'עֲנָבִים', 'ענבים', '🍇', {
        syllableCount: 3,
        syllables: ['עֲ', 'נָ', 'בִים'],
      }),
      makeWord('achbar', 'ע', 'ayin', 'עַכְבָּר', 'עכבר', '🐭', {
        closingLetter: 'ר',
        syllableCount: 2,
        syllables: ['עַכְ', 'בָּר'],
        rhymeGroup: 'ar',
      }),
    ],
  },
  {
    letter: 'פ',
    displayLetter: 'פּ',
    letterId: 'pe',
    hebrewName: 'פֵּא דגושה',
    phoneticGuide: 'פְּ... (דגושה, כמו פִּיל, פַּרְפַּר)',
    ttsFallback: 'הצליל פְּ, של האות פֵּא דגושה',
    words: [
      makeWord('pil', 'פ', 'pe', 'פִּיל', 'פיל', '🐘', {
        closingLetter: 'ל',
        syllableCount: 1,
        syllables: ['פִּיל'],
        rhymeGroup: 'il',
      }),
      makeWord('parpar', 'פ', 'pe', 'פַּרְפַּר', 'פרפר', '🦋', {
        closingLetter: 'ר',
        syllableCount: 2,
        syllables: ['פַּרְ', 'פַּר'],
        rhymeGroup: 'ar',
      }),
      makeWord('para', 'פ', 'pe', 'פָּרָה', 'פרה', '🐄', {
        syllableCount: 2,
        syllables: ['פָּ', 'רָה'],
      }),
      makeWord('pitza', 'פ', 'pe', 'פִּיצָה', 'פיצה', '🍕', {
        syllableCount: 2,
        syllables: ['פִּי', 'צָה'],
      }),
    ],
  },
  {
    letter: 'צ',
    displayLetter: 'צ',
    letterId: 'tsadi',
    hebrewName: 'צָדִי',
    phoneticGuide: 'צְ... (כמו צָב, צִפּוֹר)',
    ttsFallback: 'הצליל צְ, של האות צָדִי',
    words: [
      makeWord('tzav', 'צ', 'tsadi', 'צָב', 'צב', '🐢', {
        closingLetter: 'ב',
        syllableCount: 1,
        syllables: ['צָב'],
        rhymeGroup: 'av',
      }),
      makeWord('tzfardea', 'צ', 'tsadi', 'צְפַרְדֵּעַ', 'צפרדע', '🐸'),
      makeWord('tzipor', 'צ', 'tsadi', 'צִפּוֹר', 'ציפור', '🐦'),
    ],
  },
  {
    letter: 'ק',
    displayLetter: 'ק',
    letterId: 'qof',
    hebrewName: 'קוֹף',
    phoneticGuide: 'קְ... (כמו קוֹף, קֶשֶׁת)',
    ttsFallback: 'הצליל קְ, של האות קוֹף',
    words: [
      makeWord('kof', 'ק', 'qof', 'קוֹף', 'קוף', '🐒', {
        syllableCount: 1,
        syllables: ['קוֹף'],
      }),
      makeWord('keshet', 'ק', 'qof', 'קֶשֶׁת', 'קשת', '🌈'),
      makeWord('kipod', 'ק', 'qof', 'קִפּוֹד', 'קיפוד', '🦔', {
        closingLetter: 'ד',
      }),
      makeWord('kubiya', 'ק', 'qof', 'קֻבִּיָּה', 'קובייה', '🎲'),
    ],
  },
  {
    letter: 'ר',
    displayLetter: 'ר',
    letterId: 'resh',
    hebrewName: 'רֵישׁ',
    phoneticGuide: 'ררר... (כמו רַכֶּבֶת, רוֹבוֹט)',
    ttsFallback: 'הצליל רְ, של האות רֵישׁ',
    words: [
      makeWord('rakevet', 'ר', 'resh', 'רַכֶּבֶת', 'רכבת', '🚂', {
        closingLetter: 'ת',
        syllableCount: 3,
        syllables: ['רַ', 'כֶּ', 'בֶת'],
      }),
      makeWord('robot', 'ר', 'resh', 'רוֹבוֹט', 'רובוט', '🤖'),
      makeWord('regel', 'ר', 'resh', 'רֶגֶל', 'רגל', '🦶'),
    ],
  },
  {
    letter: 'ש',
    displayLetter: 'שׁ',
    letterId: 'shin',
    hebrewName: 'שִׁין',
    phoneticGuide: 'ששש... (שִׁין ימנית, כמו שֶׁמֶשׁ, שׁוֹקוֹלָד)',
    ttsFallback: 'הצליל שְׁ, של האות שִׁין',
    words: [
      makeWord('shemesh', 'ש', 'shin', 'שֶׁמֶשׁ', 'שמש', '☀️', {
        closingLetter: 'ש',
        syllableCount: 2,
        syllables: ['שֶׁ', 'מֶשׁ'],
      }),
      makeWord('shokolad', 'ש', 'shin', 'שׁוֹקוֹלָד', 'שוקולד', '🍫', {
        closingLetter: 'ד',
        syllableCount: 3,
        syllables: ['שׁוֹ', 'קוֹ', 'לָד'],
      }),
      makeWord('shaon', 'ש', 'shin', 'שָׁעוֹן', 'שעון', '⏰', {
        syllableCount: 2,
        syllables: ['שָׁ', 'עוֹן'],
        rhymeGroup: 'on',
      }),
      makeWord('shual', 'ש', 'shin', 'שׁוּעָל', 'שועל', '🦊'),
      makeWord('shablul', 'ש', 'shin', 'שַׁבְּלוּל', 'שבלול', '🐌', {
        closingLetter: 'ל',
        rhymeGroup: 'ul',
      }),
    ],
  },
  {
    letter: 'ת',
    displayLetter: 'ת',
    letterId: 'tav',
    hebrewName: 'תָּו',
    phoneticGuide: 'תְּ... (כמו תַּפּוּחַ, תּוּת)',
    ttsFallback: 'הצליל תְּ, של האות תָּו',
    words: [
      makeWord('tapuach', 'ת', 'tav', 'תַּפּוּחַ', 'תפוח', '🍎', {
        syllableCount: 3,
        syllables: ['תַּ', 'פּוּ', 'חַ'],
      }),
      makeWord('tut', 'ת', 'tav', 'תּוּת', 'תות', '🍓', {
        closingLetter: 'ת',
        syllableCount: 1,
        syllables: ['תּוּת'],
        rhymeGroup: 'ut',
      }),
      makeWord('tarnegol', 'ת', 'tav', 'תַּרְנְגוֹל', 'תרנגול', '🐓', {
        syllableCount: 3,
        syllables: ['תַּרְ', 'נְ', 'גוֹל'],
      }),
      makeWord('tuki', 'ת', 'tav', 'תֻּכִּי', 'תוכי', '🦜', {
        syllableCount: 2,
        syllables: ['תּוּ', 'כִּי'],
      }),
    ],
  },
];

export const ENCOURAGEMENT_PHRASES: readonly PhraseEntry[] = [
  {
    id: 'prompt_intro',
    label: 'פתיח שאלה',
    description: 'נשמע לפני צליל האות בתחילת סיבוב',
    defaultTts: 'תביאו לי משהו שמתחיל בצליל',
  },
  {
    id: 'correct_1',
    label: 'עידוד להצלחה 1',
    description: 'נשמע לאחר תשובה נכונה',
    defaultTts: 'כל הכבוד! איזה יופי!',
  },
  {
    id: 'correct_2',
    label: 'עידוד להצלחה 2',
    description: 'גיוון לעידוד לאחר תשובה נכונה',
    defaultTts: 'מעולה! הצלחת!',
  },
  {
    id: 'correct_3',
    label: 'עידוד להצלחה 3',
    description: 'גיוון נוסף לעידוד לאחר תשובה נכונה',
    defaultTts: 'וואו! איזו חכמה!',
  },
  {
    id: 'wrong_1',
    label: 'עידוד עדין לניסיון נוסף',
    description: 'נשמע כשבוחרים תשובה אחרת (רך ומעודד)',
    defaultTts: 'אופס, בואו נקשיב שוב וננסה!',
  },
  {
    id: 'victory',
    label: 'חגיגת סיום',
    description: 'נשמע בסיום משחק',
    defaultTts: 'יש! כל הכבוד! הצלחת את הכל!',
  },
];

/**
 * Syllable Rocket starter consonants & vowels with accurate Nikud and real-word Easter eggs.
 */
export interface RocketConsonant {
  letter: string;
  display: string;
  syllables: Record<
    VowelId,
    {
      display: string;
      tts: string;
      easterEgg?: {
        word: string;
        emoji: string;
        label: string;
        tts: string;
      };
    }
  >;
}

export const ROCKET_VOWELS: readonly {
  id: VowelId;
  label: string;
  name: string;
  colorBg: string;
  colorBorder: string;
  flameColor: string;
  tts: string;
}[] = [
  {
    id: 'a',
    label: 'אַ',
    name: 'פתח / קמץ (אַ)',
    colorBg: 'bg-rose-500 hover:bg-rose-600',
    colorBorder: 'border-rose-300',
    flameColor: '#F43F5E',
    tts: 'אָה',
  },
  {
    id: 'o',
    label: 'אוֹ',
    name: 'חולם (אוֹ)',
    colorBg: 'bg-sky-500 hover:bg-sky-600',
    colorBorder: 'border-sky-300',
    flameColor: '#0EA5E9',
    tts: 'אוֹ',
  },
  {
    id: 'i',
    label: 'אִ',
    name: 'חיריק (אִ)',
    colorBg: 'bg-emerald-500 hover:bg-emerald-600',
    colorBorder: 'border-emerald-300',
    flameColor: '#10B981',
    tts: 'אִי',
  },
];

export const ROCKET_CONSONANTS: readonly RocketConsonant[] = [
  {
    letter: 'ב',
    display: 'בּ',
    syllables: {
      a: {
        display: 'בָּ',
        tts: 'בָּא',
        easterEgg: { word: 'בָּא', emoji: '👋', label: 'בָּא!', tts: 'בָּא!' },
      },
      o: {
        display: 'בּוֹ',
        tts: 'בּוֹ',
        easterEgg: { word: 'בּוֹ', emoji: '👻', label: 'בּוֹ!', tts: 'בּוֹ!' },
      },
      i: { display: 'בִּ', tts: 'בִּי' },
    },
  },
  {
    letter: 'ג',
    display: 'ג',
    syllables: {
      a: { display: 'גָּ', tts: 'גָּה' },
      o: { display: 'גוֹ', tts: 'גוֹ' },
      i: { display: 'גִּ', tts: 'גִּי' },
    },
  },
  {
    letter: 'ד',
    display: 'ד',
    syllables: {
      a: { display: 'דָּ', tts: 'דָּה' },
      o: {
        display: 'דּוֹ',
        tts: 'דּוֹ',
        easterEgg: { word: 'דּוֹ', emoji: '🎵', label: 'דּוֹ!', tts: 'דּוֹ! כמו תו במוזיקה!' },
      },
      i: { display: 'דִּ', tts: 'דִּי' },
    },
  },
  {
    letter: 'ל',
    display: 'ל',
    syllables: {
      a: { display: 'לָ', tts: 'לָה' },
      o: {
        display: 'לוֹ',
        tts: 'לֹא',
        easterEgg: { word: 'לֹא', emoji: '🙅', label: 'לֹא!', tts: 'לֹא!' },
      },
      i: {
        display: 'לִ',
        tts: 'לִי',
        easterEgg: { word: 'לִי', emoji: '❤️', label: 'לִי!', tts: 'לִי!' },
      },
    },
  },
  {
    letter: 'מ',
    display: 'מ',
    syllables: {
      a: { display: 'מָ', tts: 'מָה' },
      o: { display: 'מוֹ', tts: 'מוֹ' },
      i: {
        display: 'מִ',
        tts: 'מִי',
        easterEgg: { word: 'מִי', emoji: '❓', label: 'מִי?', tts: 'מִי?' },
      },
    },
  },
  {
    letter: 'נ',
    display: 'נ',
    syllables: {
      a: { display: 'נָ', tts: 'נָה' },
      o: { display: 'נוֹ', tts: 'נוֹ' },
      i: { display: 'נִ', tts: 'נִי' },
    },
  },
  {
    letter: 'ס',
    display: 'ס',
    syllables: {
      a: { display: 'סָ', tts: 'סָה' },
      o: { display: 'סוֹ', tts: 'סוֹ' },
      i: { display: 'סִ', tts: 'סִי' },
    },
  },
  {
    letter: 'פ',
    display: 'פּ',
    syllables: {
      a: { display: 'פָּ', tts: 'פָּה' },
      o: {
        display: 'פּוֹ',
        tts: 'פֹּה',
        easterEgg: { word: 'פֹּה', emoji: '👇', label: 'פֹּה!', tts: 'פֹּה!' },
      },
      i: { display: 'פִּ', tts: 'פִּי' },
    },
  },
  {
    letter: 'ר',
    display: 'ר',
    syllables: {
      a: { display: 'רָ', tts: 'רָה' },
      o: { display: 'רוֹ', tts: 'רוֹ' },
      i: { display: 'רִ', tts: 'רִי' },
    },
  },
  {
    letter: 'ת',
    display: 'ת',
    syllables: {
      a: { display: 'תָּ', tts: 'תָּה' },
      o: { display: 'תוֹ', tts: 'תוֹ' },
      i: { display: 'תִּ', tts: 'תִּי' },
    },
  },
];

/** Display labels for closing letters (non-sofit letters; soft ב for closing words like דֹּב, לֵב, צָב) */
export const CLOSING_LETTER_DISPLAY: Record<string, { display: string; tts: string }> = {
  ג: { display: 'ג', tts: 'הצליל גְּ בסוף המילה' },
  ב: { display: 'ב', tts: 'הצליל וְ, של האות בֵּית בסוף המילה' },
  ת: { display: 'ת', tts: 'הצליל תְּ בסוף המילה' },
  ל: { display: 'ל', tts: 'הצליל לְ בסוף המילה' },
  ס: { display: 'ס', tts: 'הצליל סְ בסוף המילה' },
  ר: { display: 'ר', tts: 'הצליל רְ בסוף המילה' },
  ש: { display: 'שׁ', tts: 'הצליל שְׁ בסוף המילה' },
  ד: { display: 'ד', tts: 'הצליל דְּ בסוף המילה' },
};

export const LETTER_BY_CHAR: ReadonlyMap<string, LetterEntry> = new Map(
  WORD_BANK.map((entry) => [entry.letter, entry]),
);

export const ALL_WORDS: readonly WordItem[] = WORD_BANK.flatMap((entry) => entry.words);

export const RHYME_WORDS: readonly WordItem[] = ALL_WORDS.filter((w) => Boolean(w.rhymeGroup));

export const SYLLABLE_WORDS: readonly WordItem[] = ALL_WORDS.filter(
  (w) => typeof w.syllableCount === 'number' && Array.isArray(w.syllables),
);

export const CLOSING_SOUND_WORDS: readonly WordItem[] = ALL_WORDS.filter((w) =>
  Boolean(w.closingLetter),
);
