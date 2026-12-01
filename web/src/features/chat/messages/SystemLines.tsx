import { useId, useState } from 'react';
import type { MessageDto } from '@jarvis/shared';
import { Icon } from '../../../components/Icon';
import { formatMessageTime } from './messageTime';
import { isErrorLine, systemLineText } from './groupSystem';
import styles from './SystemLines.module.css';

/** One quiet line; the time shows on hover and focus and is always in the accessible tree. */
export function SystemLine({ message }: { message: MessageDto }) {
  const time = formatMessageTime(message.createdAt);
  const failed = isErrorLine(message);
  return (
    <article
      className={failed ? `${styles.line} ${styles.error}` : styles.line}
      aria-label="System"
    >
      {failed ? <Icon name="error" size="sm" label="Error" className={styles.errorIcon} /> : null}
      <span className={styles.text}>{systemLineText(message)}</span>
      <time className={styles.time} dateTime={message.createdAt} title={time.full}>
        {time.short}
      </time>
    </article>
  );
}

/**
 * GR-22: consecutive system lines as one quiet line, `N system updates ›`, that opens to the lines in
 * feed order. A lone line is shown as it is.
 */
export function SystemLines({ messages }: { messages: MessageDto[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const [only] = messages;
  const errors = messages.filter(isErrorLine).length;
  if (!only) return null;
  if (messages.length === 1) {
    return (
      <div className={styles.group} role="group" aria-label="System messages">
        <SystemLine message={only} />
      </div>
    );
  }
  return (
    <div className={styles.group} role="group" aria-label="System messages">
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="refresh" size="sm" />
        {messages.length} system updates
        {errors > 0 ? (
          <span className={styles.errorCount}>
            <Icon name="error" size="sm" />
            {errors} {errors === 1 ? 'error' : 'errors'}
          </span>
        ) : null}
        <Icon name="chevronRight" size="sm" className={open ? styles.open : undefined} />
      </button>
      <div id={id} className={styles.earlier} hidden={!open}>
        {messages.map((message) => (
          <SystemLine key={message.id} message={message} />
        ))}
      </div>
    </div>
  );
}
