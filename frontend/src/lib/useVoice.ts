import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/⚠️/g, 'Warning: ')
    .replace(/^\s*-\s+/gm, '')
    .replace(/\n+/g, '. ')
    .trim();
}

export function useVoice(speechLocale: string) {
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const sttSupported = Boolean(getRecognitionCtor());
  const ttsSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, [ttsSupported]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [ttsSupported]);

  const startListening = useCallback(
    (onTranscript: (text: string) => void) => {
      setVoiceError('');
      const Ctor = getRecognitionCtor();
      if (!Ctor) {
        setVoiceError(
          'Voice input is not supported in this browser. Try Chrome or Edge.'
        );
        return;
      }

      stopSpeaking();
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }

      const rec = new Ctor();
      rec.lang = speechLocale;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.continuous = false;

      rec.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          parts.push(event.results[i][0].transcript);
        }
        const transcript = parts.join(' ').trim();
        if (transcript) {
          onTranscript(transcript);
        }
      };

      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError('Microphone permission denied. Please allow mic access in your browser.');
        } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
          setVoiceError(`Voice error: ${event.error}`);
        }
        setListening(false);
      };

      rec.onend = () => {
        setListening(false);
      };

      recognitionRef.current = rec;
      setListening(true);
      try {
        rec.start();
      } catch {
        setListening(false);
        setVoiceError('Could not start voice recognition.');
      }
    },
    [speechLocale, stopSpeaking]
  );

  const speak = useCallback(
    (id: string, text: string) => {
      setVoiceError('');
      if (!ttsSupported) {
        setVoiceError('Read-aloud speech is not supported in this browser.');
        return;
      }
      if (speakingId === id) {
        stopSpeaking();
        return;
      }
      window.speechSynthesis.cancel();
      const cleaned = stripMarkdownForSpeech(text);
      if (!cleaned) return;

      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = speechLocale;
      utterance.rate = 0.98;

      const voices = window.speechSynthesis.getVoices();
      const langPrefix = speechLocale.split('-')[0].toLowerCase();
      const exactMatch = voices.find(
        (v) => v.lang.toLowerCase() === speechLocale.toLowerCase()
      );
      const prefixMatch = voices.find((v) =>
        v.lang.toLowerCase().startsWith(langPrefix)
      );
      if (exactMatch || prefixMatch) {
        utterance.voice = exactMatch ?? prefixMatch ?? null;
      }

      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);

      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [speechLocale, speakingId, stopSpeaking, ttsSupported]
  );

  return {
    sttSupported,
    ttsSupported,
    listening,
    speakingId,
    voiceError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
