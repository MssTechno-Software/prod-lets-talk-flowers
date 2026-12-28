import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { prefersReducedMotion } from '../flower-gallery/useReveal.js';
import { build, choose, fonts, paint, say } from './roseBoxModel.js';
import { playScene } from './scenePlayer.js';
import { useNear } from './tributeKit.jsx';
import '../../styles/rose-box.css';

// =====================================================
// ROSE BOX — "Say It With a Box of Roses", third section of the Corporate page (`roseBox` in occasionConfig).
//
// Visitors choose a message and their flowers, and see both on a 3D box of roses (roseBoxModel.js). It is a
// preview only: nothing is stored or sent. Without WebGL the card alone shows.
// =====================================================

export default function RoseBox({ copy }) {
  const choices = Object.entries(copy.flowers);
  const [message, setMessage] = useState(copy.messages[0]);
  const [flowers, setFlowers] = useState(choices[0][0]);
  const [still] = useState(prefersReducedMotion);
  const [bare, setBare] = useState(false); // no WebGL
  const [section, near] = useNear('600px');
  const host = useRef(null);
  const player = useRef(null);
  const id = useId();
  const wanted = useRef(null);
  wanted.current = { message, flowers };
  const chosen = copy.flowers[flowers];

  useEffect(() => {
    if (!near || bare) return undefined;
    const box = host.current;
    const letters = document.fonts
      ? Promise.race([Promise.all(fonts.map((font) => document.fonts.load(font, 'Thank You'))), new Promise((done) => setTimeout(done, 1500))]).catch(() => {})
      : Promise.resolve();
    const scene = playScene(box, {
      still,
      build: async (element) => {
        await letters; // the label is written in the site's own fonts
        const things = await build(element, wanted.current.flowers);
        say(things, wanted.current.message, 0);
        return things;
      },
      paint: (things, now) => paint(things, now, still),
      onReady: () => box.classList.add('is-on'),
      onBare: () => setBare(true),
    });
    player.current = scene;
    return () => {
      player.current = null;
      scene.close();
    };
  }, [near, bare, still]);

  useEffect(() => {
    const scene = player.current;
    if (!scene?.things) return; // it begins with the latest choice
    say(scene.things, message, scene.seconds);
    choose(scene.things, flowers, scene.seconds, still);
    scene.draw();
  }, [message, flowers, still]);

  return (
    <section ref={section} className={`rsb is-${flowers}`} aria-labelledby={`${id}-title`}>
      <div className="rsb-wrap">
        <div className="rsb-stage">
          <span className="rsb-ring" aria-hidden="true" />
          {bare ? (
            <p className="rsb-label">
              <span>{message}</span>
            </p>
          ) : (
            <div ref={host} className="rsb-scene" role="img" aria-label={`A round box of ${chosen.name.toLowerCase()} roses with a card that says “${message}”`} />
          )}
        </div>
        <div className="rsb-copy">
          <p className="ocx-kicker is-left">{copy.kicker}</p>
          <h2 id={`${id}-title`} className="ocx-h2">
            {copy.title}
          </h2>
          <p className="ocx-sub">{copy.text}</p>
          <div className="rsb-field" id={`${id}-message`}>
            On the card
          </div>
          <div className="rsb-chips" role="group" aria-labelledby={`${id}-message`}>
            {copy.messages.map((one) => (
              <button key={one} type="button" onClick={() => setMessage(one)} aria-pressed={message === one}>
                {one}
              </button>
            ))}
          </div>
          <div className="rsb-field" id={`${id}-flowers`}>
            Your flowers
          </div>
          <div className="rsb-swatches" role="group" aria-labelledby={`${id}-flowers`}>
            {choices.map(([key, one]) => (
              <button key={key} type="button" className={`is-${key}`} onClick={() => setFlowers(key)} aria-pressed={flowers === key}>
                <i aria-hidden="true" />
                {one.name}
              </button>
            ))}
          </div>
          <p className="rsb-hint" aria-live="polite">
            {chosen.text}
          </p>
          <p className="rsb-actions">
            <Link to={chosen.to} className="ocx-btn is-primary">
              <span>{chosen.cta}</span>
              <ChevronRight size={16} />
            </Link>
            <Link to={copy.secondary.to} className="ocx-btn is-ghost">
              {copy.secondary.label}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
