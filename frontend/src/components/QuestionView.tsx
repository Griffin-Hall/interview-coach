import { useCallback, useEffect, useRef, useState } from 'react';
import type { InterviewType, Question, SpeechVoice } from '../types';
import { useSpeechToText } from '../hooks/useSpeechToText';
import { useRecordedTranscription } from '../hooks/useRecordedTranscription';
import { ANSWER_TARGET_SECONDS, formatClock } from '../utils/delivery';

/** Matches the server's limit (about 3-4 minutes of speaking). */
const MAX_ANSWER_CHARS = 4000;

export interface AnswerTiming {
  /** Seconds from first input to submit. */
  seconds: number;
  /** Seconds spent speaking with voice input. */
  spokenSeconds: number;
}

interface QuestionViewProps {
  question: Question;
  interviewType: InterviewType;
  currentIndex: number;
  total: number;
  onSubmit: (answer: string, timing: AnswerTiming) => void;
  onSkip: () => void;
  onReadAloud: () => void;
  readAloudVoice: SpeechVoice;
  availableVoices: SpeechVoice[];
  onReadAloudVoiceChange: (voice: SpeechVoice) => void;
  isReadingAloud: boolean;
  isGeneratingAudio: boolean;
  readAloudError: string | null;
  isLoading: boolean;
  isFollowUp?: boolean;
  /** Increment to open the microphone (hands-free mode, after the question is read). */
  autoListenToken?: number;
  /** Shown when this is a retry, e.g. "Attempt 2 · last score 55/100". */
  attemptNote?: string;
}

const MIN_ANSWER_LENGTH = 20;

const typeLabels: Record<InterviewType, string> = {
  cs_ops: 'Customer Support',
  tech_support: 'Technical Support',
  behavioral: 'Behavioral',
  custom: 'Custom Role'
};

const joinText = (base: string, addition: string) =>
  !addition.trim() ? base : !base.trim() ? addition.trim() : `${base.trimEnd()} ${addition.trim()}`;

