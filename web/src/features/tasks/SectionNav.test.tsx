import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SectionNav } from './SectionNav';

const sections = [
  { id: 'a', label: 'Spec' },
  { id: 'b', label: 'Runs & tokens', hint: '1.3M tokens' },
];

function setup(reduced: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
  const scrollIntoView = vi.fn();
  render(
    <>
      <SectionNav sections={sections} />
      <section id="a" />
      <section id="b" />
    </>,
  );
  document.getElementById('b')!.scrollIntoView = scrollIntoView;
  return scrollIntoView;
}

afterEach(() => vi.unstubAllGlobals());

describe('SectionNav', () => {
  it('renders real anchor links in a labelled nav', () => {
    setup(false);
    expect(screen.getByRole('navigation', { name: 'Task sections' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Runs & tokens/ })).toHaveAttribute('href', '#b');
    expect(screen.getByText('1.3M tokens')).toBeInTheDocument();
  });

  it('scrolls smoothly to the section', async () => {
    const scroll = setup(false);
    await userEvent.click(screen.getByRole('link', { name: /Runs & tokens/ }));
    expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  it('jumps instantly under prefers-reduced-motion', async () => {
    const scroll = setup(true);
    await userEvent.click(screen.getByRole('link', { name: /Runs & tokens/ }));
    expect(scroll).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
  });
});
