'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * The two motion primitives the whole page is built from.
 *
 * Both are deliberately cheap: one IntersectionObserver per revealed block and
 * one rAF loop per number, each of which stops permanently once it has fired.
 * Nothing animates on scroll continuously — a page that reacts to every pixel
 * of scroll feels frantic, which is the opposite of the register asked for.
 *
 * Both no-op under prefers-reduced-motion, and both are inert in print.
 */

const prefersReduced = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * FAIL OPEN — the most important line in this file.
 *
 * The reveal effect works by hiding content in CSS and letting JS bring it
 * back. That is fine until the thing that brings it back does not run: some
 * embedded browsers and in-app webviews create an IntersectionObserver
 * happily and then never deliver a single entry. Verified in the preview pane
 * on 4 Aug 2026 — a fresh observer on a fully visible element stayed silent.
 * The result is a completely blank document.
 *
 * So every observer here is backed by a timer. If nothing has been reported by
 * the time it expires, the content is shown regardless. The animation is a
 * courtesy; the content is not. A reader on a hostile browser loses the
 * entrance and keeps the page.
 */
const FAILSAFE_MS = 1400;

/** Adds `.in` once the element has scrolled into view, then stops observing. */
export function Reveal({
  children,
  className = '',
  stagger = false,
  as: Tag = 'div',
  id,
}: {
  children: ReactNode;
  className?: string;
  stagger?: boolean;
  as?: 'div' | 'section' | 'header' | 'li';
  id?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReduced() || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }

    const failsafe = window.setTimeout(() => setShown(true), FAILSAFE_MS);

    // threshold 0 rather than a fraction: a block taller than the viewport can
    // never reach a 12% ratio, so tall acts would never have fired.
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setShown(true);
            obs.disconnect(); // fire once — never re-animate on scroll back
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0 },
    );
    obs.observe(el);
    return () => {
      window.clearTimeout(failsafe);
      obs.disconnect();
    };
  }, []);

  const base = stagger ? 'reveal-stagger' : 'reveal';
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tag ref={ref as any} id={id} className={`${base} ${shown ? 'in' : ''} ${className}`}>
      {children}
    </Tag>
  );
}

/**
 * A number that counts up the first time it is seen, then simply tracks its
 * value. The eased ramp matters: a linear count reads like a slot machine,
 * an eased one reads like a figure settling.
 */
export function CountUp({
  value,
  format = (v) => Math.round(v).toLocaleString('en-US'),
  duration = 1100,
  className = '',
}: {
  value: number;
  format?: (v: number) => string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState(0);
  const started = useRef(false);
  const from = useRef(0);

  // Re-run whenever the target changes (toggles, metric switches) so the number
  // travels to its new home rather than jumping.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReduced()) {
      setDisplay(value);
      return;
    }

    let raf = 0;
    let settle = 0;
    const run = () => {
      const start = performance.now();
      const a = from.current;
      const b = value;
      const tick = (now: number) => {
        const t = Math.min((now - start) / duration, 1);
        // easeOutExpo — fast arrival, long settle
        const e = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        setDisplay(a + (b - a) * e);
        if (t < 1) raf = requestAnimationFrame(tick);
        else from.current = b;
      };
      raf = requestAnimationFrame(tick);

      // rAF only ticks while the page is producing frames. A background tab, a
      // minimised window or a pane that is not on screen stops it dead — and a
      // half-finished count is worse than none, because the figure on screen is
      // then simply the wrong number. This guarantees arrival either way.
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        cancelAnimationFrame(raf);
        from.current = b;
        setDisplay(b);
      }, duration + 120);
    };

    if (started.current || typeof IntersectionObserver === 'undefined') {
      started.current = true;
      run();
      return () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(settle);
      };
    }

    // Without this, a browser that never reports intersection leaves every
    // figure on the page reading zero — worse than no animation at all.
    const failsafe = window.setTimeout(() => {
      if (started.current) return;
      started.current = true;
      from.current = value;
      setDisplay(value);
    }, FAILSAFE_MS);

    const obs = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting && !started.current) {
            started.current = true;
            run();
            obs.disconnect();
          }
        }
      },
      { threshold: 0 },
    );
    obs.observe(el);
    return () => {
      window.clearTimeout(failsafe);
      window.clearTimeout(settle);
      obs.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className={`tnum ${className}`}>
      {format(display)}
    </span>
  );
}

/** Thin scroll-progress hairline in the brand gold. */
export function ScrollProgress() {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setPct(max > 0 ? (h.scrollTop / max) * 100 : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div className="no-print fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent">
      <div className="h-full bg-[#B8873B] transition-[width] duration-150" style={{ width: `${pct}%` }} />
    </div>
  );
}
