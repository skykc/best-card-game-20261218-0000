// particles.js — thread sparks and petal confetti on a full-screen canvas.
// Combo completions burst in the motif colour; a campaign win rains petals
// in all four motif colours. One canvas, one loop, pooled particles.

const pool = [];
let canvas = null;
let ctx = null;
let running = false;

function ensureCanvas() {
  if (canvas) return canvas;
  canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
  return canvas;
}

function resize() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function loop() {
  if (!pool.length) {
    running = false;
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }
  running = true;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = pool.length - 1; i >= 0; i -= 1) {
    const p = pool[i];
    p.life -= 1;
    if (p.life <= 0) {
      pool.splice(i, 1);
      continue;
    }
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.vx *= 0.985;
    p.rotation += p.spin;
    const alpha = Math.min(1, p.life / 26);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.colour;
    if (p.shape === 'petal') {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'thread') {
      ctx.fillRect(-p.size, -1, p.size * 2, 2);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  requestAnimationFrame(loop);
}

function start() {
  ensureCanvas();
  if (!running) requestAnimationFrame(loop);
}

export function burstAt(element, colour, count = 26) {
  if (!element) return;
  const rect = element.getBoundingClientRect();
  burst(rect.left + rect.width / 2, rect.top + rect.height / 2, colour, count);
}

export function burst(x, y, colour, count = 26) {
  start();
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.2 + Math.random() * 3.6;
    pool.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.4,
      gravity: 0.055,
      life: 44 + Math.random() * 30,
      size: 3 + Math.random() * 5,
      colour,
      shape: i % 3 === 0 ? 'thread' : 'dot',
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.24,
    });
  }
}

export function petalRain(colours) {
  start();
  for (let i = 0; i < 150; i += 1) {
    pool.push({
      x: Math.random() * window.innerWidth,
      y: -30 - Math.random() * window.innerHeight * 0.5,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 1.1 + Math.random() * 2.1,
      gravity: 0.012,
      life: 220 + Math.random() * 160,
      size: 6 + Math.random() * 8,
      colour: colours[i % colours.length],
      shape: 'petal',
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.09,
    });
  }
}
