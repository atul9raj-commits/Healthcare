import React, { useState, useRef, useEffect } from 'react';

interface VoiceSearchButtonProps {
  onTranscript: (text: string) => void;
  compact?: boolean;
  label?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const VoiceSearchButton: React.FC<VoiceSearchButtonProps> = ({
  onTranscript,
  compact = false,
  label = 'Voice Search',
}) => {
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  const toggleListening = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceError('Voice recognition is not supported in this browser. Try typing or use Chrome/Edge.');
      setTimeout(() => setVoiceError(null), 4000);
      return;
    }

    setVoiceError(null);
    setInterimText('');

    const recognition: SpeechRecognitionInstance = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onresult = (event: any) => {
      let interim = '';
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interim += transcript;
        }
      }
      if (interim) setInterimText(interim);
      if (finalTranscript.trim()) {
        setInterimText(finalTranscript.trim());
        setListening(false);
        onTranscript(finalTranscript.trim());
      }
    };

    recognition.onerror = (event: any) => {
      setListening(false);
      if (event.error === 'not-allowed') {
        setVoiceError('Microphone access was blocked. Allow microphone permission to use Voice Search.');
      } else if (event.error !== 'aborted') {
        setVoiceError('Could not hear clearly. Please tap the mic and try again.');
      }
      setTimeout(() => setVoiceError(null), 3500);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setVoiceError('Unable to start microphone.');
    }
  };

  return (
    <div className="relative inline-flex flex-col">
      <button
        type="button"
        onClick={toggleListening}
        aria-label={listening ? 'Stop voice search' : label}
        title={label}
        className={`flex h-11 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8bd1e8] ${
          listening
            ? 'bg-[#93000a] text-[#ffdad6]'
            : 'bg-[#1b2022] text-[#6bd7da] hover:bg-[#262b2d]'
        }`}
      >
        <span
          className="material-symbols-outlined text-[19px]"
          style={listening ? { fontVariationSettings: "'FILL' 1" } : undefined}
        >
          {listening ? 'graphic_eq' : 'mic'}
        </span>
        {!compact && <span>{listening ? 'Listening...' : label}</span>}
      </button>

      {listening && (
        <div className="fixed inset-x-4 bottom-20 z-50 mx-auto max-w-md rounded-xl bg-[#0a0f11] p-4 shadow-2xl border border-[#6bd7da]/50">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-[#ffb4ab]">
                mic
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-[#6bd7da]">
                Listening (en-IN)
              </span>
            </div>
            <button
              type="button"
              onClick={toggleListening}
              className="rounded bg-[#262b2d] px-2.5 py-1 text-xs font-semibold text-[#dfe3e6]"
            >
              Stop
            </button>
          </div>
          <p className="mt-2 text-sm text-[#dfe3e6]">
            {interimText || 'Say "Find the best cardiologist near me" or "24/7 pharmacy open now"'}
          </p>
        </div>
      )}

      {voiceError && (
        <div className="fixed inset-x-4 bottom-20 z-50 mx-auto max-w-md rounded-xl bg-[#93000a] p-3 text-xs font-semibold text-[#ffdad6] shadow-xl">
          {voiceError}
        </div>
      )}
    </div>
  );
};
