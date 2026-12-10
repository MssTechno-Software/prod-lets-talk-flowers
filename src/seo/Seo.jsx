import { useEffect } from 'react';
import { headTags } from './core.js';

/**
 * Keeps the page's search / social metadata in <head> in step with the page being shown:
 * meta description, canonical URL, robots directive, Open Graph / X card tags and JSON-LD.
 *
 * Renders nothing (no markup in the page body) and never touches <title> — PageTitle still sets
 * that. The first HTML a URL is served with already carries the same tags (server/seoPage.js); this
 * updates them as shoppers move between pages without a reload. Tags are found by their data-seo
 * key and updated in place; keys the new page doesn't use are removed.
 *
 * @param {{ meta: import('./core.js').PageMeta | null }} props  null = leave the head as it is
 *   (e.g. while the page's data is still loading).
 */
export function Seo({ meta }) {
  const signature = meta ? JSON.stringify(headTags(meta)) : '';
  useEffect(() => {
    if (!signature) return;
    const tags = JSON.parse(signature);
    const head = document.head;
    const keep = new Set();
    for (const t of tags) {
      keep.add(t.key);
      let el = head.querySelector(`[data-seo="${CSS.escape(t.key)}"]`);
      if (!el || el.tagName.toLowerCase() !== t.tag) {
        el?.remove();
        el = document.createElement(t.tag);
        el.setAttribute('data-seo', t.key);
        head.appendChild(el);
      }
      for (const [name, value] of Object.entries(t.attrs)) {
        if (el.getAttribute(name) !== value) el.setAttribute(name, value);
      }
      if (t.text != null && el.textContent !== t.text) el.textContent = t.text;
    }
    head.querySelectorAll('[data-seo]').forEach((el) => {
      if (!keep.has(el.getAttribute('data-seo'))) el.remove();
    });
  }, [signature]);
  return null;
}
