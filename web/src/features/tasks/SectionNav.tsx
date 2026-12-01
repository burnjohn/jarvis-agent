import type { MouseEvent } from 'react';
import styles from './SectionNav.module.css';

export interface NavSection {
  id: string;
  label: string;
  /** A short figure beside the label, e.g. the token total. */
  hint?: string;
}

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A compact in-page nav: real `#id` links that scroll smoothly, or instantly under reduced motion. */
export function SectionNav({ sections }: { sections: NavSection[] }) {
  const jump = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView?.({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
    window.history.replaceState(null, '', `#${id}`);
  };
  return (
    <nav aria-label="Task sections" className={styles.nav}>
      <ul className={styles.list}>
        {sections.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`} className={styles.link} onClick={(e) => jump(e, section.id)}>
              {section.label}
              {section.hint ? <span className={styles.hint}>{section.hint}</span> : null}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
