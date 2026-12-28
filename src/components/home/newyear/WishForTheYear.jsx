import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, Copy } from 'lucide-react';
import { prefersReducedMotion } from '../../flower-gallery/useReveal.js';
import { RoseNumbers, drawNumber } from '../../occasion/roseNumber.js';
import { useNear } from '../../occasion/tributeKit.jsx';
import { celebrationYear } from './Fireworks.jsx';
import '../../../styles/wish-for-the-year.css';

// =====================================================
// A WISH FOR THE YEAR — New Year homepage, between the two best seller sections.
//
// Visitors choose what they are wishing someone. The old year lets go of its roses, new ones fly in
// from all over the section and form the year in the colour of that wish, on a polished table that
// mirrors it. The card in front turns over and has words for it, ready to be copied.
// The roses are the renders of the Anniversary page (public/anniversary, drawn by roseNumber.js).
// =====================================================

const ART = `${import.meta.env.BASE_URL}anniversary/`;
const COME = 2100; // milliseconds
const LEAVE = 1000;
const MIRROR = 110; // how far down the table the reflection reaches, in pixels

const WISHES = [
  { id: 'joy', name: 'Joy', colour: 'gold', line: 'May your year be full of good news, long dinners and loud laughter.', cta: 'Shop All Flowers', to: '/shop-all' },
  { id: 'love', name: 'Love', colour: 'red', line: 'Another year, and you are still my favourite part of it.', cta: 'Love & Romance Flowers', to: '/love-and-romance' },
  { id: 'peace', name: 'Peace', colour: 'silver', line: 'Wishing you a gentle year, with quiet mornings and kind company.', cta: 'White & Ivory Flowers', to: '/search?q=white' },
  { id: 'new', name: 'New beginnings', colour: 'blush', line: 'Here is to the first page. I cannot wait to see what you write on it.', cta: 'Pink & Blush Flowers', to: '/search?q=pink' },
];

const wordsFor = (wish, name) => (name ? `Dear ${name}, ${wish.line[0].toLowerCase()}${wish.line.slice(1)}` : wish.line);

