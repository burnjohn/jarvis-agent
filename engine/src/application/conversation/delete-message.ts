import { DomainError, isAnswered, isCard } from '../../domain/index.js';
import { NotFoundError } from '../errors.js';
import { transact, type TransactionDeps } from '../transaction.js';

/**
 * The owner removes one message from a thread's feed. Any kind goes, except a card that still waits
 * for an answer: dropping it would strand the permission request, question or decision behind it.
 * A queued owner message is deleted with its row, so no run ever picks it up.
 */
export class DeleteMessage {
  constructor(private readonly deps: TransactionDeps) {}

  execute(input: { readonly threadId: string; readonly messageId: string }): Promise<void> {
    return transact(this.deps, async (tx, outbox) => {
      const message = await tx.messages.get(input.messageId);
      if (message === null || message.threadId !== input.threadId) {
        throw new NotFoundError('message', input.messageId);
      }
      if (isCard(message) && !isAnswered(message)) {
        throw new DomainError('card_open', 'Answer or dismiss this card first');
      }
      await tx.messages.delete(message.id);
      outbox.threadChanged(message.threadId);
    });
  }
}
