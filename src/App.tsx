import { useCallback, useState } from 'react';
import { AudioManager } from './audio/AudioManager';
import { Hub } from './components/Hub';
import { ParentGateModal } from './components/ParentGateModal';
import { ParentStudio } from './components/ParentStudio';
import { FrogBridgeGame } from './games/FrogBridge';
import { LastTrainCarGame } from './games/LastTrainCar';
import { LetterDetectiveGame } from './games/LetterDetective';
import { RhymeCauldronGame } from './games/RhymeCauldron';
import { SortingTrucksGame } from './games/SortingTrucks';
import { SoundMonsterGame } from './games/SoundMonster';
import { SyllableRocketGame } from './games/SyllableRocket';
import type { GameId, MonsterSkin, ParentSettings, ProgressStats } from './types/game';
import {
  DEFAULT_PROGRESS,
  loadProgress,
  loadSettings,
  saveProgress,
  saveSettings,
} from './utils/settingsStore';

export function App() {
  const [settings, setSettings] = useState<ParentSettings>(() => loadSettings());
  const [progress, setProgress] = useState<ProgressStats>(() => loadProgress());
  const [activeGame, setActiveGame] = useState<GameId | null>(null);

  const [showParentGate, setShowParentGate] = useState(false);
  const [showParentStudio, setShowParentStudio] = useState(false);

  const handleUpdateSettings = useCallback((next: ParentSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const handleUpdateMonsterSkin = useCallback((skin: MonsterSkin) => {
    setSettings((prev) => {
      const next = { ...prev, monsterSkin: skin };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleRecordCorrect = useCallback((sessionFinished: boolean) => {
    setProgress((prev) => {
      const next: ProgressStats = {
        sessionsCompleted: sessionFinished ? prev.sessionsCompleted + 1 : prev.sessionsCompleted,
        totalCorrectMatches: prev.totalCorrectMatches + 1,
        lastPlayedIso: new Date().toISOString(),
      };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleGoHome = useCallback(() => {
    AudioManager.stopAllVoice();
    setActiveGame(null);
  }, []);

  return (
    <>
      {activeGame === null && (
        <Hub
          settings={settings}
          onSelectGame={(id) => setActiveGame(id)}
          onRequestParentGate={() => setShowParentGate(true)}
          onDirectOpenParentStudio={() => setShowParentStudio(true)}
        />
      )}

      {activeGame === 'sound-monster' && (
        <SoundMonsterGame
          settings={settings}
          onUpdateSkin={handleUpdateMonsterSkin}
          onRecordCorrect={handleRecordCorrect}
          onHome={handleGoHome}
        />
      )}

      {activeGame === 'rhyme-cauldron' && (
        <RhymeCauldronGame
          settings={settings}
          onRecordCorrect={handleRecordCorrect}
          onHome={handleGoHome}
        />
      )}

      {activeGame === 'frog-bridge' && (
        <FrogBridgeGame
          settings={settings}
          onRecordCorrect={handleRecordCorrect}
          onHome={handleGoHome}
        />
      )}

      {activeGame === 'sorting-trucks' && (
        <SortingTrucksGame
          settings={settings}
          onRecordCorrect={handleRecordCorrect}
          onHome={handleGoHome}
        />
      )}

      {activeGame === 'syllable-rocket' && (
        <SyllableRocketGame settings={settings} onHome={handleGoHome} />
      )}

      {activeGame === 'last-train-car' && (
        <LastTrainCarGame
          settings={settings}
          onRecordCorrect={handleRecordCorrect}
          onHome={handleGoHome}
        />
      )}

      {activeGame === 'letter-detective' && (
        <LetterDetectiveGame
          settings={settings}
          onRecordCorrect={handleRecordCorrect}
          onHome={handleGoHome}
        />
      )}

      {showParentGate && (
        <ParentGateModal
          onClose={() => setShowParentGate(false)}
          onSuccess={() => {
            setShowParentGate(false);
            setShowParentStudio(true);
          }}
        />
      )}

      {showParentStudio && (
        <ParentStudio
          settings={settings}
          progress={progress}
          onUpdateSettings={handleUpdateSettings}
          onResetProgress={() => {
            setProgress(DEFAULT_PROGRESS);
            saveProgress(DEFAULT_PROGRESS);
          }}
          onClose={() => setShowParentStudio(false)}
        />
      )}
    </>
  );
}

export default App;
