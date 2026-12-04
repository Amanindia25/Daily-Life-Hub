import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

// expo-speech-recognition has native code, so it only exists in a development build.
// Loading it lazily keeps the rest of the app working inside Expo Go.
let SpeechRecognition = null;
try {
  SpeechRecognition = require('expo-speech-recognition').ExpoSpeechRecognitionModule;
} catch {
  SpeechRecognition = null;
}

export const isVoiceAvailable = !!SpeechRecognition;

/**
 * Speech-to-text hook.
 * @param {(text: string) => void} onText called with the live transcript.
 */
export function useVoiceInput(onText, language = 'en-US') {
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
    if (!SpeechRecognition) return undefined;
    const subs = [
      SpeechRecognition.addListener('start', () => ownsSession.current && setListening(true)),
      SpeechRecognition.addListener('end', () => {
        if (!ownsSession.current) return;
        ownsSession.current = false;
        setListening(false);
      }),
      SpeechRecognition.addListener('result', (event) => {
        if (!ownsSession.current) return;
        const transcript = event.results?.[0]?.transcript;
        if (transcript) onTextRef.current(transcript);
      }),
      SpeechRecognition.addListener('error', (event) => {
        if (!ownsSession.current) return;
        ownsSession.current = false;
        setListening(false);
        // On-device model missing for this language: retry once with the online recognizer.
        if (usedOnDevice.current && event.error === 'language-not-supported') {
          usedOnDevice.current = false;
          ownsSession.current = true;
          SpeechRecognition.start({ lang: languageRef.current, interimResults: true, continuous: false });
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
