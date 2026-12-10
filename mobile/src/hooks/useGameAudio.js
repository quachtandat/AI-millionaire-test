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
    const preference = await loadSoundPreference();
    if (!preference || !soundEnabledCache) return;
    const players = [correct, wrong, victory, gameOver];
    const player = ({ correct, wrong, victory, 'game-over': gameOver })[kind];
    const status = ({ correct: correctStatus, wrong: wrongStatus, victory: victoryStatus, 'game-over': gameOverStatus })[kind];
    if (!player || !status) return;
    if (!status.isLoaded) {
      // Keep the first feedback event until the bundled WAV has finished loading.
      pendingKind.current = kind;
      return;
    }
    const generation = ++playbackGeneration.current;
    players.forEach((item) => item.pause());
    try {
      await player.seekTo(0);
      // Re-check the shared mute flag after the async seek to prevent stale audio
      // from starting after the player has muted or left the game screen.
      if (generation === playbackGeneration.current && soundEnabledCache) player.play();
    } catch (_) {
      // Audio playback is optional and must never interrupt gameplay.
    }
  }, [correct, wrong, victory, gameOver, correctStatus, wrongStatus, victoryStatus, gameOverStatus]);

  const playersLoaded = correctStatus.isLoaded && wrongStatus.isLoaded && victoryStatus.isLoaded && gameOverStatus.isLoaded;
  useEffect(() => {
    if (!playersLoaded || !pendingKind.current) return;
    const kind = pendingKind.current;
    pendingKind.current = null;
    play(kind);
  }, [playersLoaded, play]);

  const toggle = useCallback(async () => {
    if (!ready) return;
    const next = !soundEnabledCache;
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
