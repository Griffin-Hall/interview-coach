import { useCallback, useEffect, useMemo, useState } from 'react';
import CustomInterviewBuilder, { type CustomInterviewConfig } from './components/CustomInterviewBuilder';
import HistoryView from './components/HistoryView';
import InterviewSessionComponent, {
  type InterviewSessionResult
} from './components/InterviewSession';
import InterviewTypeSelector from './components/InterviewTypeSelector';
import SampleDebrief from './components/SampleDebrief';
import SessionSummary from './components/SessionSummary';
import VisitStatsWidget from './components/VisitStatsWidget';
import { fetchCategories } from './services/api';
import type { CategoryInfo, InterviewSession, InterviewType, VisitStats } from './types';
import {
  calculateSessionRunStats,
  createSessionId,
  formatSessionDate,
  interviewTypeLabels,
  interviewTypeLongLabels,
  loadSessionHistory,
  saveSessionHistory,
  scoreTone
} from './utils/session';
import './index.css';

type View = 'home' | 'interview' | 'history' | 'summary';

const createVisitStats = (): VisitStats => ({
  questionsAsked: 0,
  answersAnalyzed: 0,
  perType: {
    cs_ops: 0,
    tech_support: 0,
    behavioral: 0,
    custom: 0
  },
  startedAt: new Date().toISOString()
});

