Optional Static Local Audio Folder — Sound Garden (גן הצלילים)
=============================================================

You can optionally place local MP3/WAV/OGG/M4A files here if you prefer pre-recorded
audio files instead of (or alongside) the in-browser Parent Voice Studio:

  public/audio/letters/{letterId}.mp3
    Examples: alef.mp3, bet.mp3, gimel.mp3, dalet.mp3, mem.mp3, shin.mp3, tav.mp3

  public/audio/words/{wordId}.mp3
    Examples: arye.mp3, banana.mp3, dag.mp3, gag.mp3, balon.mp3, shablul.mp3

  public/audio/syllables/{consonant}_{vowel}.mp3
    Examples: מ_a.mp3, מ_o.mp3, מ_i.mp3, ב_a.mp3, ל_o.mp3

  public/audio/phrases/{phraseId}.mp3
    Examples: prompt_intro.mp3, correct_1.mp3, correct_2.mp3, correct_3.mp3,
              wrong_1.mp3, victory.mp3

Priority order:
  1. Custom Parent Recordings (recorded in-app via Parent Studio, stored in IndexedDB)
  2. Static local files placed in this folder
  3. Built-in Web Speech API (he-IL) + Web Audio API synthesized sound effects
