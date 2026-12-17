import type { DeliveryStats } from '../types';
import { ANSWER_TARGET_SECONDS, formatClock, paceLabel } from '../utils/delivery';

/** Words, time, pace and filler words for one answer. Counted in the browser, no AI. */
export default function DeliveryCard({ delivery }: { delivery: DeliveryStats }) {
  const fillerList = Object.entries(delivery.fillers)
    .sort((a, b) => b[1] - a[1])
    .map(([word, count]) => `“${word}” ×${count}`)
    .join(', ');

  return (
    <section className="delivery-card" aria-label="Delivery">
      <p className="summary-label">Delivery</p>
      <dl className="delivery-stats">
        <div>
          <dt>Words</dt>
          <dd>{delivery.words}</dd>
        </div>
        <div>
          <dt>Time</dt>
          <dd className={delivery.seconds > ANSWER_TARGET_SECONDS ? 'is-over' : ''}>
            {delivery.seconds > 0 ? formatClock(delivery.seconds) : '–'}
          </dd>
        </div>
        <div>
          <dt>Pace</dt>
          <dd>{delivery.wpm === null ? 'Typed' : `${delivery.wpm} wpm`}</dd>
        </div>
        <div>
          <dt>Fillers</dt>
          <dd>{delivery.fillerTotal}</dd>
        </div>
      </dl>
      <p className="micro-copy">
        {delivery.wpm !== null ? `${paceLabel(delivery.wpm)} (aim for 110-170 words a minute). ` : ''}
        {delivery.seconds > ANSWER_TARGET_SECONDS ? 'Over 2 minutes: try a tighter version. ' : ''}
        {delivery.fillerTotal > 0 ? `Filler words: ${fillerList}.` : 'No filler words found.'}
      </p>
    </section>
  );
}