export default function QuestionView({
  question,
  interviewType,
  currentIndex,
  total,
  onSubmit,
  onSkip,
  onReadAloud,
  readAloudVoice,
  availableVoices,
  onReadAloudVoiceChange,
  isReadingAloud,
  isGeneratingAudio,
  readAloudError,
  isLoading,
  isFollowUp = false,
  autoListenToken = 0,
  attemptNote
}: QuestionViewProps) {
  const [answer, setAnswer] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const spokenSoFarRef = useRef('');
  const spokenMsRef = useRef(0);
  const voiceStartedAtRef = useRef<number | null>(null);
  const handledListenTokenRef = useRef(autoListenToken);

  const live = useSpeechToText();
  const recorded = useRecordedTranscription();

  // Built-in speech recognition gives live text (Chrome, Edge, Safari); otherwise record and transcribe on the server.
  const voiceMode: 'live' | 'recorded' | 'none' = live.isSupported
    ? 'live'
    : recorded.isSupported
      ? 'recorded'
      : 'none';
  const isVoiceActive = voiceMode === 'live' ? live.isListening : recorded.isRecording;
  const voiceError = voiceMode === 'live' ? live.error : voiceMode === 'recorded' ? recorded.error : null;
  const audioLevel = voiceMode === 'live' ? live.audioLevel : recorded.audioLevel;
  const { transcript, interimTranscript, resetTranscript } = live;

  // Live mode: stream recognised words into the answer box.
  useEffect(() => {
    const combined = `${transcript}${interimTranscript}`.trim();

    if (!combined || combined === spokenSoFarRef.current) {
      return;
    }

    const addition = combined.startsWith(spokenSoFarRef.current)
      ? combined.slice(spokenSoFarRef.current.length).trim()
      : combined;

    if (addition) {
      setAnswer((previous) => joinText(previous, addition));
    }

    spokenSoFarRef.current = combined;
  }, [interimTranscript, transcript]);

  useEffect(() => {
    setAnswer('');
    setValidationError(null);
    setStartedAt(null);
    resetTranscript();
    spokenSoFarRef.current = '';
    spokenMsRef.current = 0;
    voiceStartedAtRef.current = null;

    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [question.id, question.text, resetTranscript]);

  // Track speaking time for words-per-minute.
  useEffect(() => {
    if (isVoiceActive) {
      voiceStartedAtRef.current = Date.now();
      setStartedAt((previous) => previous ?? Date.now());
    } else if (voiceStartedAtRef.current !== null) {
      spokenMsRef.current += Date.now() - voiceStartedAtRef.current;
      voiceStartedAtRef.current = null;
    }
  }, [isVoiceActive]);

  // Answer timer ticks once a second after the first word.
  useEffect(() => {
    if (startedAt === null) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [startedAt]);

  const startVoice = useCallback(async () => {
    if (voiceMode === 'recorded') {
      await recorded.start();
      return;
    }
    if (voiceMode !== 'live') {
      return;
    }
    if (live.permissionState !== 'granted') {
      const granted = await live.enableVoiceInput();
      if (!granted) {
        return;
      }
    }
    resetTranscript();
    spokenSoFarRef.current = '';
    live.startListening();
  }, [live, recorded, resetTranscript, voiceMode]);

  /** Stops voice input; in recorded mode, resolves with the answer including the transcription. */
  const stopVoice = useCallback(async (): Promise<string> => {
    if (voiceMode === 'recorded' && recorded.isRecording) {
      const text = await recorded.stop();
      if (!text.trim()) {
        setValidationError('No speech was heard in that recording. Try again, or type your answer.');
      }
      const combined = joinText(answer, text);
      setAnswer(combined);
      return combined;
    }
    if (voiceMode === 'live' && live.isListening) {
      live.stopListening();
    }
    return answer;
  }, [answer, live, recorded, voiceMode]);

  // Hands-free: open the mic when asked to.
  useEffect(() => {
    if (autoListenToken === handledListenTokenRef.current) return;
    handledListenTokenRef.current = autoListenToken;
    if (!isVoiceActive && !isLoading) {
      void startVoice();
    }
  }, [autoListenToken, isLoading, isVoiceActive, startVoice]);

  const elapsedSeconds = startedAt === null ? 0 : Math.max(0, Math.round((now - startedAt) / 1000));

  const submitCurrentAnswer = async () => {
    const finalAnswer = (await stopVoice()).trim();

    if (finalAnswer.length < MIN_ANSWER_LENGTH) {
      setValidationError(`Please provide at least ${MIN_ANSWER_LENGTH} characters before submitting.`);
      return;
    }

    setValidationError(null);
    const spokenMs =
      spokenMsRef.current + (voiceStartedAtRef.current === null ? 0 : Date.now() - voiceStartedAtRef.current);
    onSubmit(finalAnswer, {
      seconds: startedAt === null ? 0 : (Date.now() - startedAt) / 1000,
      spokenSeconds: spokenMs / 1000
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!isLoading) {
      void submitCurrentAnswer();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      if (!isLoading) {
        void submitCurrentAnswer();
      }
    }
  };

  const handleVoiceToggle = async () => {
    if (isVoiceActive) {
      await stopVoice();
      return;
    }
    await startVoice();
  };

  const progress = total > 0 ? Math.min(100, Math.max(0, (currentIndex / total) * 100)) : 0;
  const micMeterWidth = isVoiceActive
    ? Math.max(8, Math.round(Math.min(1, Math.max(0, audioLevel)) * 100))
    : 6;
  const showMicStatus =
    isVoiceActive || (voiceMode === 'live' && live.permissionState === 'granted') || recorded.isTranscribing;
  const isBusy = isLoading || recorded.isTranscribing;

  return (
    <section className="panel workspace-panel">
      <header className="question-header">
        <h2>
          {isFollowUp ? 'Follow-up question' : `Question ${currentIndex} of ${total}`}
          {attemptNote ? <span className="attempt-note"> · {attemptNote}</span> : null}
          <span className="visually-hidden">, {typeLabels[interviewType]}</span>
        </h2>
        <ol className="punch-row" aria-label={`${Math.round(progress)}% of questions reached`}>
          {Array.from({ length: total }, (_, index) => (
            <li
              key={index}
              className={`punch-hole ${index < currentIndex - 1 ? 'is-punched' : ''} ${index === currentIndex - 1 ? 'is-current' : ''}`}
            />
          ))}
        </ol>
      </header>

      <article className="question-card slide-up">
        <p>{question.text}</p>
        {question.tags && question.tags.length > 0 ? (
          <div className="tag-row">
            {question.tags.map((tag) => (
              <span key={`${question.id}_${tag}`} className="tag-pill">
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </article>

      {interviewType === 'behavioral' ? (
        <aside className="notice notice-info">
          Use STAR for clarity: Situation, Task, Action, Result.
        </aside>
      ) : null}

      {voiceError ? <aside className="notice notice-error">Speech input: {voiceError}</aside> : null}

      {readAloudError ? <aside className="notice notice-error">{readAloudError}</aside> : null}

      {validationError ? <aside className="notice notice-error">{validationError}</aside> : null}

      <form onSubmit={handleSubmit} className="answer-form">
        <div className="voice-toggle-row">
          <button
            type="button"
            className={`button ${isVoiceActive ? 'button-danger' : 'button-secondary'}`}
            onClick={() => void handleVoiceToggle()}
            disabled={isBusy || voiceMode === 'none'}
          >
            {voiceMode === 'none' ? 'Voice unavailable' : isVoiceActive ? 'Stop speaking' : 'Answer by voice'}
          </button>

          {showMicStatus ? (
            <div className="mic-status" aria-live="polite">
              <span className={`mic-status-dot ${isVoiceActive ? 'mic-status-dot-active' : ''}`} />
              <span className="mic-status-label">
                {recorded.isTranscribing
                  ? 'Transcribing…'
                  : isVoiceActive
                    ? voiceMode === 'recorded'
                      ? 'Recording'
                      : 'Listening'
                    : 'Mic ready'}
              </span>
              <span className="mic-level-track" aria-hidden="true">
                <span
                  className={`mic-level-fill ${isVoiceActive ? 'mic-level-fill-active' : ''}`}
                  style={{ width: `${micMeterWidth}%` }}
                />
              </span>
            </div>
          ) : (
            <p className="voice-toggle-hint">
              {voiceMode === 'recorded'
                ? 'Speak your answer; it is typed in when you stop. Needs microphone access.'
                : 'Speak your answer and it is typed for you. Needs microphone access.'}
            </p>
          )}
        </div>

        <div className="answer-label-row">
          <label htmlFor="answer-input" className="summary-label">
            Your answer
          </label>
          <span
            className={`answer-timer ${elapsedSeconds > ANSWER_TARGET_SECONDS ? 'is-over' : ''}`}
            aria-label={`Answer time ${formatClock(elapsedSeconds)}, aim for about 2 minutes`}
          >
            {formatClock(elapsedSeconds)} <span>/ 2:00</span>
          </span>
        </div>
        <div className="answer-area-wrap">
          <textarea
            id="answer-input"
            ref={textareaRef}
            value={answer}
            onChange={(event) => {
              setAnswer(event.target.value);
              setStartedAt((previous) => previous ?? Date.now());
              if (validationError) {
                setValidationError(null);
              }
            }}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder="Write your response here. Press Ctrl+Enter to submit."
            className="answer-textarea"
            maxLength={MAX_ANSWER_CHARS}
          />
          <p className="char-count">
            {answer.length} / {MAX_ANSWER_CHARS}
          </p>
        </div>

        <div className="form-actions">
          <div className="left-actions">
            <button type="button" className="button button-ghost" onClick={onSkip} disabled={isBusy}>
              Skip
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={onReadAloud}
              disabled={isGeneratingAudio}
              title="Generate spoken audio for this question"
            >
              {isGeneratingAudio
                ? 'Loading audio…'
                : isReadingAloud
                  ? 'Stop audio'
                  : 'Read question aloud'}
            </button>
            <label className="voice-control">
              <span>Voice</span>
              <select
                value={readAloudVoice}
                className="voice-select"
                onChange={(event) => onReadAloudVoiceChange(event.target.value as SpeechVoice)}
                disabled={isGeneratingAudio || isReadingAloud}
                aria-label="Read aloud voice"
              >
                {availableVoices.map((voice) => (
                  <option key={voice} value={voice}>
                    {voice}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="micro-copy">
            Read aloud uses an AI-generated voice. Voice input requires microphone permission.
          </p>

          <button
            type="submit"
            className="button button-primary"
            disabled={isBusy || (answer.trim().length === 0 && !isVoiceActive)}
          >
            {recorded.isTranscribing ? 'Transcribing…' : isLoading ? 'Scoring…' : 'Submit answer'}
          </button>
        </div>
      </form>
    </section>
  );
}
