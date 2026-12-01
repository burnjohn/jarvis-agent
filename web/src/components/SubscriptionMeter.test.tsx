import type { SubscriptionDto } from '@jarvis/shared';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usage } from '../test/fixtures';
import { renderWithProviders } from '../test/renderWithProviders';
import { SubscriptionMeter } from './SubscriptionMeter';

const NOW = new Date('2026-12-01T10:00:00.000Z');
const subscription = (over: Partial<SubscriptionDto> = {}): SubscriptionDto => ({
  fiveHour: { utilization: 0.45, resetsAt: '2026-12-01T18:30:00.000Z', status: 'allowed' },
  sevenDay: { utilization: 0.27, resetsAt: '2026-12-06T21:00:00.000Z', status: 'allowed' },
  observedAt: '2026-12-01T09:59:00.000Z',
  ...over,
});

describe('SubscriptionMeter', () => {
  it('shows both windows with their bars and links to /usage', () => {
    renderWithProviders(
      <SubscriptionMeter subscription={subscription()} usage={usage()} now={NOW} />,
    );
    expect(screen.getByText('5h 45%')).toBeInTheDocument();
    expect(screen.getByText('Week 27%')).toBeInTheDocument();
    expect(screen.getByText(/^resets \d{2}:\d{2}$/)).toBeInTheDocument();
    expect(screen.getByText(/^resets [A-Z][a-z]{2}$/)).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: '5-hour limit used' })).toHaveAttribute(
      'aria-valuenow',
      '45',
    );
    expect(screen.getByRole('progressbar', { name: 'Weekly limit used' })).toHaveAttribute(
      'aria-valuenow',
      '27',
    );
    expect(screen.getByRole('link')).toHaveAttribute('href', '/usage');
  });

  it('keeps Jarvis daily budget as a muted line', () => {
    renderWithProviders(
      <SubscriptionMeter subscription={subscription()} usage={usage()} now={NOW} />,
    );
    expect(screen.getByText(/Jarvis today 3\.2M \/ 20M/)).toBeInTheDocument();
  });

  it('skips a missing window and shows an expired one as unused', () => {
    renderWithProviders(
      <SubscriptionMeter
        subscription={subscription({
          fiveHour: { utilization: 0.9, resetsAt: '2026-12-01T09:00:00.000Z', status: 'allowed' },
          sevenDay: null,
        })}
        usage={usage()}
        now={NOW}
      />,
    );
    expect(screen.getByText('5h 0%')).toBeInTheDocument();
    expect(screen.queryByText(/Week/)).not.toBeInTheDocument();
  });
});
