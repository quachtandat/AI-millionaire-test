import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

const SOUND_SETTING_KEY = '@ai-millionaire/sound-enabled';

// Shared across screens so the game and result screen always respect one mute state.
let soundEnabledCache = true;
let soundPreferencePromise;

function loadSoundPreference() {
  if (!soundPreferencePromise) {
    soundPreferencePromise = AsyncStorage.getItem(SOUND_SETTING_KEY)
      .then((value) => {
        soundEnabledCache = value === null ? true : value === 'true';
        return soundEnabledCache;
      })
      .catch(() => soundEnabledCache);
  }
  return soundPreferencePromise;
}

export function useGameAudio() {
  const correct = useAudioPlayer(require('../../assets/audio/correct.wav'));
  const wrong = useAudioPlayer(require('../../assets/audio/wrong.wav'));
  const victory = useAudioPlayer(require('../../assets/audio/victory.wav'));
  const gameOver = useAudioPlayer(require('../../assets/audio/game-over.wav'));
  const correctStatus = useAudioPlayerStatus(correct);
  const wrongStatus = useAudioPlayerStatus(wrong);
  const victoryStatus = useAudioPlayerStatus(victory);
  const gameOverStatus = useAudioPlayerStatus(gameOver);
  const pendingKind = useRef(null);
  const [enabled, setEnabled] = useState(true);
  const [ready, setReady] = useState(false);
  const playbackGeneration = useRef(0);

  useEffect(() => {
    let active = true;
    loadSoundPreference().then((value) => {
      if (!active) return;
      setEnabled(value);
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  const play = useCallback(async (kind) => {
    await loadSoundPreference();
    // Read the shared preference at the moment of playback. Both game and result
    // screens use this same value, so a mute action takes effect immediately.
    if (!soundEnabledCache) return;

    const players = [correct, wrong, victory, gameOver];
    const player = ({ correct, wrong, victory, 'game-over': gameOver })[kind];
    const status = ({ correct: correctStatus, wrong: wrongStatus, victory: victoryStatus, 'game-over': gameOverStatus })[kind];
    if (!player || !status) return;

    if (!status.isLoaded) {
      pendingKind.current = kind;
      return;
    }

    const generation = ++playbackGeneration.current;
    players.forEach((item) => item.pause());
    try {
      await player.seekTo(0);
      if (generation !== playbackGeneration.current || !soundEnabledCache) return;
      player.play();
    } catch (_) {
      // Sound effects must never interrupt gameplay.
    }
  }, [correct, wrong, victory, gameOver, correctStatus, wrongStatus, victoryStatus, gameOverStatus]);

  // Retry as soon as the requested WAV is ready; do not wait for unrelated files.
  const pendingStatus = pendingKind.current === 'correct' ? correctStatus
    : pendingKind.current === 'wrong' ? wrongStatus
      : pendingKind.current === 'victory' ? victoryStatus
        : pendingKind.current === 'game-over' ? gameOverStatus : null;
  useEffect(() => {
    if (!pendingStatus?.isLoaded || !pendingKind.current || !soundEnabledCache) return;
    const kind = pendingKind.current;
    pendingKind.current = null;
    play(kind);
  }, [pendingStatus?.isLoaded, play]);

  const toggle = useCallback(async () => {
    if (!ready) return;
    const next = !enabled;
    soundEnabledCache = next;
    setEnabled(next);
    try { await AsyncStorage.setItem(SOUND_SETTING_KEY, String(next)); } catch (_) {}
    if (!next) {
      pendingKind.current = null;
      playbackGeneration.current += 1;
      [correct, wrong, victory, gameOver].forEach((player) => player.pause());
    }
  }, [ready, enabled, correct, wrong, victory, gameOver]);

  useEffect(() => () => {
    playbackGeneration.current += 1;
    [correct, wrong, victory, gameOver].forEach((player) => player.pause());
  }, [correct, wrong, victory, gameOver]);

  return { enabled, ready, toggle, play };
}
