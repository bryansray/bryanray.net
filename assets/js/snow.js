// Seasonal snowfall falling from the bottom edge of the sticky header,
// with soft bottom-edge accumulation and scroll/click bounce physics.
(() => {
  const canvas = document.querySelector('.header-snow');
  if (!canvas) return;

  const mode = canvas.dataset.snow;
  const month = new Date().getMonth(); // 0 = Jan, 11 = Dec
  if (mode !== 'on' && month !== 11 && month !== 0) {
    canvas.remove();
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const header = document.querySelector('.site-header');
  const COL_STEP = 8;
  const MAX_DRIFT = 34;
  const GRAVITY = 420;
  const MAX_PUFFS = 90;
  const DEPOSIT_KERNEL = [0.12, 0.24, 0.28, 0.24, 0.12];

  let width = 0;
  let height = 0;
  let headerBottom = 0;
  let dpr = 1;
  let flakes = [];
  let puffs = [];
  let cols = 0;
  let bankH = new Float32Array(0);
  let bankDisp = new Float32Array(0);
  let bankVel = new Float32Array(0);
  let rafId = 0;
  let lastTime = 0;
  let lastScrollY = window.scrollY;

  const makeFlake = (randomY) => {
    const depth = Math.random(); // 0 = distant/small, 1 = near/larger
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * Math.max(1, height - 16) : -Math.random() * 20,
      vx: 0,
      vy: 0,
      r: 1.1 + depth * 2.3,
      speed: 22 + depth * 36,
      drift: (Math.random() - 0.5) * 14,
      swayAmp: 8 + Math.random() * 18,
      swayFreq: 0.4 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.28 + depth * 0.52,
    };
  };

  const colForX = (x) => {
    if (cols <= 1) return 0;
    return Math.max(0, Math.min(cols - 1, Math.round(x / COL_STEP)));
  };

  const surfaceHeightAt = (x) => {
    if (cols === 0) return 0;
    const pos = Math.max(0, Math.min(cols - 1, x / COL_STEP));
    const i = Math.floor(pos);
    const j = Math.min(cols - 1, i + 1);
    const t = pos - i;
    const h = bankH[i] * (1 - t) + bankH[j] * t;
    const d = bankDisp[i] * (1 - t) + bankDisp[j] * t;
    return Math.max(0, h + d);
  };

  const deposit = (x, amount) => {
    const center = colForX(x);
    for (let k = -2; k <= 2; k++) {
      const idx = center + k;
      if (idx < 0 || idx >= cols) continue;
      bankH[idx] = Math.min(MAX_DRIFT, bankH[idx] + amount * DEPOSIT_KERNEL[k + 2]);
    }
    if (center >= 0 && center < cols) {
      bankVel[center] = Math.max(-60, bankVel[center] - amount * 3.5);
    }
  };

  const spawnPuff = (x, boost = 1) => {
    if (puffs.length >= MAX_PUFFS) return;
    const c = colForX(x);
    const h = bankH[c] || 0;
    if (h < 1.5) return;

    const r = 1.1 + Math.random() * 2.1;
    // Borrow a tiny amount of height from the drift when kicked up.
    bankH[c] = Math.max(1.5, bankH[c] - r * 0.14);

    puffs.push({
      x: Math.max(2, Math.min(width - 2, x)),
      y: height - Math.max(2, h + bankDisp[c]) - r,
      vx: (Math.random() - 0.5) * 95 * boost,
      vy: -(70 + Math.random() * 115) * boost,
      r,
      alpha: 0.45 + Math.random() * 0.45,
      bounced: false,
    });
  };

  const initBank = (newCols) => {
    const nextH = new Float32Array(newCols);
    const nextDisp = new Float32Array(newCols);
    const nextVel = new Float32Array(newCols);

    if (cols > 0) {
      // Resample existing accumulated snowbank on resize.
      for (let i = 0; i < newCols; i++) {
        const src = (i / Math.max(1, newCols - 1)) * (cols - 1);
        const lo = Math.floor(src);
        const hi = Math.min(cols - 1, lo + 1);
        const t = src - lo;
        nextH[i] = bankH[lo] * (1 - t) + bankH[hi] * t;
      }
    } else {
      // Seed a subtle initial dusting so the drift responds right away and grows naturally.
      for (let i = 0; i < newCols; i++) {
        const wave = Math.sin(i * 0.13) * 1.3 + Math.cos(i * 0.05) * 1.1;
        nextH[i] = Math.max(2, 4.2 + wave);
      }
    }

    cols = newCols;
    bankH = nextH;
    bankDisp = nextDisp;
    bankVel = nextVel;
  };

  const resize = () => {
    headerBottom = header ? Math.round(header.getBoundingClientRect().bottom) : 0;
    width = window.innerWidth;
    height = Math.max(0, window.innerHeight - headerBottom);
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.style.top = `${headerBottom}px`;
    canvas.style.height = `${height}px`;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    initBank(Math.max(2, Math.ceil(width / COL_STEP) + 1));

    const targetCount = Math.max(24, Math.min(72, Math.round(width / 20)));
    if (flakes.length === 0) {
      flakes = Array.from({ length: targetCount }, () => makeFlake(true));
    } else if (flakes.length < targetCount) {
      while (flakes.length < targetCount) flakes.push(makeFlake(true));
    } else if (flakes.length > targetCount) {
      flakes.length = targetCount;
    }
  };

  const stepBank = (dt) => {
    // Substep spring physics for unconditional stability.
    const steps = dt > 0.02 ? 2 : 1;
    const hdt = dt / steps;
    const stiffness = 92;
    const damping = 7.2;
    const coupling = 34;

    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < cols; i++) {
        const left = i > 0 ? bankDisp[i - 1] : bankDisp[i];
        const right = i < cols - 1 ? bankDisp[i + 1] : bankDisp[i];
        const acc = -stiffness * bankDisp[i] + coupling * (left + right - 2 * bankDisp[i]) - damping * bankVel[i];
        bankVel[i] += acc * hdt;
      }
      for (let i = 0; i < cols; i++) {
        bankDisp[i] = Math.max(-12, Math.min(20, bankDisp[i] + bankVel[i] * hdt));
      }
    }

    // Gentle slump / diffusion so snowdrifts stay softly rounded rather than spiky.
    for (let i = 0; i < cols - 1; i++) {
      const diff = bankH[i] - bankH[i + 1];
      if (Math.abs(diff) > 1.1) {
        const flow = diff * 0.06;
        bankH[i] -= flow;
        bankH[i + 1] += flow;
      }
    }
  };

  const drawBank = (isDark) => {
    if (cols < 2) return;

    let maxH = 0;
    for (let i = 0; i < cols; i++) {
      const total = bankH[i] + bankDisp[i];
      if (total > maxH) maxH = total;
    }
    if (maxH < 0.5) return;

    const topY = Math.max(0, height - maxH - 4);
    const grad = ctx.createLinearGradient(0, topY, 0, height);
    if (isDark) {
      grad.addColorStop(0, 'rgba(232, 241, 255, 0.88)');
      grad.addColorStop(1, 'rgba(186, 206, 232, 0.72)');
    } else {
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
      grad.addColorStop(1, 'rgba(212, 227, 243, 0.88)');
    }

    ctx.beginPath();
    const y0 = height - Math.max(0, bankH[0] + bankDisp[0]);
    ctx.moveTo(0, height);
    ctx.lineTo(0, y0);

    for (let i = 0; i < cols - 1; i++) {
      const x1 = i * COL_STEP;
      const y1 = height - Math.max(0, bankH[i] + bankDisp[i]);
      const x2 = (i + 1) * COL_STEP;
      const y2 = height - Math.max(0, bankH[i + 1] + bankDisp[i + 1]);
      ctx.quadraticCurveTo(x1, y1, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
    }

    const lastY = height - Math.max(0, bankH[cols - 1] + bankDisp[cols - 1]);
    ctx.lineTo(width, lastY);
    ctx.lineTo(width, height);
    ctx.closePath();

    ctx.fillStyle = grad;
    ctx.fill();

    // Soft top contour so the drift stays crisp on both warm paper and dark navy.
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let i = 0; i < cols - 1; i++) {
      const x1 = i * COL_STEP;
      const y1 = height - Math.max(0, bankH[i] + bankDisp[i]);
      const x2 = (i + 1) * COL_STEP;
      const y2 = height - Math.max(0, bankH[i + 1] + bankDisp[i + 1]);
      ctx.quadraticCurveTo(x1, y1, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
    }
    ctx.lineTo(width, lastY);
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.45)' : 'rgba(110, 146, 186, 0.38)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
  };

  const draw = (now) => {
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
    lastTime = now;

    ctx.clearRect(0, 0, width, height);
    stepBank(dt);

    const isDark = document.documentElement.dataset.theme === 'dark';
    const color = isDark ? '232, 241, 255' : '110, 146, 186';
    const time = now / 1000;

    // Falling snowflakes
    for (const f of flakes) {
      f.vx *= Math.pow(0.08, dt);
      f.vy *= Math.pow(0.08, dt);
      f.y += (f.speed + f.vy) * dt;
      f.x += (f.drift + f.vx + Math.sin(time * f.swayFreq + f.phase) * f.swayAmp) * dt;

      if (f.x < -10) f.x = width + 10;
      else if (f.x > width + 10) f.x = -10;

      const groundY = height - surfaceHeightAt(f.x);
      if (f.y + f.r >= groundY) {
        deposit(f.x, f.r * 0.6);
        f.y = -f.r - Math.random() * 14;
        f.x = Math.random() * width;
        f.vx = 0;
        f.vy = 0;
        continue;
      }

      // Softly emerge from the bottom edge of the header.
      const topFade = Math.min(1, Math.max(0, f.y / 28));
      const a = f.alpha * topFade;
      if (a <= 0.01) continue;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${color}, ${a.toFixed(3)})`;
      ctx.fill();
    }

    // Kicked-up / bouncing snow particles
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.vy += GRAVITY * dt;
      p.vx *= Math.pow(0.45, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const groundY = height - surfaceHeightAt(p.x);
      if (p.y + p.r >= groundY && p.vy > 0) {
        if (!p.bounced && p.vy > 85) {
          p.y = groundY - p.r;
          p.vy = -p.vy * 0.32;
          p.vx *= 0.65;
          p.bounced = true;
        } else {
          deposit(p.x, p.r * 0.25);
          puffs.splice(i, 1);
          continue;
        }
      }

      if (p.x < -20 || p.x > width + 20 || p.y > height + 20) {
        puffs.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${color}, ${p.alpha.toFixed(3)})`;
      ctx.fill();
    }

    drawBank(isDark);
    rafId = requestAnimationFrame(draw);
  };

  // Jostle and bounce the snowbank on scroll.
  const onScroll = () => {
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    if (!dy || cols === 0) return;

    const strength = Math.min(Math.abs(dy), 120);
    const phase = performance.now() * 0.012;
    const dir = Math.sign(dy);

    for (let i = 0; i < cols; i++) {
      const wave = 0.55 + 0.45 * Math.sin(i * 0.28 + phase);
      bankVel[i] = Math.min(180, bankVel[i] + strength * 0.85 * wave);
    }

    const burst = Math.min(7, Math.max(1, Math.round(strength / 20)));
    for (let i = 0; i < burst; i++) {
      spawnPuff(Math.random() * width, 0.7 + (strength / 120) * 0.5);
    }

    // Subtle gust on falling flakes so the scene reacts cohesively.
    const gust = Math.min(40, strength * 0.35) * -dir;
    for (const f of flakes) {
      f.vy += gust * (0.4 + Math.random() * 0.4);
    }
  };

  // Localized ripple and puff of snow on click.
  const onClick = (event) => {
    if (cols === 0) return;
    const cx = event.clientX;
    const cy = event.clientY - headerBottom;

    for (let i = 0; i < cols; i++) {
      const dx = i * COL_STEP - cx;
      const distSq = dx * dx;
      if (distSq > 220 * 220) continue;
      const falloff = Math.exp(-distSq / (2 * 68 * 68));
      bankVel[i] = Math.min(220, bankVel[i] + 150 * falloff);
    }

    const puffCount = cy > height - 120 ? 12 : 8;
    for (let i = 0; i < puffCount; i++) {
      const spreadX = cx + (Math.random() - 0.5) * 110;
      spawnPuff(spreadX, 0.95 + Math.random() * 0.35);
    }

    // Gently scatter nearby falling flakes outward from the click point.
    if (cy > 0) {
      for (const f of flakes) {
        const dx = f.x - cx;
        const dy = f.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 120) {
          const push = (1 - dist / 120) * 110;
          f.vx += (dx / dist) * push;
          f.vy += (dy / dist) * push - 25;
        }
      }
    }
  };

  const start = () => {
    if (rafId || document.hidden || reducedMotion.matches) return;
    lastTime = 0;
    rafId = requestAnimationFrame(draw);
  };

  const stop = () => {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  };

  resize();
  start();

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('click', onClick, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  reducedMotion.addEventListener?.('change', (e) => {
    if (e.matches) {
      stop();
      ctx.clearRect(0, 0, width, height);
    } else {
      resize();
      start();
    }
  });
})();
