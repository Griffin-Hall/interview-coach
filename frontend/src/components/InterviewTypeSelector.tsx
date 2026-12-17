import type { CategoryInfo, InterviewType } from '../types';

interface InterviewTypeSelectorProps {
  categories: CategoryInfo[];
  selectedType: InterviewType | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelect: (type: InterviewType) => void;
  onStart: (type: InterviewType) => void;
  onChooseCustom: () => void;
}

const DEFAULT_TYPE: InterviewType = 'behavioral';
const PRESET_SESSION_LENGTH = 10;
const CUSTOM_SESSION_LENGTH = 6;

const floorNotes: Record<InterviewType, string> = {
  cs_ops: 'Escalations, ticket triage, customer recovery',
  tech_support: 'Troubleshooting, diagnostics, explaining fixes',
  behavioral: 'STAR stories: ownership, conflict, priorities',
  custom: 'Paste a job posting, get questions for that role'
};

const floorNames: Record<InterviewType, string> = {
  cs_ops: 'Customer Support Operations',
  tech_support: 'Technical Support / SaaS',
  behavioral: 'Behavioral (STAR)',
  custom: 'Your role, from a job description'
};

const badgeNames: Record<InterviewType, string> = {
  cs_ops: 'Support Ops',
  tech_support: 'Tech Support',
  behavioral: 'Behavioral',
  custom: 'Your role'
};

export default function InterviewTypeSelector({
  categories,
  selectedType,
  isLoading,
  error,
  onRetry,
  onSelect,
  onStart,
  onChooseCustom
}: InterviewTypeSelectorProps) {
  const active = selectedType ?? DEFAULT_TYPE;
  const floors: Array<{ id: InterviewType; count: string }> = [
    ...categories.map((category) => ({ id: category.id, count: `${category.count} questions` })),
    { id: 'custom', count: `${CUSTOM_SESSION_LENGTH} questions` }
  ];
  const floorNumber = Math.max(1, floors.findIndex((floor) => floor.id === active) + 1);
  const isReady = !isLoading && !error;
  const isCustom = active === 'custom';

  return (
    <div className="lobby-grid">
      <div className="lobby-copy">
        <h1 className="lobby-title">
          Interview tomorrow? <span>Practise it tonight.</span>
        </h1>
        <p className="lobby-lede">
          Answer real interview questions out loud or in writing. Every answer gets a score out of
          100, what worked, what was missing, and the follow-up an interviewer would ask next.
        </p>

        <section className="directory" aria-labelledby="directory-heading">
          <h2 id="directory-heading" className="directory-heading">
            Pick a track
          </h2>

          {isLoading ? (
            <p className="directory-status" role="status">
              <span className="spinner spinner-small" aria-hidden="true" />
              Opening the doors. The free server can take up to a minute to wake up.
            </p>
          ) : null}

          {error ? (
            <div className="directory-status directory-status-error" role="alert">
              <span>{error}</span>
              <button type="button" className="button button-secondary" onClick={onRetry}>
                Try again
              </button>
            </div>
          ) : null}

          {isReady ? (
            <div className="directory-rows" role="radiogroup" aria-labelledby="directory-heading">
              {floors.map((floor, index) => {
                const isSelected = floor.id === active;
                return (
                  <button
                    key={floor.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    data-track={floor.id}
                    className={`directory-row ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => onSelect(floor.id)}
                  >
                    <span className="directory-floor">{index + 1}</span>
                    <span className="directory-name">
                      {floorNames[floor.id]}
                      <span className="directory-note">{floorNotes[floor.id]}</span>
                    </span>
                    <span className="directory-count">{floor.count}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </section>
      </div>

      <aside className="visitor-badge" data-track={active} aria-label="Your practice session">
        <span className="lanyard" aria-hidden="true" />
        <div className="badge-card">
          <span className="badge-slot" aria-hidden="true" />
          <p className="badge-strip">
            <span>Visitor</span>
            <span>Floor {floorNumber}</span>
          </p>
          <p className="badge-name" key={active}>
            {badgeNames[active]}
          </p>
          <dl className="label-grid badge-fields">
            <div>
              <dt>Questions</dt>
              <dd>{isCustom ? CUSTOM_SESSION_LENGTH : PRESET_SESSION_LENGTH}</dd>
            </div>
            <div>
              <dt>Answer by</dt>
              <dd>Typing or voice</dd>
            </div>
            <div>
              <dt>Feedback</dt>
              <dd>Score out of 100</dd>
            </div>
            <div>
              <dt>Saved</dt>
              <dd>In this browser</dd>
            </div>
          </dl>
          <span className="badge-holes" aria-hidden="true">
            {Array.from({ length: isCustom ? CUSTOM_SESSION_LENGTH : PRESET_SESSION_LENGTH }, (_, index) => (
              <span key={index} className="punch-hole" />
            ))}
          </span>
          <button
            type="button"
            className="button button-primary badge-action"
            disabled={!isReady}
            onClick={() => (isCustom ? onChooseCustom() : onStart(active))}
          >
            {isCustom ? 'Describe the role' : 'Check in and start'}
          </button>
        </div>
      </aside>

      <div className="mobile-checkin" data-track={active}>
        <span className="mobile-checkin-track">{badgeNames[active]}</span>
        <button
          type="button"
          className="button button-primary"
          disabled={!isReady}
          onClick={() => (isCustom ? onChooseCustom() : onStart(active))}
        >
          {isCustom ? 'Describe the role' : 'Check in and start'}
        </button>
      </div>
    </div>
  );
}
