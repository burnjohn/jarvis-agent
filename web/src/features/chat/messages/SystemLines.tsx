import { useId, useState } from 'react';
import type { MessageDto } from '@jarvis/shared';
import { Icon } from '../../../components/Icon';
import { formatMessageTime } from './messageTime';
import { systemLineText } from './groupSystem';
import styles from './SystemLines.module.css';

/** One quiet line; the time shows on hover and focus and is always in the accessible tree. */
export function SystemLine({ message }: { message: MessageDto }) {
  const time = formatMessageTime(message.createdAt);
  return (
    <article className={styles.line} aria-label="System">
      <span className={styles.text}>{systemLineText(message)}</span>
      <time className={styles.time} dateTime={message.createdAt} title={time.full}>
        {time.short}
      </time>
    </article>
  );
}

/**
 * GR-22: consecutive system lines as one muted block. The newest line stays visible; the earlier ones
 * open with the toggle, in feed order.
 */
export function SystemLines({ messages }: { messages: MessageDto[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const earlier = messages.slice(0, -1);
  const last = messages.at(-1);
  if (!last) return null;
  return (
    <div className={styles.group} role="group" aria-label="System messages">
      {earlier.length > 0 ? (
        <>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name="chevronRight" size="sm" className={open ? styles.open : undefined} />
            {open ? 'Hide' : 'Show'} {earlier.length} earlier system{' '}
            {earlier.length === 1 ? 'message' : 'messages'}
          </button>
          <div id={id} className={styles.earlier} hidden={!open}>
            {earlier.map((message) => (
              <SystemLine key={message.id} message={message} />
            ))}
          </div>
        </>
      ) : null}
      <SystemLine message={last} />
    </div>
  );
}
