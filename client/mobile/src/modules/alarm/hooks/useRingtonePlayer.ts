import { useCallback, useEffect, useRef, useState } from 'react';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { getRingtone } from '../services/ringtones';

export interface PlayOptions {
  loop?: boolean;
}

export interface RingtonePlayer {
  play: (key: string | undefined, options?: PlayOptions) => Promise<void>;
  stop: () => void;
  /** key of the ringtone currently playing, or null */
  playingKey: string | null;
}

/** Plays a ringtone (optionally looping) and stops it on unmount. */
export function useRingtonePlayer(): RingtonePlayer {
  const playerRef = useRef<AudioPlayer | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);

  const stop = useCallback(() => {
    if (playerRef.current) {
      playerRef.current.pause();
      playerRef.current.remove();
      playerRef.current = null;
    }
    setPlayingKey(null);
  }, []);

  const play = useCallback(
    async (key: string | undefined, { loop = false }: PlayOptions = {}) => {
      stop();
      try {
        await setAudioModeAsync({ playsInSilentMode: true });
        const player = createAudioPlayer(getRingtone(key).source);
        player.loop = loop;
        player.play();
        playerRef.current = player;
        setPlayingKey(key ?? null);
        if (!loop) {
          // Previews stop automatically after a few seconds.
          setTimeout(() => {
            if (playerRef.current === player) stop();
          }, 4000);
        }
      } catch (error) {
        console.warn('Could not play ringtone:', error);
      }
    },
    [stop]
  );

  useEffect(() => stop, [stop]);

  return { play, stop, playingKey };
}
