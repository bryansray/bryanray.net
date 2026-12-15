// Seasonal string of twinkling Christmas lights draped along the bottom edge
// of the sticky header (December 1 through January 7 when set to "auto").
(() => {
  const root = document.querySelector('.header-lights');
  if (!root) return;

  const mode = root.dataset.lights;
  const now = new Date();
  const month = now.getMonth(); // 0 = Jan, 11 = Dec
  const day = now.getDate();    // 1..31
  const inSeason = month === 11 || (month === 0 && day <= 7);

  if (mode !== 'on' && !inSeason) {
    root.remove();
    return;
  }

  const header = document.querySelector('.site-header');
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const COLORS = ['red', 'green', 'gold', 'blue', 'warm'];

  const el = (tag, attrs = {}) => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    return node;
  };

  let lastWidth = 0;

  const render = () => {
    const width = window.innerWidth;
    const headerBottom = header ? Math.round(header.getBoundingClientRect().bottom) : 79;
    root.style.top = `${Math.max(0, headerBottom - 1)}px`;

    // Skip rebuilding SVG if viewport width hasn't meaningfully changed.
    if (Math.abs(width - lastWidth) < 24 && root.firstChild) return;
    lastWidth = width;

    const svg = el('svg', {
      viewBox: `0 0 ${width} 36`,
      preserveAspectRatio: 'none',
      focusable: 'false',
    });

    const defs = el('defs');
    for (const color of COLORS) {
      const grad = el('radialGradient', {
        id: `light-glow-${color}`,
        cx: '50%',
        cy: '50%',
        r: '50%',
      });
      grad.appendChild(el('stop', { offset: '0%', style: `stop-color:var(--light-${color})`, 'stop-opacity': '0.9' }));
      grad.appendChild(el('stop', { offset: '45%', style: `stop-color:var(--light-${color})`, 'stop-opacity': '0.32' }));
      grad.appendChild(el('stop', { offset: '100%', style: `stop-color:var(--light-${color})`, 'stop-opacity': '0' }));
      defs.appendChild(grad);
    }
    svg.appendChild(defs);

    const swagCount = Math.max(2, Math.round(width / 220));
    const swagWidth = width / swagCount;
    const bulbsPerSwag = Math.max(3, Math.round(swagWidth / 48));
    const controlY = 15; // Midpoint sag = 8px below the header border.

    // Build draped wire path across all swags.
    let pathD = 'M 0 1';
    for (let s = 0; s < swagCount; s++) {
      const x0 = s * swagWidth;
      const cx = x0 + swagWidth * 0.5;
      const x1 = x0 + swagWidth;
      pathD += ` Q ${cx.toFixed(1)} ${controlY} ${x1.toFixed(1)} 1`;
    }
    svg.appendChild(el('path', { class: 'light-wire', d: pathD }));

    const bulbsGroup = el('g');
    let prevColor = '';

    for (let s = 0; s < swagCount; s++) {
      const x0 = s * swagWidth;
      for (let k = 0; k < bulbsPerSwag; k++) {
        const t = (k + 0.5) / bulbsPerSwag;
        const x = x0 + t * swagWidth;
        const y = 1 + 2 * t * (1 - t) * (controlY - 1);
        const slope = (2 * (1 - 2 * t) * (controlY - 1)) / swagWidth;
        const angleDeg = (Math.atan(slope) * 180) / Math.PI * 0.45;

        // Pick a random holiday color without repeating the immediate neighbor.
        let color = COLORS[Math.floor(Math.random() * COLORS.length)];
        if (color === prevColor) {
          color = COLORS[(COLORS.indexOf(color) + 1 + Math.floor(Math.random() * (COLORS.length - 1))) % COLORS.length];
        }
        prevColor = color;

        const dur = (2.6 + Math.random() * 3.0).toFixed(2);
        const delay = (-Math.random() * 6.0).toFixed(2);
        const minOpacity = (0.28 + Math.random() * 0.22).toFixed(2);

        const g = el('g', {
          class: `light-bulb light-bulb--${color}`,
          transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`,
          style: `--twinkle-dur:${dur}s;--twinkle-delay:${delay}s;--twinkle-min:${minOpacity};`,
        });

        g.appendChild(el('circle', {
          class: 'light-glow',
          cx: '0',
          cy: '9.5',
          r: '13',
          fill: `url(#light-glow-${color})`,
        }));
        g.appendChild(el('rect', {
          class: 'light-socket',
          x: '-2.2',
          y: '-1',
          width: '4.4',
          height: '4.2',
          rx: '1.1',
        }));
        g.appendChild(el('path', {
          class: 'light-glass',
          d: 'M -2.2 3 C -3.8 5.2, -4 9.2, -2.5 11.8 C -1.4 13.6, 1.4 13.6, 2.5 11.8 C 4 9.2, 3.8 5.2, 2.2 3 Z',
        }));
        g.appendChild(el('ellipse', {
          class: 'light-glint',
          cx: '-1.1',
          cy: '7.2',
          rx: '0.8',
          ry: '1.8',
          transform: 'rotate(-10 -1.1 7.2)',
        }));

        bulbsGroup.appendChild(g);
      }
    }

    svg.appendChild(bulbsGroup);
    root.replaceChildren(svg);
  };

  render();
  window.addEventListener('resize', render, { passive: true });
})();
