import type { KeyboardEvent, ReactNode } from 'react';
import { Icon } from '../../components/Icon';
import styles from './Composer.module.css';

interface ComposerProps {
  value: string;
  onValueChange: (value: string) => void;
  /** May return a promise; a rejection puts the text back so nothing typed is lost. */
  onSend: (text: string) => void | Promise<unknown>;
  /** Engine unreachable: input and button are disabled and the reason is shown. */
  offline: boolean;
  /** Budget exhausted: input stays active, a note explains that new tasks queue. */
  paused: boolean;
  /** The dispatcher is handling a message. */
  thinking?: boolean;
  large?: boolean;
  placeholder?: string;
  /** Controls beside the send button, e.g. the task's model selector (GR-12). */
  tools?: ReactNode;
  /** DSP-10: why a message may wait; replaces the key hint inside the box (GR-22). */
  queueHint?: string | null;
}

export function Composer({
  value,
  onValueChange,
  onSend,
  offline,
  paused,
  thinking = false,
  large = false,
  placeholder = 'Write a message…',
  tools = null,
  queueHint = null,
}: ComposerProps) {
  const submit = () => {
    const text = value.trim();
    if (offline || text === '') return;
    onValueChange('');
    const result = onSend(text);
    if (result instanceof Promise) {
      result.catch(() => onValueChange(text));
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  };

  const hint = queueHint ?? 'Enter — send, Shift+Enter — new line';

  return (
    <div className={`${styles.composer} ${large ? styles.large : ''}`}>
      {thinking ? (
        <p role="status" className={styles.thinking}>
          Jarvis is thinking…
        </p>
      ) : null}
      {offline ? (
        <p role="alert" className={styles.offline}>
          Engine offline — messages can&apos;t be sent
        </p>
      ) : null}
      {paused ? (
        <p className={styles.note}>
          Daily budget reached. You can keep writing; new tasks wait in the queue until the limit
          resets.
        </p>
      ) : null}
      <div className={styles.box}>
        <textarea
          className={styles.input}
          name="message"
          aria-label="Message"
          placeholder={placeholder}
          rows={large ? 4 : 2}
          value={value}
          disabled={offline}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <div className={styles.bar}>
          <p className={styles.hint} data-queue={queueHint !== null || undefined} title={hint}>
            {hint}
          </p>
          {tools}
          <button
            type="button"
            className={styles.send}
            aria-label="Send"
            title="Send"
            disabled={offline || value.trim() === ''}
            onClick={submit}
          >
            <Icon name="send" size="sm" />
          </button>
        </div>
      </div>
    </div>
  );
}
