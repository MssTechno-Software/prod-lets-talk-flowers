// =====================================================
// OFF SCREEN REST — the New Year homepage has hundreds of small endless CSS animations (glitter, sequins,
// shimmers). This lets the ones in sections nobody can see stand still, so the 3D scenes run smoothly.
// They carry on just before their section comes into view, so visitors never notice.
// =====================================================

const endless = (animation) => animation.effect?.getTiming().iterations === Infinity;

/** Watches the sections of `page`; returns a function that ends it and lets everything run again. */
export function restOffScreen(page) {
  if (!page || !page.getAnimations || typeof IntersectionObserver === 'undefined') return () => {};
  const away = new Set();
  const resting = new Map(); // section → its animations that stand still
  let planned = 0;

  const rest = (section) => {
    const still = resting.get(section) ?? new Set();
    for (const animation of section.getAnimations({ subtree: true })) {
      if (animation.playState !== 'running' || !endless(animation)) continue;
      animation.pause();
      still.add(animation);
    }
    resting.set(section, still);
  };
  const run = (section) => {
    for (const animation of resting.get(section) ?? []) if (animation.playState === 'paused') animation.play();
    resting.delete(section);
  };

  const sections = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          away.delete(target);
          run(target);
        } else {
          away.add(target);
          rest(target);
        }
      }
    },
    { rootMargin: '300px 0px' },
  );
  const watch = () => {
    for (const section of page.children) sections.observe(section);
  };
  // something in a section out of view has just begun to move, for example when its products arrived
  const begun = ({ target }) => {
    if (planned) return;
    for (const section of away) {
      if (!section.contains(target)) continue;
      planned = setTimeout(() => {
        planned = 0;
        away.forEach(rest);
      }, 250);
      return;
    }
  };

  watch();
  const arrivals = new MutationObserver(watch);
  arrivals.observe(page, { childList: true });
  page.addEventListener('animationstart', begun);
  return () => {
    clearTimeout(planned);
    sections.disconnect();
    arrivals.disconnect();
    page.removeEventListener('animationstart', begun);
    [...resting.keys()].forEach(run);
  };
}
