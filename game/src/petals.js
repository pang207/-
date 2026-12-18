// petals.js — the drifting moonpetal backdrop on a full-screen canvas.
// Petals fall slowly behind every screen; a burst() call celebrates a
// Resonance or a win with a swirl of gold, violet and teal.

const COLORS = ['#ffb7d5', '#c39bff', '#4fe3c1', '#ffd98a'];

export function startPetals(canvas) {
  const ctx = canvas.getContext('2d');
  let petals = [];
  let burstPetals = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  function spawn(y) {
    return {
      x: Math.random() * canvas.width,
      y: y ?? Math.random() * canvas.height,
      r: 3 + Math.random() * 6,
      vy: 0.25 + Math.random() * 0.55,
      sway: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.02,
      angle: Math.random() * Math.PI,
      color: COLORS[(Math.random() * COLORS.length) | 0],
      alpha: 0.25 + Math.random() * 0.5,
    };
  }
  petals = Array.from({ length: 42 }, () => spawn());

  function drawPetal(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of petals) {
      p.y += p.vy;
      p.sway += 0.01;
      p.x += Math.sin(p.sway) * 0.6;
      p.angle += p.spin;
      if (p.y > canvas.height + 12) Object.assign(p, spawn(-12));
      drawPetal(p);
    }
    burstPetals = burstPetals.filter((p) => p.life > 0);
    for (const p of burstPetals) {
      p.life--;
      p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.angle += p.spin;
      p.alpha = Math.min(1, p.life / 40);
      drawPetal(p);
    }
    requestAnimationFrame(frame);
  }
  frame();

  return {
    burst(count = 60) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 3.4;
        burstPetals.push({
          ...spawn(canvas.height * 0.42),
          x: canvas.width / 2, y: canvas.height * 0.42,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1.6,
          life: 70 + Math.random() * 50, alpha: 1,
        });
      }
    },
  };
}
