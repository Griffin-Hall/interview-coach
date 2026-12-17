import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import type {
  AnalyzeResponse,
  AnswerScores,
  DeliveryStats,
  ImproveAnswerResponse,
  InterviewType,
  QAExchange,
  Question,
  QuestionResponse,
  SpeechVoice
} from '../types';
import {
  analyzeAnswer,
  apiErrorMessage,
  fetchQuestions,
  improveAnswer,
  fetchSpeechVoices,
  generateSpeechAudio
} from '../services/api';
import { formatDuration, interviewTypeLongLabels, latestAttempts } from '../utils/session';
import FeedbackPanel from './FeedbackPanel';
import QuestionView, { type AnswerTiming } from './QuestionView';
import { deliveryStats } from '../utils/delivery';

const HANDS_FREE_KEY = 'interview-coach:hands-free';

interface RetryBaseline {
  overall: number;
  scores: AnswerScores;
  /** The attempt number of the answer about to be given. */
  attempt: number;
}

const readHandsFree = () => {
  try {
    return window.localStorage.getItem(HANDS_FREE_KEY) === 'on';
  } catch {
    return false;
  }
};

export interface InterviewSessionResult {
  exchanges: QAExchange[];
  startedAt: string;
  endedAt: string;
  questionsAsked: number;
  answersAnalyzed: number;
  reason: 'completed' | 'ended_early';
}

const fallbackSpeechVoices: SpeechVoice[] = [
  'alloy',
  'ash',
  'ballad',
  'coral',
  'echo',
  'fable',
  'nova',
  'onyx',
  'sage',
  'shimmer',
  'verse'
];

const fallbackDefaultVoice: SpeechVoice = 'alloy';

interface InterviewSessionProps {
  type: InterviewType;
  onComplete: (result: InterviewSessionResult) => void;
  onExitToHome: () => void;
  onNewInterview: () => void;
  onQuestionAsked: () => void;
  onAnswerAnalyzed: (type: InterviewType) => void;
  customQuestions?: Question[];
  customRoleLabel?: string;
}

