// Renders a flower's ordered content blocks (see data/flower-gallery/flowers.js).

const SWATCHES = {
  red: '#b3202a',
  white: '#f6f3ea',
  pink: '#e9a0b4',
  yellow: '#f1cf52',
  orange: '#ec8a3d',
  peach: '#f2b58f',
  lavender: '#b9a2c8',
  blue: '#8fa8cf',
  purple: '#7d4f9e',
  green: '#a8b86a',
  black: '#262626',
  burgundy: '#4a1420',
};

/** Swatch for a colour name; "Pink & Purple" or "Dark Burgundy / Black" become a soft blend. */
function swatchFor(name) {
  const tones = name
    .toLowerCase()
    .split(/&|\//)
    .map((part) => Object.keys(SWATCHES).find((k) => part.includes(k)))
    .filter(Boolean)
    .map((k) => SWATCHES[k]);
  if (tones.length === 0) return '#e9e2d6';
  return tones.length === 1 ? tones[0] : `linear-gradient(135deg, ${tones.join(', ')})`;
}

function Block({ block }) {
  switch (block.type) {
    case 'meaning':
      return (
        <p className="fg-meaning">
          <strong>Meaning:</strong> {block.text}
        </p>
      );
    case 'p':
      return <p className="fg-para">{block.text}</p>;
    case 'callout':
      return (
        <div className="fg-callout">
          {block.title && <h3 className="fg-mini-title">{block.title}</h3>}
          <p>{block.text}</p>
        </div>
      );
    case 'stat':
      return (
        <div className="fg-stat">
          <div className="fg-stat-figure">
            <span className="fg-stat-value">{block.value}</span>
            <span className="fg-stat-label">{block.label}</span>
          </div>
          <p>{block.text}</p>
        </div>
      );
    case 'colors':
      return (
        <div className="fg-block">
          {block.title && <h3 className="fg-mini-title">{block.title}</h3>}
          <ul className="fg-colours">
            {block.items.map((c) => (
              <li key={c.name}>
                <span className="fg-swatch" style={{ background: swatchFor(c.name) }} aria-hidden="true" />
                <span>
                  <strong>{c.name}</strong>
                  <span>{c.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      );
    case 'cards':
      return (
        <div className="fg-block">
          {block.title && <h3 className="fg-mini-title">{block.title}</h3>}
          <ul className="fg-cards">
            {block.items.map((c) => (
              <li key={c.title}>
                <strong>{c.title}</strong>
                {c.latin && <em>({c.latin})</em>}
                {c.text && <span>{c.text}</span>}
              </li>
            ))}
          </ul>
        </div>
      );
    default:
      return null;
  }
}

export function ContentBlocks({ blocks }) {
  return blocks.map((block, i) => (
    <div key={i} className="fg-stagger" style={{ '--d': `${Math.min(220 + i * 70, 640)}ms` }}>
      <Block block={block} />
    </div>
  ));
}
