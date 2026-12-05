import { useCallback, useEffect, useRef, useState } from 'react';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { getRingtone } from '../services/ringtones';

/** Plays a ringtone (optionally looping) and stops it on unmount. */
export function useRingtonePlayer() {
  const playerRef = useRef(null);
  const [playingKey, setPlayingKey] = useState(null);

  const stop = useCallback(() => {
    if (playerRef.current) {
      playerRef.current.pause();
      playerRef.current.remove();
      playerRef.current = null;
    }
    setPlayingKey(null);
  }, []);

  const play = useCallback(
    async (key, { loop = false } = {}) => {
      stop();
      try {
        await setAudioModeAsync({ playsInSilentMode: true });
        const player = createAudioPlayer(getRingtone(key).source);
        player.loop = loop;
        player.play();
        playerRef.current = player;
        setPlayingKey(key);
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
