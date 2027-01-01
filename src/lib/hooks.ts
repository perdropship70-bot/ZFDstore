import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export function useReveal<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>('.reveal'));
    if (el.matches('.reveal, .reveal-card')) items.unshift(el);
    if (items.length === 0) return;

    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver === 'undefined'
    ) {
      items.forEach((item) => item.classList.remove('reveal', 'reveal-card', 'reveal-pending', 'is-visible'));
      return;
    }

    items.forEach((item) => item.classList.add('reveal-pending'));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => items.indexOf(a.target as HTMLElement) - items.indexOf(b.target as HTMLElement));

        visible.forEach((entry, index) => {
          const item = entry.target as HTMLElement;
          const isCard = item.classList.contains('reveal-card');
          const existingDelay = item.style.getPropertyValue('--reveal-delay');
          item.classList.remove('reveal', 'reveal-card', 'reveal-pending', 'is-visible');
          item.classList.add(isCard ? 'anim-card-enter' : 'anim-entry');
          item.style.setProperty(
            '--entry-delay',
            existingDelay || `${Math.min(index * 90, 450)}ms`
          );
          observer.unobserve(item);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );

    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return ref;
}

export function useCountdown(target: number) {
  const [left, setLeft] = useState(() => Math.max(0, target - Date.now()));

  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, target - Date.now())), 1000);
    return () => clearInterval(t);
  }, [target]);

  const s = Math.floor(left / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

export function flyToCart(fromEl: HTMLElement | null, cartEl: HTMLElement | null) {
  if (!fromEl || !cartEl) return;
  const from = fromEl.getBoundingClientRect();
  const to = cartEl.getBoundingClientRect();
  const dot = document.createElement('div');
  dot.className = 'fly-dot';
  dot.style.left = `${from.left + from.width / 2 - 9}px`;
  dot.style.top = `${from.top + from.height / 2 - 9}px`;
  document.body.appendChild(dot);
  requestAnimationFrame(() => {
    dot.style.transform = `translate(${to.left + to.width / 2 - (from.left + from.width / 2)}px, ${
      to.top + to.height / 2 - (from.top + from.height / 2)
    }px) scale(0.4)`;
    dot.style.opacity = '0';
  });
  setTimeout(() => dot.remove(), 750);
}
