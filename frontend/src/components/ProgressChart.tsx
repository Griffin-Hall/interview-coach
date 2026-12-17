import { useEffect, useRef, useState } from 'react';
import type { InterviewSession } from '../types';
import { calculateSessionRunStats, CRITERIA, criterionLabels, formatSessionDate, interviewTypeLabels } from '../utils/session';

const HEIGHT = 220;
const PAD = { top: 18, right: 40, bottom: 12, left: 36 };
const STRONG = 70;
const MAX_POINTS = 20;

interface Point {
  session: InterviewSession;
  average: number;
  x: number;
  y: number;
}

/** Session average over time, oldest to newest, with first-vs-latest per criterion. */
export default function ProgressChart({ sessions }: { sessions: InterviewSession[] }) {
  const [active, setActive] = useState<number | null>(null);
  const [WIDTH, setWidth] = useState(640);
  const plotRef = useRef<HTMLDivElement>(null);

  // Draw in real pixels so text and dots keep their size at any width.
  useEffect(() => {
    const element = plotRef.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry.contentRect.width))));
    observer.observe(element);
    return () => observer.disconnect();
  }, [sessions.length]);

  const scored = sessions
    .map((session) => ({ session, stats: calculateSessionRunStats(session) }))
    .filter((entry) => entry.stats.averageScore !== null)
    .reverse()
    .slice(-MAX_POINTS);

  if (scored.length < 2) {
    return (
      <section className="progress-chart progress-chart-empty" aria-label="Score progress">
        <p className="muted-text">Finish two scored interviews to see your progress chart here.</p>
      </section>
    );
  }

  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const yFor = (score: number) => PAD.top + plotH * (1 - score / 100);
  const step = plotW / (scored.length - 1);
  const points: Point[] = scored.map((entry, index) => ({
    session: entry.session,
    average: entry.stats.averageScore as number,
    x: PAD.left + step * index,
    y: yFor(entry.stats.averageScore as number)
  }));
  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ');
  const latest = points[points.length - 1];
  const first = scored[0].stats.criteriaAverages;
  const last = scored[scored.length - 1].stats.criteriaAverages;
  const shown = active === null ? null : points[active];

  return (
    <section className="progress-chart" aria-labelledby="progress-heading">
      <div className="progress-head">
        <h3 id="progress-heading">Average score per interview</h3>
        <p className="micro-copy">
          {points[0].average} → {latest.average} over {points.length} interviews
        </p>
      </div>

      <div className="progress-plot" ref={plotRef}>
        <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Scores from ${points[0].average} to ${latest.average} over ${points.length} interviews`}>
          {[25, 50, 75, 100].map((tick) => (
            <g key={tick}>
              <line className="chart-grid" x1={PAD.left} x2={WIDTH - PAD.right} y1={yFor(tick)} y2={yFor(tick)} />
              <text className="chart-axis" x={PAD.left - 8} y={yFor(tick) + 4} textAnchor="end">
                {tick}
              </text>
            </g>
          ))}
          <line className="chart-reference" x1={PAD.left} x2={WIDTH - PAD.right} y1={yFor(STRONG)} y2={yFor(STRONG)} />
          <text className="chart-axis" x={PAD.left + 6} y={yFor(STRONG) - 6}>
            Strong ({STRONG})
          </text>

          <path className="chart-line" d={path} />
          {points.map((point, index) => (
            <circle
              key={point.session.id ?? index}
              className={`chart-dot ${active === index ? 'is-active' : ''}`}
              cx={point.x}
              cy={point.y}
              r={active === index ? 6 : 4.5}
            />
          ))}
          <text className="chart-label" x={latest.x + 10} y={latest.y + 4}>
            {latest.average}
          </text>

          {points.map((point, index) => (
            <rect
              key={`hit_${point.session.id ?? index}`}
              className="chart-hit"
              x={point.x - step / 2}
              y={PAD.top}
              width={step}
              height={plotH}
              tabIndex={0}
              aria-label={`${formatSessionDate(point.session.updatedAt || point.session.createdAt)}: ${point.average} out of 100`}
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            />
          ))}
        </svg>

        {shown ? (
          <div
            className="chart-tooltip"
            style={{ left: `${(shown.x / WIDTH) * 100}%`, top: `${(shown.y / HEIGHT) * 100}%` }}
            role="status"
          >
            <strong>{shown.average}/100</strong>
            <span>{shown.session.customRoleLabel || interviewTypeLabels[shown.session.type]}</span>
            <span>{formatSessionDate(shown.session.updatedAt || shown.session.createdAt)}</span>
          </div>
        ) : null}
      </div>

      {first && last ? (
        <dl className="criteria-progress">
          {CRITERIA.map((criterion) => {
            const delta = Math.round((last[criterion] - first[criterion]) * 10) / 10;
            return (
              <div key={criterion}>
                <dt>{criterionLabels[criterion]}</dt>
                <dd>
                  {first[criterion].toFixed(1)} → {last[criterion].toFixed(1)}
                  <span className={delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : ''}>
                    {delta === 0 ? ' =' : ` ${delta > 0 ? '+' : ''}${delta}`}
                  </span>
                </dd>
              </div>
            );
          })}
        </dl>
      ) : null}
    </section>
  );
}
