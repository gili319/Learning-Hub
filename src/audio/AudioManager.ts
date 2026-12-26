import staticAudioManifest from 'virtual:static-audio-manifest';
import {
  CLOSING_LETTER_DISPLAY,
  ENCOURAGEMENT_PHRASES,
  LETTER_BY_CHAR,
  ROCKET_CONSONANTS,
} from '../data/wordBank';
import type { LetterEntry, VowelId, WordItem } from '../types/game';
import {
  getRecording,
  letterAudioKey,
  phraseAudioKey,
  syllableAudioKey,
  wordAudioKey,
} from './recordingStore';
import {
  playBubbleSplash,
  playChomp,
  playCorrectChime,
  playDetectiveDing,
  playDrumBeat,
  playEasterEggSparkle,
  playFrogSplash,
  playGentleBoing,
  playPop,
  playRocketWhoosh,
  playTrainWhistle,
  playTruckHonk,
  playVictoryFanfare,
  unlockAudioContext,
} from './soundEffects';

/**
 * 3-Tier Local Audio Engine covering 4 categories:
 *   - letter:{letterId} (with fallback lookup letter:{letter})
 *   - word:{wordId}
 *   - syllable:{consonant}_{vowel}
 *   - phrase:{phraseId}
 *
 * Priority:
 *   1. Custom Parent Recordings stored in IndexedDB (preserving all existing keys!)
 *   2. Optional static local files in public/audio/{letters,words,syllables,phrases}/*.mp3
 *   3. Built-in Web Speech API (he-IL) + Web Audio API synthesized SFX
 */
