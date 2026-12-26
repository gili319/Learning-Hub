import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Scans `public/audio/{letters,words,phrases}` for optional local static audio files
 * and exposes them via `virtual:static-audio-manifest`.
 * This lets Tier-2 static local audio work seamlessly when parents drop `.mp3`/`.wav`/`.ogg`/`.m4a`
 * files into `public/audio/...` while guaranteeing ZERO 404 console errors when none exist.
 */
function staticAudioManifestPlugin(): Plugin {
  const virtualId = 'virtual:static-audio-manifest';
  const resolvedVirtualId = '\0' + virtualId;
  const audioExtensions = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.webm']);

  function scanDir(rootDir: string, category: string): Record<string, string> {
    const dirPath = path.join(rootDir, 'public', 'audio', category);
    const result: Record<string, string> = {};
    if (!fs.existsSync(dirPath)) return result;

    try {
      const files = fs.readdirSync(dirPath);
      for (const file of files) {
        const ext = path.extname(file).toLowerCase();
        if (!audioExtensions.has(ext)) continue;
        const baseName = path.basename(file, ext);
        if (!result[baseName]) {
          result[baseName] = `/audio/${category}/${encodeURIComponent(file)}`;
        }
      }
    } catch {
      // Directory unreadable; safely return empty map
    }
    return result;
  }

  let rootDir = process.cwd();

  return {
    name: 'static-audio-manifest',
    configResolved(config) {
      rootDir = config.root;
    },
    resolveId(id) {
      if (id === virtualId) return resolvedVirtualId;
    },
    load(id) {
      if (id === resolvedVirtualId) {
        const manifest = {
          letters: scanDir(rootDir, 'letters'),
          words: scanDir(rootDir, 'words'),
          syllables: scanDir(rootDir, 'syllables'),
          phrases: scanDir(rootDir, 'phrases'),
        };
        return `export default ${JSON.stringify(manifest)};`;
      }
    },
    configureServer(server) {
      const audioDir = path.join(rootDir, 'public', 'audio');
      server.watcher.add(audioDir);
      const reloadManifest = (filePath: string) => {
        if (filePath.startsWith(audioDir)) {
          const mod = server.moduleGraph.getModuleById(resolvedVirtualId);
          if (mod) {
            server.moduleGraph.invalidateModule(mod);
          }
        }
      };
      server.watcher.on('add', reloadManifest);
      server.watcher.on('unlink', reloadManifest);
    },
  };
}

export default defineConfig({
  plugins: [react(), staticAudioManifestPlugin()],
  server: {
    port: 5173,
    open: false,
  },
});
