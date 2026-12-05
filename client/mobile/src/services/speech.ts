import * as Speech from 'expo-speech';

export interface SpeakOptions {
  /** called when speech finishes, is stopped or fails */
  onDone?: () => void;
  /** BCP-47 language tag, e.g. 'en-US' or 'hi-IN' */
  language?: string;
}

// Text-to-speech: read a todo aloud.
export function speakText(text: string, { onDone, language = 'en-US' }: SpeakOptions = {}): void {
  Speech.stop();
  Speech.speak(text, {
    language,
    rate: 0.95,
    onDone,
    onStopped: onDone,
    onError: onDone,
  });
}

export function stopSpeaking(): void {
  Speech.stop();
}
