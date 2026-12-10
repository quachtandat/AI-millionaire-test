import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAudioPlayer } from 'expo-audio';

const SOUND_SETTING_KEY = '@ai-millionaire/sound-enabled';

export function useGameAudio() {
  const correct = useAudioPlayer(require('../../assets/audio/correct.wav'));
  const wrong = useAudioPlayer(require('../../assets/audio/wrong.wav'));
  const victory = useAudioPlayer(require('../../assets/audio/victory.wav'));
  const gameOver = useAudioPlayer(require('../../assets/audio/game-over.wav'));
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(SOUND_SETTING_KEY)
      .then((value) => { if (active && value !== null) setEnabled(value === 'true'); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const play = useCallback((kind) => {
    if (!enabled) return;
    const players = [correct, wrong, victory, gameOver];
    const player = ({ correct, wrong, victory, 'game-over': gameOver })[kind];
    if (!player) return;
    players.forEach((item) => { if (item !== player) item.pause(); });
    try {
      player.pause();
      player.seekTo(0);
      player.play();
    } catch (_) {
      // Audio is optional; a playback failure must never interrupt gameplay.
    }
  }, [enabled, correct, wrong, victory, gameOver]);

  const toggle = useCallback(async () => {
    const next = !enabled;
    setEnabled(next);
    try { await AsyncStorage.setItem(SOUND_SETTING_KEY, String(next)); } catch (_) {}
    if (!next) [correct, wrong, victory, gameOver].forEach((player) => player.pause());
  }, [enabled, correct, wrong, victory, gameOver]);

  useEffect(() => () => {
    [correct, wrong, victory, gameOver].forEach((player) => player.pause());
  }, [correct, wrong, victory, gameOver]);

  return { enabled, toggle, play };
}
