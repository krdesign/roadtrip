// Locandina generata: le immagini remote non si caricano nell'artefatto,
// quindi ogni titolo riceve un manifesto grafico ricavato dal suo ID IMDb.
const INKS = [
  ['#c8102e', '#ffd6dc'], ['#0f6b6f', '#bfe9e6'], ['#2340c4', '#cdd6ff'],
  ['#e8a10b', '#3b2400'], ['#1d1a22', '#f3c6d2'], ['#7a2b8f', '#f0d4f7'],
];

function seed(str) {
  let s = 7;
  for (const ch of str) s = (s * 31 + ch.charCodeAt(0)) % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function Poster({ id, title, year, type, size = 'card' }) {
  const rnd = seed(id || title || 'x');
  const [bg, fg] = INKS[Math.floor(rnd() * INKS.length)];
  const motif = Math.floor(rnd() * 3);
  const cx = 30 + rnd() * 40;
  const shapes = [];
  if (motif === 0) {
    for (let i = 5; i > 0; i--) shapes.push(<circle key={i} cx={cx} cy="52" r={i * 9} fill={i % 2 ? fg : bg} opacity={0.25 + i * 0.12} />);
  } else if (motif === 1) {
    for (let i = 0; i < 9; i++) shapes.push(<rect key={i} x={-20 + i * 16} y="-10" width="7" height="160" fill={fg} opacity={0.15 + (i % 3) * 0.2} transform={`rotate(${18 + rnd() * 6} 50 70)`} />);
  } else {
    shapes.push(<path key="m" d={`M-5 100 L${cx} ${18 + rnd() * 20} L105 100 Z`} fill={fg} opacity=".85" />);
    shapes.push(<path key="s" d={`M${cx} ${38} L105 100 L${cx + 10} 100 Z`} fill={bg} opacity=".35" />);
    shapes.push(<circle key="c" cx={100 - cx / 2} cy="24" r="9" fill={fg} />);
  }
  return (
    <figure className={`poster ${size}`} style={{ '--p': bg, '--q': fg }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="100" height="100" fill={bg} />
        {shapes}
      </svg>
      <figcaption>
        <strong>{title}</strong>
        <span>{year}{type === 'series' ? ' · serie' : type === 'episode' ? ' · episodio' : ''}</span>
      </figcaption>
    </figure>
  );
}