function App() {
  const [currentView, setCurrentView] = useState<View>('home');
  const [selectedType, setSelectedType] = useState<InterviewType | null>(null);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionHistory, setSessionHistory] = useState<InterviewSession[]>(() => loadSessionHistory());
  const [historySaveFailed, setHistorySaveFailed] = useState(false);
  const [activeSummary, setActiveSummary] = useState<InterviewSession | null>(null);
  const [visitStats, setVisitStats] = useState<VisitStats>(() => createVisitStats());
  const [customInterviewConfig, setCustomInterviewConfig] = useState<CustomInterviewConfig | null>(null);
  const [interviewKey, setInterviewKey] = useState(0);

  useEffect(() => {
    void loadCategories();
  }, []);

  useEffect(() => {
    setHistorySaveFailed(!saveSessionHistory(sessionHistory));
  }, [sessionHistory]);

  const loadCategories = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetchCategories();
      setCategories(response.categories);
    } catch (loadError) {
      console.error('Failed to load categories', loadError);
      setError('Could not load interview types. Please retry.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartInterview = (type: InterviewType) => {
    setSelectedType(type);
    setCustomInterviewConfig(null);
    setInterviewKey((previous) => previous + 1);
    setCurrentView('interview');
  };

  const handleStartCustomInterview = (config: CustomInterviewConfig) => {
    setCustomInterviewConfig(config);
    setSelectedType('custom');
    setInterviewKey((previous) => previous + 1);
    setCurrentView('interview');
  };

  const handleQuestionAsked = useCallback(() => {
    setVisitStats((previous) => ({
      ...previous,
      questionsAsked: previous.questionsAsked + 1,
      perType: previous.perType
    }));
  }, []);

  const handleAnswerAnalyzed = useCallback((type: InterviewType) => {
    setVisitStats((previous) => ({
      ...previous,
      answersAnalyzed: previous.answersAnalyzed + 1,
      perType: {
        ...previous.perType,
        [type]: previous.perType[type] + 1
      }
    }));
  }, []);

  const handleCompleteInterview = useCallback(
    (result: InterviewSessionResult) => {
      if (!selectedType) {
        return;
      }

      const durationSeconds = Math.max(
        0,
        Math.round(
          (new Date(result.endedAt).getTime() - new Date(result.startedAt).getTime()) / 1000
        )
      );

      const session: InterviewSession = {
        id: createSessionId(),
        type: selectedType,
        exchanges: result.exchanges,
        createdAt: result.startedAt,
        updatedAt: result.endedAt,
        durationSeconds,
        questionsAsked: result.questionsAsked,
        answersAnalyzed: result.answersAnalyzed,
        reason: result.reason,
        customRoleLabel: selectedType === 'custom' ? customInterviewConfig?.roleLabel : undefined,
        customQuestionMode: selectedType === 'custom' ? customInterviewConfig?.mode : undefined
      };

      setSessionHistory((previous) => [session, ...previous]);
      setActiveSummary(session);
      setCurrentView('summary');
      setSelectedType(null);
    },
    [customInterviewConfig, selectedType]
  );

  const handleExitInterviewToHome = () => {
    setSelectedType(null);
    setCustomInterviewConfig(null);
    setCurrentView('home');
  };

  const handleNewInterview = () => {
    setVisitStats(createVisitStats());
    setSelectedType(null);
    setActiveSummary(null);
    setCustomInterviewConfig(null);
    setCurrentView('home');
    setInterviewKey((previous) => previous + 1);
  };

  const openSessionSummary = (session: InterviewSession) => {
    setActiveSummary(session);
    setCurrentView('summary');
  };

  const sessionTypeBreakdown = useMemo(() => {
    const entries = Object.entries(visitStats.perType) as Array<[InterviewType, number]>;

    return entries
      .filter(([, count]) => count > 0)
      .map(([type, count]) => `${count} ${interviewTypeLabels[type]}`)
      .join(' · ');
  }, [visitStats.perType]);

  const recentSessions = useMemo(() => sessionHistory.slice(0, 4), [sessionHistory]);

  const focusCustomBuilder = () => {
    const field = document.getElementById('custom-job-description');
    field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field?.focus({ preventScroll: true });
  };

  const renderHomeView = () => (
    <div className="lobby fade-in">
      <section className="lobby-hero">
        <InterviewTypeSelector
          categories={categories}
          selectedType={selectedType}
          isLoading={isLoading}
          error={error}
          onRetry={loadCategories}
          onSelect={setSelectedType}
          onStart={handleStartInterview}
          onChooseCustom={focusCustomBuilder}
        />
      </section>

      <section className="lobby-section custom-desk" aria-labelledby="custom-desk-heading">
        <div className="section-intro">
          <h2 id="custom-desk-heading">Practising for one specific job?</h2>
          <p>
            Paste the job posting, or describe the role in a sentence. You get six questions written
            for that job, scored the same way.
          </p>
        </div>
        <CustomInterviewBuilder onStartCustom={handleStartCustomInterview} />
      </section>

      <SampleDebrief />

      <section className="lobby-section visitor-log" aria-labelledby="visitor-log-heading">
        <div className="section-intro">
          <h2 id="visitor-log-heading">Visitor log</h2>
          <p>Finished interviews are saved in this browser, newest first, so you can see your scores move.</p>
          <VisitStatsWidget stats={visitStats} />
        </div>

        <div className="log-sheet">
          {recentSessions.length === 0 ? (
            <p className="log-empty">No visits yet. Your first finished interview will be logged here.</p>
          ) : (
            <ol className="log-rows">
              {recentSessions.map((session) => {
                const average = calculateSessionRunStats(session).averageScore;
                return (
                  <li key={session.id}>
                    <button
                      type="button"
                      className="log-row"
                      data-track={session.type}
                      onClick={() => openSessionSummary(session)}
                    >
                      <span className="log-date">{formatSessionDate(session.updatedAt || session.createdAt)}</span>
                      <span className="log-track">{session.customRoleLabel || interviewTypeLongLabels[session.type]}</span>
                      <span className="log-answers">
                        {session.exchanges.length} answer{session.exchanges.length === 1 ? '' : 's'}
                      </span>
                      <span className={`log-score ${average === null ? '' : `score-${scoreTone(average)}`}`}>
                        {average === null ? 'Not scored' : `${average}/100`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          <button type="button" className="button button-secondary" onClick={() => setCurrentView('history')}>
            Open full history
          </button>
        </div>
      </section>
    </div>
  );

  const renderView = () => {
    switch (currentView) {
      case 'interview':
        if (!selectedType) {
          return (
            <section className="panel empty-state">
              <h3>No interview mode selected</h3>
              <button
                type="button"
                className="button button-primary"
                onClick={() => setCurrentView('home')}
              >
                Return Home
              </button>
            </section>
          );
        }

        if (selectedType === 'custom' && !customInterviewConfig) {
          return (
            <section className="panel empty-state">
              <h3>No custom interview configuration found</h3>
              <button
                type="button"
                className="button button-primary"
                onClick={() => setCurrentView('home')}
              >
                Return Home
              </button>
            </section>
          );
        }

        return (
          <InterviewSessionComponent
            key={`interview_${interviewKey}_${selectedType}`}
            type={selectedType}
            onComplete={handleCompleteInterview}
            onExitToHome={handleExitInterviewToHome}
            onNewInterview={handleNewInterview}
            onQuestionAsked={handleQuestionAsked}
            onAnswerAnalyzed={handleAnswerAnalyzed}
            customQuestions={customInterviewConfig?.questions}
            customRoleLabel={customInterviewConfig?.roleLabel}
          />
        );

      case 'summary':
        if (!activeSummary) {
          return (
            <section className="panel empty-state">
              <h3>No session summary selected</h3>
              <button
                type="button"
                className="button button-primary"
                onClick={() => setCurrentView('home')}
              >
                Return Home
              </button>
            </section>
          );
        }

        return (
          <SessionSummary
            session={activeSummary}
            onBackHome={() => setCurrentView('home')}
            onNewInterview={handleNewInterview}
            onViewHistory={() => setCurrentView('history')}
          />
        );

      case 'history':
        return (
          <HistoryView
            sessions={sessionHistory}
            onBack={() => setCurrentView('home')}
            onOpenSession={openSessionSummary}
            onClearHistory={() => setSessionHistory([])}
          />
        );

      case 'home':
      default:
        return renderHomeView();
    }
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="app-header">
        <div className="app-header-inner">
          <button type="button" className="brand" onClick={() => setCurrentView('home')}>
            <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
              <rect x="5" y="3" width="22" height="26" rx="4" />
              <rect x="12" y="6.5" width="8" height="2.5" rx="1.25" className="brand-mark-slot" />
              <rect x="5" y="12" width="22" height="5" className="brand-mark-strip" />
            </svg>
            <span className="brand-title">AI Interview Coach</span>
          </button>

          <nav className="header-right" aria-label="Main">
            <p className="header-stats">
              This visit: <strong>{visitStats.answersAnalyzed}</strong> answered
              {sessionTypeBreakdown ? <span className="header-stats-detail"> · {sessionTypeBreakdown}</span> : null}
            </p>
            <button
              type="button"
              className="button button-ghost"
              aria-current={currentView === 'history' ? 'page' : undefined}
              onClick={() => setCurrentView('history')}
            >
              History
            </button>
            <button type="button" className="button button-primary" onClick={handleNewInterview}>
              New interview
            </button>
          </nav>
        </div>
      </header>

      <main id="main" className="layout-frame">{renderView()}</main>

      <footer className="app-footer">
        <p>Built by Griffin Hall. Your answers and history are saved in this browser only.</p>
        {historySaveFailed ? (
          <p>This browser is blocking storage, so history will be lost when you close the tab.</p>
        ) : null}
        {selectedType ? <p>Current mode: {interviewTypeLongLabels[selectedType]}</p> : null}
      </footer>
    </div>
  );
}

export default App;