export default function WishForTheYear() {
  const [section, near] = useNear('700px');
  const [chosen, setChosen] = useState(0);
  const [card, setCard] = useState({ turns: 0, sides: [0, 0] }); // the wish on each side; an even number of turns shows the first side
  const [name, setName] = useState('');
  const [copied, setCopied] = useState('');
  const spot = useRef(null);
  const canvas = useRef(null);
  const mirror = useRef(null);
  const show = useRef(null); // set while the canvas is alive: (colour) => void
  const id = useId();
  const year = celebrationYear();
  const wish = WISHES[chosen];
  const to = name.trim();

  useEffect(() => {
    if (!near) return undefined;
    const still = prefersReducedMotion();
    const paper = canvas.current;
    const glass = mirror.current;
    const pen = paper.getContext('2d');
    const back = glass.getContext('2d');
    const roses = new RoseNumbers(ART);
    let years = []; // { made, from, left } the last one is the wanted one
    let wanted = '';
    let place = null; // where the year stands
    let seen = false;
    let next = 0;
    let closed = false;

    const measure = () => {
      const all = section.current.getBoundingClientRect();
      const own = spot.current.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
      place = { x: own.left - all.left + own.width / 2, y: own.bottom - all.top, w: own.width, h: own.height, all, ratio };
      paper.width = Math.round(all.width * ratio);
      paper.height = Math.round(all.height * ratio);
      glass.width = Math.round(all.width);
      glass.height = MIRROR;
      glass.style.top = `${place.y}px`;
    };
    const draw = (now) => {
      next = 0;
      const { x, y, w, h, all, ratio } = place;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, all.width, all.height);
      let busy = false;
      for (const one of years) {
        const come = still ? 1 : Math.min(1, Math.max(0, (now - one.from) / COME));
        const go = one.left ? (still ? 1 : Math.min(1, (now - one.left) / LEAVE)) : 0;
        one.gone = go === 1;
        busy ||= come < 1 || (one.left && go < 1);
        const size = Math.min(h, w / one.made.width);
        // where the roses touch the table it is dark
        for (const middle of one.made.middles) {
          pen.save();
          pen.translate(x + middle * size, y - 2);
          pen.scale(1, 0.085);
          const dark = pen.createRadialGradient(0, 0, 0, 0, 0, size * 0.42);
          dark.addColorStop(0, `rgba(92, 52, 26, ${0.5 * come ** 3 * (1 - go)})`);
          dark.addColorStop(1, 'rgba(92, 52, 26, 0)');
          pen.fillStyle = dark;
          pen.fillRect(-size * 0.42, -size * 0.42, size * 0.84, size * 0.84);
          pen.restore();
        }
        drawNumber(pen, one.made, { x, y, h: size, come, go });
      }
      years = years.filter((one) => !one.gone);
      back.setTransform(1, 0, 0, -1, 0, MIRROR);
      back.clearRect(0, 0, glass.width, MIRROR);
      back.drawImage(paper, 0, (y - MIRROR) * ratio, paper.width, MIRROR * ratio, 0, 0, glass.width, MIRROR);
      if (busy) next = requestAnimationFrame(draw);
    };
    const wake = () => {
      if (!next && !closed && place) next = requestAnimationFrame(draw);
    };
    show.current = (colour) => {
      wanted = colour;
      roses
        .number(year, colour)
        .then((made) => {
          if (closed || !seen || wanted !== colour || years.some((one) => one.made.colour === colour && !one.left)) return;
          const now = performance.now();
          for (const one of years) one.left ||= now;
          years.push({ made: { ...made, colour }, from: now + (years.length ? 220 : 0), left: 0 });
          wake();
        })
        .catch(() => {}); // the card in front says the same
    };
    const ruler = new ResizeObserver(() => {
      if (!paper.isConnected) return; // the visitor has just left the page
      measure();
      wake();
    });
    ruler.observe(section.current);
    // the roses are fetched early, and come once the visitor can see them
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen = true;
        watcher.disconnect();
        show.current(wanted);
      },
      { threshold: 0.4 },
    );
    watcher.observe(spot.current);
    return () => {
      closed = true;
      show.current = null;
      cancelAnimationFrame(next);
      ruler.disconnect();
      watcher.disconnect();
    };
  }, [near, section, year]);

  useEffect(() => {
    if (near) show.current?.(wish.colour);
  }, [near, wish.colour]);

  useEffect(() => {
    if (!copied) return undefined;
    const soon = setTimeout(() => setCopied(''), 2600);
    return () => clearTimeout(soon);
  }, [copied]);

  const choose = (i) => {
    setChosen(i);
    setCopied('');
    setCard(({ turns, sides }) => ({ turns: turns + 1, sides: sides.map((side, n) => (n === (turns + 1) % 2 ? i : side)) }));
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Happy New Year! ${wordsFor(wish, to)}`);
      setCopied('Copied');
    } catch {
      setCopied('Please select the words on the card to copy them');
    }
  };
  // the light on the gold foil and the card follow the pointer
  const lean = (e) => {
    if (e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--wfy-x', ((e.clientX - box.left) / box.width - 0.5).toFixed(3));
    e.currentTarget.style.setProperty('--wfy-y', ((e.clientY - box.top) / box.height - 0.5).toFixed(3));
  };

  return (
    <section ref={section} className={`ltf wfy is-${wish.id}${near ? ' is-near' : ''}`} aria-labelledby={`${id}-title`} onPointerMove={lean}>
      <div className="wfy-room" aria-hidden="true" />
      <canvas ref={mirror} className="wfy-mirror" aria-hidden="true" />
      <canvas ref={canvas} className="wfy-roses" role="img" aria-label={`The year ${year} made of roses`} />
      <div className="home-container wfy-wrap">
        <div className="wfy-copy">
          <p className="wfy-kicker">Your first wish of the year</p>
          <h2 id={`${id}-title`} className="wfy-title">
            A Wish for {year}
          </h2>
          <p className="wfy-text">What are you wishing them? Choose, and the year blooms in its colour while the card finds the words.</p>
          <fieldset className="wfy-wishes">
            <legend className="ltf-sr-only">Your wish</legend>
            {WISHES.map((one, i) => (
              <label key={one.id} className={`wfy-wish is-${one.colour}`}>
                <input type="radio" name={`${id}-wish`} checked={chosen === i} onChange={() => choose(i)} />
                <span className="wfy-rose" aria-hidden="true" />
                <span>{one.name}</span>
              </label>
            ))}
          </fieldset>
          <div className="wfy-name">
            <label htmlFor={`${id}-name`}>Who is it for?</label>
            <input id={`${id}-name`} type="text" maxLength={18} autoComplete="off" placeholder="Their name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <p className="wfy-actions">
            <Link to={wish.to} className="wfy-btn">
              <span>{wish.cta}</span>
              <ChevronRight size={16} />
            </Link>
            <button type="button" className="wfy-btn is-ghost" onClick={copy}>
              {copied === 'Copied' ? <Check size={16} /> : <Copy size={16} />}
              <span>Copy the Card Message</span>
            </button>
          </p>
          <p className="wfy-said" role="status">
            {copied}
          </p>
        </div>

        <div className="wfy-scene">
          <div ref={spot} className="wfy-spot">
            <span className="wfy-table" aria-hidden="true" />
          </div>
          <div className="wfy-stand">
            <div className="wfy-card" style={{ '--wfy-turn': `${card.turns * 180}deg` }}>
              {card.sides.map((i, side) => {
                const facing = card.turns % 2 === side;
                return (
                  <div key={side} className={`wfy-side is-${WISHES[i].colour}${side ? ' is-back' : ''}`} aria-hidden={!facing} aria-live={facing ? 'polite' : undefined}>
                    <span className="wfy-rose" aria-hidden="true" />
                    <p className="wfy-happy">Happy New Year</p>
                    <p className="wfy-line">{wordsFor(WISHES[i], to)}</p>
                    <p className="wfy-with">With love</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
