import type { SubscriptionDto, SubscriptionWindowDto, UsageDto } from '@jarvis/shared';
import { Link } from 'react-router';
import { formatTokenCount } from '../features/tasks/format';
import styles from './SubscriptionMeter.module.css';

const WARNING = 0.8;
const timeFormat = new Intl.DateTimeFormat('en', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const dayFormat = new Intl.DateTimeFormat('en', { weekday: 'short' });

type Level = 'ok' | 'warning' | 'full';

const levelOf = (ratio: number): Level =>
  ratio >= 1 ? 'full' : ratio >= WARNING ? 'warning' : 'ok';

interface RowProps {
  name: string;
  label: string;
  window: SubscriptionWindowDto;
  now: Date;
  /** `time` for the 5-hour window, `day` for the weekly one. */
  resetStyle: 'time' | 'day';
}

function WindowRow({ name, label, window, now, resetStyle }: RowProps) {
  const resets = new Date(window.resetsAt);
  // A window that has reset since the last report starts again from zero.
  const expired = resets.getTime() <= now.getTime();
  const ratio = expired ? 0 : Math.max(0, window.utilization);
  const percent = Math.min(100, Math.round(ratio * 100));
  const level = levelOf(ratio);
  const reset = expired
    ? null
    : resetStyle === 'time'
      ? timeFormat.format(resets)
      : dayFormat.format(resets);
  return (
    <span className={styles.row}>
      <span className={styles.text}>
        <span className={level === 'ok' ? undefined : styles[level]}>
          {label} {percent}%
        </span>
        {reset !== null ? <span className={styles.muted}>resets {reset}</span> : null}
      </span>
      <span
        role="progressbar"
        aria-label={`${name} limit used`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className={styles.track}
      >
        <span className={`${styles.fill} ${styles[level]}`} style={{ width: `${percent}%` }} />
      </span>
    </span>
  );
}

interface Props {
  subscription: SubscriptionDto;
  usage: UsageDto;
  /** Test seam; defaults to the current time. */
  now?: Date;
}

/** The Claude subscription's own limits (5 hours and the week), with Jarvis's daily budget as a muted line. */
export function SubscriptionMeter({ subscription, usage, now = new Date() }: Props) {
  return (
    <Link to="/usage" className={styles.meter}>
      {subscription.fiveHour ? (
        <WindowRow
          name="5-hour"
          label="5h"
          window={subscription.fiveHour}
          now={now}
          resetStyle="time"
        />
      ) : null}
      {subscription.sevenDay ? (
        <WindowRow
          name="Weekly"
          label="Week"
          window={subscription.sevenDay}
          now={now}
          resetStyle="day"
        />
      ) : null}
      <span className={styles.daily}>
        Jarvis today {formatTokenCount(usage.todayTokens)} / {formatTokenCount(usage.budgetTokens)}
      </span>
    </Link>
  );
}