export default function InterviewSessionComponent({
  type,
  onComplete,
  onExitToHome,
  onNewInterview,
  onQuestionAsked,
  onAnswerAnalyzed,
  customQuestions,
  customRoleLabel
}: InterviewSessionProps) {
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [pagination, setPagination] = useState<{
    current: number;
    total: number;
    hasMore: boolean;
  } | null>(null);
  const [exchanges, setExchanges] = useState<QAExchange[]>([]);
  const [feedback, setFeedback] = useState<AnalyzeResponse | null>(null);
  const [isQuestionLoading, setIsQuestionLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [followUpMode, setFollowUpMode] = useState(false);
  const [followUpQuestion, setFollowUpQuestion] = useState<string | null>(null);
  const [showSessionStats, setShowSessionStats] = useState(true);
  const [questionsAskedCount, setQuestionsAskedCount] = useState(0);
  const [answersAnalyzedCount, setAnswersAnalyzedCount] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [isReadingAloud, setIsReadingAloud] = useState(false);
  const [readAloudError, setReadAloudError] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechVoice[]>(fallbackSpeechVoices);
  const [readAloudVoice, setReadAloudVoice] = useState<SpeechVoice>(fallbackDefaultVoice);
  const [handsFree, setHandsFree] = useState(readHandsFree);
  const [autoListenToken, setAutoListenToken] = useState(0);
  const [retryBaseline, setRetryBaseline] = useState<RetryBaseline | null>(null);
  const [attemptKey, setAttemptKey] = useState(0);
  const [lastDelivery, setLastDelivery] = useState<DeliveryStats | null>(null);
  const [improved, setImproved] = useState<ImproveAnswerResponse | null>(null);
  const [isImproving, setIsImproving] = useState(false);
  const [improveError, setImproveError] = useState<string | null>(null);

  const startedAtRef = useRef(new Date().toISOString());
  /** Picks this session's random set of questions from the bank. */
  const questionSeedRef = useRef(Math.floor(Math.random() * 1_000_000_000));
  const askedPromptIdsRef = useRef<Set<string>>(new Set());
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  /** Latest read-aloud handler, for effects that must not re-run when it changes. */
  const handleReadAloudRef = useRef<() => Promise<void>>(async () => {});
  /** Set when hands-free read the question, so the mic opens when the audio ends. */
  const listenAfterAudioRef = useRef(false);

  const stopReadAloud = useCallback(() => {
    if (audioElementRef.current) {
      // Detach handlers first: clearing src fires an error event, which would show a false failure.
      audioElementRef.current.onended = null;
      audioElementRef.current.onerror = null;
      audioElementRef.current.pause();
      audioElementRef.current.src = '';
      audioElementRef.current = null;
    }

    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }

    setIsReadingAloud(false);
    setIsGeneratingAudio(false);
  }, []);

  const registerAskedPrompt = useCallback(
    (promptId: string) => {
      if (askedPromptIdsRef.current.has(promptId)) {
        return;
      }

      askedPromptIdsRef.current.add(promptId);
      setQuestionsAskedCount((previous) => previous + 1);
      onQuestionAsked();
    },
    [onQuestionAsked]
  );

  const loadQuestion = useCallback(
    async (lastId?: string) => {
      if (type === 'custom') {
        const questionBank = customQuestions || [];

        if (questionBank.length === 0) {
          setError('No custom questions are available. Return home and generate a custom role first.');
          setCurrentQuestion(null);
          setPagination(null);
          return;
        }

        let currentIndex = 0;
        if (lastId) {
          const previousIndex = questionBank.findIndex((question) => question.id === lastId);
          if (previousIndex !== -1) {
            currentIndex = previousIndex + 1;
          }
        }

        const question = questionBank[currentIndex] || null;

        if (!question) {
          setCurrentQuestion(null);
          setPagination({
            current: questionBank.length,
            total: questionBank.length,
            hasMore: false
          });
          setFeedback(null);
          setFollowUpMode(false);
          setFollowUpQuestion(null);
          return;
        }

        setCurrentQuestion(question);
        setPagination({
          current: currentIndex + 1,
          total: questionBank.length,
          hasMore: currentIndex < questionBank.length - 1
        });
        setFeedback(null);
        setFollowUpMode(false);
        setFollowUpQuestion(null);
        registerAskedPrompt(`base:${question.id}`);
        return;
      }

      try {
        setIsQuestionLoading(true);
        setError(null);

        const response: QuestionResponse = await fetchQuestions(type, lastId, questionSeedRef.current);

        setCurrentQuestion(response.question);
        setPagination(response.pagination);
        setFeedback(null);
        setFollowUpMode(false);
        setFollowUpQuestion(null);

        registerAskedPrompt(`base:${response.question.id}`);
      } catch (loadError) {
        console.error('Failed to load question', loadError);
        setError('Could not load the next question. Please retry.');
      } finally {
        setIsQuestionLoading(false);
      }
    },
    [customQuestions, registerAskedPrompt, type]
  );

  useEffect(() => {
    startedAtRef.current = new Date().toISOString();
    askedPromptIdsRef.current = new Set();
    setExchanges([]);
    setFeedback(null);
    setError(null);
    setFollowUpMode(false);
    setFollowUpQuestion(null);
    setQuestionsAskedCount(0);
    setAnswersAnalyzedCount(0);
    setElapsedSeconds(0);

    void loadQuestion();
  }, [loadQuestion, type]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const elapsed = Math.max(
        0,
        Math.round((Date.now() - new Date(startedAtRef.current).getTime()) / 1000)
      );
      setElapsedSeconds(elapsed);
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadSpeechVoices = async () => {
      try {
        const response = await fetchSpeechVoices();

        if (!isMounted || !response.voices?.length) {
          return;
        }

        setAvailableVoices(response.voices);
        setReadAloudVoice(response.defaultVoice || response.voices[0] || fallbackDefaultVoice);
      } catch (voiceError) {
        console.error('Failed to load speech voices, using fallback list.', voiceError);
      }
    };

    void loadSpeechVoices();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      stopReadAloud();
    };
  }, [stopReadAloud]);

  const finalizeSession = useCallback(
    (reason: 'completed' | 'ended_early') => {
      onComplete({
        exchanges,
        startedAt: startedAtRef.current,
        endedAt: new Date().toISOString(),
        questionsAsked: questionsAskedCount,
        answersAnalyzed: answersAnalyzedCount,
        reason
      });
    },
    [answersAnalyzedCount, exchanges, onComplete, questionsAskedCount]
  );

  const handleSubmitAnswer = async (answer: string, timing: AnswerTiming) => {
    if (!currentQuestion) {
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setImproved(null);
    setImproveError(null);
    const delivery = deliveryStats(answer, timing.seconds, timing.spokenSeconds);

    const activeQuestionText = followUpMode && followUpQuestion ? followUpQuestion : currentQuestion.text;

    try {
      const analysis = await analyzeAnswer({
        question: activeQuestionText,
        answer,
        interviewType: type
      });

      setFeedback(analysis);
      setLastDelivery(delivery);
      setAnswersAnalyzedCount((previous) => previous + 1);
      onAnswerAnalyzed(type);

      const exchange: QAExchange = {
        questionId: followUpMode
          ? `${currentQuestion.id}_followup_${exchanges.length + 1}`
          : currentQuestion.id,
        questionText: activeQuestionText,
        userAnswer: answer,
        aiStrengths: analysis.strengths,
        aiGaps: analysis.gaps,
        aiFollowUp: analysis.followUp,
        scores: analysis.scores,
        overall: analysis.overall,
        delivery,
        ...(retryBaseline
          ? {
              attempt: retryBaseline.attempt,
              previousOverall: retryBaseline.overall,
              previousScores: retryBaseline.scores
            }
          : {})
      };

      setExchanges((previous) => [...previous, exchange]);
    } catch (submitError) {
      if (axios.isAxiosError(submitError)) {
        const apiMessage = (submitError.response?.data as { error?: string } | undefined)?.error;
        setError(apiMessage || 'Analysis failed. Please try again.');
      } else {
        setError('Analysis failed. Please try again.');
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRetry = () => {
    if (!feedback) {
      return;
    }

    setRetryBaseline({
      overall: feedback.overall,
      scores: feedback.scores,
      attempt: (retryBaseline?.attempt ?? 1) + 1
    });
    setFeedback(null);
    setImproved(null);
    setImproveError(null);
    setAttemptKey((previous) => previous + 1);
    if (handsFree) {
      setAutoListenToken((previous) => previous + 1);
    }
  };

  const handleImprove = async () => {
    const last = exchanges[exchanges.length - 1];
    if (!last) {
      return;
    }

    setIsImproving(true);
    setImproveError(null);
    try {
      const result = await improveAnswer({ question: last.questionText, answer: last.userAnswer });
      setImproved(result);
      setExchanges((previous) =>
        previous.map((exchange, index) =>
          index === previous.length - 1 ? { ...exchange, improvedAnswer: result.improvedAnswer } : exchange
        )
      );
    } catch (improveFailure) {
      setImproveError(apiErrorMessage(improveFailure, 'Could not write a stronger answer right now.'));
    } finally {
      setIsImproving(false);
    }
  };

  const toggleHandsFree = () => {
    const next = !handsFree;
    setHandsFree(next);
    try {
      window.localStorage.setItem(HANDS_FREE_KEY, next ? 'on' : 'off');
    } catch {
      // Storage blocked; the setting just won't persist.
    }
    if (next && !feedback && !isReadingAloud) {
      listenAfterAudioRef.current = true;
      void handleReadAloudRef.current();
    }
  };

  const handleNextQuestion = () => {
    if (!pagination) {
      return;
    }

    if (pagination.hasMore && currentQuestion) {
      void loadQuestion(currentQuestion.id);
      return;
    }

    finalizeSession('completed');
  };

  const handleAnswerFollowUp = () => {
    if (!feedback || !currentQuestion) {
      return;
    }

    setFollowUpMode(true);
    setFollowUpQuestion(feedback.followUp);
    setFeedback(null);

    const promptId = `followup:${currentQuestion.id}:${exchanges.length + 1}`;
    registerAskedPrompt(promptId);
  };

  const handleSkip = () => {
    if (!pagination) {
      return;
    }

    if (pagination.hasMore && currentQuestion) {
      void loadQuestion(currentQuestion.id);
      return;
    }

    finalizeSession('completed');
  };

  const handleExitToHomeClick = () => {
    if (exchanges.length > 0) {
      const shouldExit = window.confirm(
        'Leave this interview and return to the landing page? Current run progress will be discarded.'
      );

      if (!shouldExit) {
        return;
      }
    }

    onExitToHome();
  };

  const handleEndSessionClick = () => {
    finalizeSession('ended_early');
  };

  const handleNewInterviewClick = () => {
    const shouldReset = window.confirm(
      'Start a new interview? This resets current session stats and exits this run.'
    );

    if (!shouldReset) {
      return;
    }

    onNewInterview();
  };

  /** Average of this session's answer scores so far (0-100), or null before the first answer. */
  const sessionScore = useMemo(() => {
    const scored = latestAttempts(exchanges).filter((exchange) => typeof exchange.overall === 'number');
    if (scored.length === 0) {
      return null;
    }
    return Math.round(scored.reduce((total, exchange) => total + (exchange.overall ?? 0), 0) / scored.length);
  }, [exchanges]);

  const presentedQuestion: Question | null = currentQuestion
    ? {
        ...currentQuestion,
        text: followUpMode && followUpQuestion ? followUpQuestion : currentQuestion.text,
        tags: followUpMode ? [] : currentQuestion.tags
      }
    : null;

  useEffect(() => {
    stopReadAloud();
    setReadAloudError(null);
    setRetryBaseline(null);
  }, [presentedQuestion?.text, stopReadAloud]);

  // Hands-free: read each new question aloud, then open the microphone.
  useEffect(() => {
    if (!handsFree || !presentedQuestion?.text) {
      return;
    }
    listenAfterAudioRef.current = true;
    void handleReadAloudRef.current();
    // Only when the question itself changes, not when the setting is toggled.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentedQuestion?.text]);

  function openMicIfHandsFree() {
    if (listenAfterAudioRef.current) {
      listenAfterAudioRef.current = false;
      setAutoListenToken((previous) => previous + 1);
    }
  }

  const handleReadAloud = async () => {
    const questionText = presentedQuestion?.text?.trim();

    if (!questionText) {
      return;
    }

    if (isReadingAloud) {
      stopReadAloud();
      return;
    }

    setIsGeneratingAudio(true);
    setReadAloudError(null);

    try {
      const audioBlob = await generateSpeechAudio({
        text: questionText,
        voice: readAloudVoice
      });
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);

      audioElementRef.current = audio;
      audioUrlRef.current = audioUrl;
      audio.onended = () => {
        stopReadAloud();
        openMicIfHandsFree();
      };
      audio.onerror = () => {
        setReadAloudError('Audio playback failed for this question.');
        stopReadAloud();
        openMicIfHandsFree();
      };

      setIsReadingAloud(true);
      setIsGeneratingAudio(false);
      await audio.play();
    } catch (audioError) {
      if (audioError instanceof Error) {
        setReadAloudError(audioError.message);
      } else {
        setReadAloudError('Read aloud failed. Please try again.');
      }

      stopReadAloud();
      openMicIfHandsFree();
    }
  };
  useEffect(() => {
    handleReadAloudRef.current = handleReadAloud;
  });

  return (
    <section className="interview-shell fade-in" data-track={type}>
      <header className="interview-toolbar">
        <div className="toolbar-title">
          <span className="track-chip">{interviewTypeLongLabels[type]}</span>
          <h2 className="panel-title">
            {type === 'custom' && customRoleLabel ? `${customRoleLabel} interview` : 'Practice interview'}
          </h2>
        </div>

        <div className="action-row">
          <button
            type="button"
            className={`button hands-free-toggle ${handsFree ? 'is-on' : ''}`}
            aria-pressed={handsFree}
            onClick={toggleHandsFree}
            title="Reads each question aloud, then opens the microphone for your answer"
          >
            <span className="switch" aria-hidden="true" />
            Hands-free
          </button>
          <button type="button" className="button button-secondary" onClick={handleExitToHomeClick}>
            Exit
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => setShowSessionStats((previous) => !previous)}
          >
            {showSessionStats ? 'Hide stats' : 'Session stats'}
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={handleEndSessionClick}
            disabled={isAnalyzing}
          >
            End and see summary
          </button>
          <button type="button" className="button button-ghost" onClick={handleNewInterviewClick}>
            New interview
          </button>
        </div>
      </header>

      {error ? <p className="notice notice-error">{error}</p> : null}

      <div className="interview-grid">
        <div className="workspace-column">
          {isQuestionLoading && !presentedQuestion ? (
            <article className="panel loading-shell">
              <div className="spinner" aria-hidden="true" />
              <p className="muted-text">Loading the next question…</p>
            </article>
          ) : null}

          {presentedQuestion && pagination ? (
            <QuestionView
              key={`attempt_${attemptKey}`}
              question={presentedQuestion}
              autoListenToken={autoListenToken}
              attemptNote={
                retryBaseline ? `Attempt ${retryBaseline.attempt} · last score ${retryBaseline.overall}/100` : undefined
              }
              interviewType={type}
              currentIndex={pagination.current}
              total={pagination.total}
              onSubmit={handleSubmitAnswer}
              onSkip={handleSkip}
      onReadAloud={() => void handleReadAloud()}
              readAloudVoice={readAloudVoice}
              availableVoices={availableVoices}
              onReadAloudVoiceChange={setReadAloudVoice}
              isReadingAloud={isReadingAloud}
              isGeneratingAudio={isGeneratingAudio}
              readAloudError={readAloudError}
              isLoading={isAnalyzing || isQuestionLoading}
              isFollowUp={followUpMode}
            />
          ) : null}
        </div>

        <aside className="side-column">
          {showSessionStats ? (
            <section className="session-live-stats" aria-label="Session stats">
              <div className="stats-row">
                <div className="metric-chip">
                  <span className="metric-label">Questions asked</span>
                  <span className="metric-value">{questionsAskedCount}</span>
                </div>
                <div className="metric-chip">
                  <span className="metric-label">Answers scored</span>
                  <span className="metric-value">{answersAnalyzedCount}</span>
                </div>
              </div>
              <div className="stats-row">
                <div className="metric-chip">
                  <span className="metric-label">Average score</span>
                  <span className="metric-value">{sessionScore === null ? '–' : `${sessionScore}/100`}</span>
                </div>
                <div className="metric-chip">
                  <span className="metric-label">Time spent</span>
                  <span className="metric-value">{formatDuration(elapsedSeconds)}</span>
                </div>
              </div>
            </section>
          ) : null}

          <FeedbackPanel
            feedback={feedback}
            isLoading={isAnalyzing}
            onNextQuestion={handleNextQuestion}
            onAnswerFollowUp={handleAnswerFollowUp}
            hasMoreQuestions={pagination?.hasMore ?? false}
            delivery={lastDelivery}
            previous={
              exchanges.length > 0 && typeof exchanges[exchanges.length - 1].previousOverall === 'number'
                ? {
                    overall: exchanges[exchanges.length - 1].previousOverall as number,
                    scores: exchanges[exchanges.length - 1].previousScores
                  }
                : null
            }
            onRetry={handleRetry}
            onImprove={() => void handleImprove()}
            improved={improved}
            isImproving={isImproving}
            improveError={improveError}
          />
        </aside>
      </div>
    </section>
  );
}
