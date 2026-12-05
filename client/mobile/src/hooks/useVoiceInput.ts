import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

type SpeechRecognitionModule = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;

// expo-speech-recognition has native code, so it only exists in a development build.
// Loading it lazily keeps the rest of the app working inside Expo Go.
let SpeechRecognition: SpeechRecognitionModule | null = null;
try {
  // Lazy require on purpose (see above); require() is untyped, so its result is typed here.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  SpeechRecognition = (require('expo-speech-recognition') as typeof import('expo-speech-recognition'))
    .ExpoSpeechRecognitionModule;
} catch {
  SpeechRecognition = null;
}

export const isVoiceAvailable = !!SpeechRecognition;

/** What useVoiceInput returns. */
export interface VoiceInput {
  listening: boolean;
  start: () => Promise<void>;
  stop: () => void;
  /** start when idle, stop while listening */
  toggle: () => void | Promise<void>;
}

/**
 * Speech-to-text hook.
 * @param onText called with the live transcript.
 * @param language BCP-47 language tag, e.g. 'en-US' or 'hi-IN'.
 */
export function useVoiceInput(onText: (text: string) => void, language = 'en-US'): VoiceInput {
  const [listening, setListening] = useState(false);
  const onTextRef = useRef(onText);
  const languageRef = useRef(language);
  // Speech events are global; only react to sessions started by this hook instance.
  const ownsSession = useRef(false);
  const usedOnDevice = useRef(false);

  useEffect(() => {
    onTextRef.current = onText;
    languageRef.current = language;
  }, [onText, language]);

  useEffect(() => {
    // Local const so the listeners below see a non-null module.
    const recognition = SpeechRecognition;
    if (!recognition) return undefined;
    const subs = [
      recognition.addListener('start', () => ownsSession.current && setListening(true)),
      recognition.addListener('end', () => {
        if (!ownsSession.current) return;
        ownsSession.current = false;
        setListening(false);
      }),
      recognition.addListener('result', (event) => {
        if (!ownsSession.current) return;
        const transcript = event.results?.[0]?.transcript;
        if (transcript) onTextRef.current(transcript);
      }),
      recognition.addListener('error', (event) => {
        if (!ownsSession.current) return;
        ownsSession.current = false;
        setListening(false);
        // On-device model missing for this language: retry once with the online recognizer.
        if (usedOnDevice.current && event.error === 'language-not-supported') {
          usedOnDevice.current = false;
          ownsSession.current = true;
          recognition.start({ lang: languageRef.current, interimResults: true, continuous: false });
          return;
        }
        if (event.error === 'network') {
          Alert.alert(
            'No internet for voice input',
            "To use the mic offline, download the selected language's offline speech pack in your device voice settings."
          );
        } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
          Alert.alert('Voice input', event.message || 'Could not recognise speech.');
        }
      }),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);

  const start = async () => {
    if (!SpeechRecognition) {
      Alert.alert(
        'Voice input unavailable',
        'Speech recognition needs a development build. Run "npx expo run:android" to enable the microphone.'
      );
      return;
    }
    const permission = await SpeechRecognition.requestPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow microphone access to add todos by voice.');
      return;
    }
    ownsSession.current = true;
    // Prefer on-device recognition so the mic works without internet.
    let onDevice = false;
    try {
      onDevice = SpeechRecognition.supportsOnDeviceRecognition();
    } catch {
      onDevice = false;
    }
    usedOnDevice.current = onDevice;
    SpeechRecognition.start({
      lang: languageRef.current,
      interimResults: true,
      continuous: false,
      requiresOnDeviceRecognition: onDevice,
    });
  };

  const stop = () => {
    if (ownsSession.current) SpeechRecognition?.stop();
  };

  const toggle = () => (listening ? stop() : start());

  return { listening, start, stop, toggle };
}
