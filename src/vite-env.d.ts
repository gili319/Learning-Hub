/// <reference types="vite/client" />

declare module 'virtual:static-audio-manifest' {
  export interface StaticAudioManifest {
    letters: Record<string, string>;
    words: Record<string, string>;
    syllables: Record<string, string>;
    phrases: Record<string, string>;
  }
  const manifest: StaticAudioManifest;
  export default manifest;
}
