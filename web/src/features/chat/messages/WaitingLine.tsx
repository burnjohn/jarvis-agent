import type { TaskStage } from '@jarvis/shared';
import { RelativeTime } from '../../../components/RelativeTime';
import styles from './Card.module.css';

/** GR-11: the compact line above a card that waits for the owner. Words and a symbol, not colour alone. */
export function WaitingLine({ stage, at }: { stage: TaskStage | null | undefined; at: string }) {
  return (
    <p className={styles.stageLine}>
      <strong>
        <span aria-hidden="true">◔ </span>Waiting for you
      </strong>
      {stage ? <span>· {stage}</span> : null}
      <span>
        · asked <RelativeTime at={at} />
      </span>
    </p>
  );
}
