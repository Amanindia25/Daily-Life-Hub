import * as Speech from 'expo-speech';

// Text-to-speech: read a todo aloud.
export function speakText(text, { onDone, language = 'en-US' } = {}) {
  Speech.stop();
  Speech.speak(text, {
    language,
    rate: 0.95,
    onDone,
    onStopped: onDone,
    onError: onDone,
  });
}

export function stopSpeaking() {
  Speech.stop();
}