class AudioManagerService {
  private currentAudio: HTMLAudioElement | null = null;
  private currentObjectUrl: string | null = null;
  private playbackToken = 0;
  private cachedHebrewVoice: SpeechSynthesisVoice | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        this.cachedHebrewVoice =
          voices.find((v) => v.lang.toLowerCase() === 'he-il') ??
          voices.find((v) => v.lang.toLowerCase().startsWith('he')) ??
          voices.find((v) => v.lang.toLowerCase().startsWith('iw')) ??
          null;
      };
      loadVoices();
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    }
  }

  public unlock(): void {
    unlockAudioContext();
  }

  public stopAllVoice(): void {
    this.playbackToken++;
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = '';
      this.currentAudio = null;
    }
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser quirks on speechSynthesis.cancel
      }
    }
  }

  private playBlob(blob: Blob, token: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (token !== this.playbackToken) {
        resolve(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      this.currentObjectUrl = url;
      const audio = new Audio(url);
      this.currentAudio = audio;

      const cleanup = (ok: boolean) => {
        if (this.currentAudio === audio) this.currentAudio = null;
        if (this.currentObjectUrl === url) {
          URL.revokeObjectURL(url);
          this.currentObjectUrl = null;
        }
        resolve(ok);
      };

      audio.onended = () => cleanup(true);
      audio.onerror = () => cleanup(false);

      audio.play().catch(() => cleanup(false));
    });
  }

  private playStaticUrl(url: string, token: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (token !== this.playbackToken) {
        resolve(false);
        return;
      }
      const audio = new Audio(url);
      this.currentAudio = audio;

      const cleanup = (ok: boolean) => {
        if (this.currentAudio === audio) this.currentAudio = null;
        resolve(ok);
      };

      audio.onended = () => cleanup(true);
      audio.onerror = () => cleanup(false);

      audio.play().catch(() => cleanup(false));
    });
  }

  private speakHebrewTts(text: string, token: number): Promise<void> {
    return new Promise((resolve) => {
      if (
        token !== this.playbackToken ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        resolve();
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'he-IL';
        utterance.rate = 0.88;
        utterance.pitch = 1.06;
        if (this.cachedHebrewVoice) {
          utterance.voice = this.cachedHebrewVoice;
        }
        utterance.onend = () => resolve();
        utterance.onerror = () => resolve();
        window.speechSynthesis.speak(utterance);
      } catch {
        resolve();
      }
    });
  }

  public async speakText(text: string): Promise<void> {
    this.stopAllVoice();
    const token = this.playbackToken;
    await this.speakHebrewTts(text, token);
  }

  private getStaticFileUrl(
    category: 'letters' | 'words' | 'syllables' | 'phrases',
    id: string,
    alternateId?: string,
  ): string | null {
    const map = staticAudioManifest[category];
    if (!map) return null;
    if (map[id]) return map[id];
    if (alternateId && map[alternateId]) return map[alternateId];
    return null;
  }

  private async playRecordedOrStatic(
    dbKey: string,
    category: 'letters' | 'words' | 'syllables' | 'phrases',
    staticId: string,
    token: number,
    alternateStaticId?: string,
    alternateDbKey?: string,
  ): Promise<boolean> {
    let blob = await getRecording(dbKey);
    if (!blob && alternateDbKey) {
      blob = await getRecording(alternateDbKey);
    }
    if (token !== this.playbackToken) return true;
    if (blob) {
      const ok = await this.playBlob(blob, token);
      if (ok) return true;
    }

    const staticUrl = this.getStaticFileUrl(category, staticId, alternateStaticId);
    if (staticUrl) {
      const ok = await this.playStaticUrl(staticUrl, token);
      if (ok) return true;
    }

    return false;
  }

  /** Plays the Sound Monster round prompt for the target letter */
  public async playRoundPrompt(letter: LetterEntry): Promise<void> {
    this.stopAllVoice();
    const token = this.playbackToken;

    const hasParentLetter =
      Boolean(await getRecording(letterAudioKey(letter.letterId))) ||
      Boolean(await getRecording(letterAudioKey(letter.letter)));
    const hasStaticLetter = Boolean(
      this.getStaticFileUrl('letters', letter.letterId, letter.letter),
    );

    if (token !== this.playbackToken) return;

    if (hasParentLetter || hasStaticLetter) {
      const hasIntro =
        Boolean(await getRecording(phraseAudioKey('prompt_intro'))) ||
        Boolean(this.getStaticFileUrl('phrases', 'prompt_intro'));

      if (token !== this.playbackToken) return;

      if (hasIntro) {
        await this.playRecordedOrStatic(
          phraseAudioKey('prompt_intro'),
          'phrases',
          'prompt_intro',
          token,
        );
      }

      if (token !== this.playbackToken) return;

      await this.playRecordedOrStatic(
        letterAudioKey(letter.letterId),
        'letters',
        letter.letterId,
        token,
        letter.letter,
        letterAudioKey(letter.letter),
      );
      return;
    }

    await this.speakHebrewTts(`תביאו לי משהו שמתחיל ב${letter.ttsFallback}`, token);
  }

  /** Plays a single letter sound (by LetterEntry) */
  public async playLetterPreview(letter: LetterEntry): Promise<void> {
    this.stopAllVoice();
    const token = this.playbackToken;

    const handled = await this.playRecordedOrStatic(
      letterAudioKey(letter.letterId),
      'letters',
      letter.letterId,
      token,
      letter.letter,
      letterAudioKey(letter.letter),
    );

    if (!handled && token === this.playbackToken) {
      await this.speakHebrewTts(letter.ttsFallback, token);
    }
  }

  /** Plays a letter sound by raw Hebrew character (for Detective, Train, Trucks, etc.) */
  public async playLetterByChar(char: string, isClosing = false): Promise<void> {
    const entry = LETTER_BY_CHAR.get(char);
    if (entry && !isClosing) {
      await this.playLetterPreview(entry);
      return;
    }

    this.stopAllVoice();
    const token = this.playbackToken;

    if (entry) {
      const handled = await this.playRecordedOrStatic(
        letterAudioKey(entry.letterId),
        'letters',
        entry.letterId,
        token,
        entry.letter,
        letterAudioKey(entry.letter),
      );
      if (handled) return;
    }

    const closingHint = isClosing ? CLOSING_LETTER_DISPLAY[char]?.tts : undefined;
    const fallback = closingHint ?? entry?.ttsFallback ?? `האות ${char}`;
    if (token === this.playbackToken) {
      await this.speakHebrewTts(fallback, token);
    }
  }

  /** Plays the spoken Hebrew word for a choice card */
  public async playWord(word: WordItem): Promise<void> {
    this.stopAllVoice();
    const token = this.playbackToken;

    const handled = await this.playRecordedOrStatic(
      wordAudioKey(word.id),
      'words',
      word.id,
      token,
      word.plainWord,
    );

    if (!handled && token === this.playbackToken) {
      await this.speakHebrewTts(word.plainWord, token);
    }
  }

  /** Plays a consonant + vowel syllable for Syllable Rocket */
  public async playSyllable(consonant: string, vowel: VowelId): Promise<void> {
    this.stopAllVoice();
    const token = this.playbackToken;
    const key = syllableAudioKey(consonant, vowel);
    const staticId = `${consonant}_${vowel}`;

    const handled = await this.playRecordedOrStatic(key, 'syllables', staticId, token);
    if (!handled && token === this.playbackToken) {
      const entry = ROCKET_CONSONANTS.find((c) => c.letter === consonant);
      const tts = entry?.syllables[vowel]?.tts ?? consonant;
      await this.speakHebrewTts(tts, token);
    }
  }

  /** Plays a specific encouragement phrase by id */
  public async playPhrase(phraseId: string): Promise<void> {
    this.stopAllVoice();
    const token = this.playbackToken;

    const handled = await this.playRecordedOrStatic(
      phraseAudioKey(phraseId),
      'phrases',
      phraseId,
      token,
    );

    if (!handled && token === this.playbackToken) {
      const entry = ENCOURAGEMENT_PHRASES.find((p) => p.id === phraseId);
      if (entry) {
        await this.speakHebrewTts(entry.defaultTts, token);
      }
    }
  }

  /** Plays encouragement phrase with optional custom SFX */
  public async playCorrectFeedback(
    sfxEnabled: boolean,
    mode: 'monster' | 'bubble' | 'chime' | 'train' | 'truck' = 'monster',
  ): Promise<void> {
    this.stopAllVoice();
    const token = this.playbackToken;

    if (sfxEnabled) {
      if (mode === 'monster') {
        playChomp();
        playCorrectChime();
      } else if (mode === 'bubble') {
        playBubbleSplash();
        playCorrectChime();
      } else if (mode === 'train') {
        playTrainWhistle();
      } else if (mode === 'truck') {
        playCorrectChime();
      } else {
        playCorrectChime();
      }
    }

    const correctPhraseIds = ['correct_1', 'correct_2', 'correct_3'];
    const recordedCorrectIds: string[] = [];
    for (const id of correctPhraseIds) {
      if (await getRecording(phraseAudioKey(id))) {
        recordedCorrectIds.push(id);
      }
    }
    const pool = recordedCorrectIds.length > 0 ? recordedCorrectIds : correctPhraseIds;
    const chosenId = pool[Math.floor(Math.random() * pool.length)];

    await new Promise((r) => setTimeout(r, 340));
    if (token !== this.playbackToken) return;

    const handled = await this.playRecordedOrStatic(
      phraseAudioKey(chosenId),
      'phrases',
      chosenId,
      token,
    );
    if (!handled && token === this.playbackToken) {
      const entry = ENCOURAGEMENT_PHRASES.find((p) => p.id === chosenId);
      if (entry) {
        await this.speakHebrewTts(entry.defaultTts, token);
      }
    }
  }

  /** Plays soft playful boing + gentle encouraging phrase on wrong match */
  public async playWrongFeedback(sfxEnabled: boolean, customTts?: string): Promise<void> {
    this.stopAllVoice();
    const token = this.playbackToken;

    if (sfxEnabled) {
      playGentleBoing();
    }

    await new Promise((r) => setTimeout(r, 220));
    if (token !== this.playbackToken) return;

    if (!customTts) {
      const handled = await this.playRecordedOrStatic(
        phraseAudioKey('wrong_1'),
        'phrases',
        'wrong_1',
        token,
      );
      if (handled) return;
    }

    if (token === this.playbackToken) {
      const entry = ENCOURAGEMENT_PHRASES.find((p) => p.id === 'wrong_1');
      await this.speakHebrewTts(customTts ?? entry?.defaultTts ?? 'בואו ננסה שוב!', token);
    }
  }

  /** Plays victory fanfare + cheering phrase */
  public async playVictory(sfxEnabled: boolean, customTts?: string): Promise<void> {
    this.stopAllVoice();
    const token = this.playbackToken;

    if (sfxEnabled) {
      playVictoryFanfare();
    }

    await new Promise((r) => setTimeout(r, 650));
    if (token !== this.playbackToken) return;

    if (!customTts) {
      const handled = await this.playRecordedOrStatic(
        phraseAudioKey('victory'),
        'phrases',
        'victory',
        token,
      );
      if (handled) return;
    }

    if (token === this.playbackToken) {
      const entry = ENCOURAGEMENT_PHRASES.find((p) => p.id === 'victory');
      await this.speakHebrewTts(customTts ?? entry?.defaultTts ?? 'כל הכבוד!', token);
    }
  }

  public playUiPop(sfxEnabled: boolean): void {
    if (sfxEnabled) playPop();
  }

  public playDrum(sfxEnabled: boolean, stepIndex = 0): void {
    if (sfxEnabled) playDrumBeat(stepIndex);
  }

  public playSplash(sfxEnabled: boolean): void {
    if (sfxEnabled) playFrogSplash();
  }

  public playHonk(sfxEnabled: boolean): void {
    if (sfxEnabled) playTruckHonk();
  }

  public playRocket(sfxEnabled: boolean): void {
    if (sfxEnabled) playRocketWhoosh();
  }

  public playSparkle(sfxEnabled: boolean): void {
    if (sfxEnabled) playEasterEggSparkle();
  }

  public playWhistle(sfxEnabled: boolean): void {
    if (sfxEnabled) playTrainWhistle();
  }

  public playDing(sfxEnabled: boolean): void {
    if (sfxEnabled) playDetectiveDing();
  }

  public playBoing(sfxEnabled: boolean): void {
    if (sfxEnabled) playGentleBoing();
  }

  public getStaticAudioCounts(): {
    letters: number;
    words: number;
    syllables: number;
    phrases: number;
  } {
    return {
      letters: Object.keys(staticAudioManifest.letters ?? {}).length,
      words: Object.keys(staticAudioManifest.words ?? {}).length,
      syllables: Object.keys(staticAudioManifest.syllables ?? {}).length,
      phrases: Object.keys(staticAudioManifest.phrases ?? {}).length,
    };
  }
}

export const AudioManager = new AudioManagerService();
