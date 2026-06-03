// ═══════════════════════════════════════════
// HYPERREAL.JS — 8K Animation System
// Standby, Explosion, Nanobot-Schrift, Ripple
// ═══════════════════════════════════════════

const Hyperreal = (() => {
  // ═══ NANOBOT SCHRIFT-EFFEKT ═══
  let nanobotActive = false;
  let nanobotTimer = null;

  function setupNanobotText(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    const text = el.textContent;
    el.innerHTML = '';
    el.classList.add('nanobot-title');
    for (let i = 0; i < text.length; i++) {
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = text[i];
      span.style.setProperty('--dx', '0');
      span.style.setProperty('--dy', '0');
      span.style.setProperty('--dr', '0');
      el.appendChild(span);
    }
  }

  function disperseNanobot(mx, my) {
    if (nanobotActive) return;
    const chars = document.querySelectorAll('.nanobot-title .char');
    let hit = false;
    chars.forEach(ch => {
      const rect = ch.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dist = Math.hypot(mx - cx, my - cy);
      if (dist < 120) {
        hit = true;
        const angle = Math.atan2(cy - my, cx - mx);
        const force = 80 + Math.random() * 60;
        const dx = Math.cos(angle) * force + (Math.random() - 0.5) * 40;
        const dy = Math.sin(angle) * force + (Math.random() - 0.5) * 40;
        const dr = (Math.random() - 0.5) * 180;
        ch.style.setProperty('--dx', dx.toFixed(1));
        ch.style.setProperty('--dy', dy.toFixed(1));
        ch.style.setProperty('--dr', dr.toFixed(1));
        ch.className = 'char nanobot-disperse';
      }
    });
    if (hit) {
      nanobotActive = true;
      clearTimeout(nanobotTimer);
      nanobotTimer = setTimeout(reconstructNanobot, 1800);
    }
  }

  function reconstructNanobot() {
    document.querySelectorAll('.nanobot-title .char').forEach(ch => {
      ch.className = 'char nanobot-reconstruct';
    });
    setTimeout(() => {
      document.querySelectorAll('.nanobot-title .char').forEach(ch => {
        ch.className = 'char';
      });
      nanobotActive = false;
    }, 900);
  }

  // ═══ STANDBY MODUS ═══
  let standbyTimer = null;
  let standbyActive = false;

  const standbyInfos = [
    '⠿ WISPE™ HYPERREAL v2.0  ⠿  SYSTEM: ONLINE  ⠿  NANOBOT: ACTIVE  ⠿  STATUS: ● ALL NOMINAL',
    '⠿ OBSIDIAN VAULT: SYNCED  ⠿  COPILOT: READY  ⠿  MCP: 34+ TOOLS  ⠿  AGENTEN: 3 AKTIV',
    '⠿ DEVKiTZ™ ECOSYSTEM  ⠿  89+ MODULE  ⠿  344 PROMPTS  ⠿  VOICE AGENT: STANDBY',
    '⠿ HOST: BAZE²  ⠿  2026  ⠿  DkZ DESIGN SYSTEM v2  ⠿  HYPERREAL: 8K RENDER'
  ];

  function startStandby() {
    if (standbyActive) return;
    const overlay = document.getElementById('standbyOverlay');
    const marquee = document.getElementById('standbyMarquee');
    if (!overlay || !marquee) return;

    standbyActive = true;
    overlay.classList.add('active');
    let infoIdx = 0;
    let pos = window.innerWidth;
    marquee.textContent = '   ' + standbyInfos[infoIdx] + '   ';
    marquee.style.left = pos + 'px';
    marquee.style.transform = 'translateY(-50%)';
    marquee.style.top = '50%';

    function animateMarquee() {
      if (!standbyActive) return;
      pos -= 1.2;
      marquee.style.left = pos + 'px';
      if (pos < -marquee.offsetWidth) {
        infoIdx = (infoIdx + 1) % standbyInfos.length;
        marquee.textContent = '   ' + standbyInfos[infoIdx] + '   ';
        pos = window.innerWidth + 50;
      }
      requestAnimationFrame(animateMarquee);
    }
    animateMarquee();
  }

  function stopStandby() {
    standbyActive = false;
    const overlay = document.getElementById('standbyOverlay');
    if (overlay) overlay.classList.remove('active');
  }

  function resetStandbyTimer() {
    clearTimeout(standbyTimer);
    if (standbyActive) stopStandby();
    standbyTimer = setTimeout(startStandby, 6000);
  }

  // ═══ EXPLOSION KONFETTI ═══
  function explode(originEl) {
    const rect = originEl.getBoundingClientRect();
    const ex = rect.left + rect.width / 2;
    const ey = rect.top + rect.height / 2;
    const colors = ['#fa1e4e', '#ff6b8a', '#00ff88', '#3b82f6', '#ffb800', '#a855f7'];

    for (let i = 0; i < 60; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      const angle = Math.random() * Math.PI * 2;
      const speed = 150 + Math.random() * 350;
      const dx = Math.cos(angle) * speed;
      const dy = Math.sin(angle) * speed - 120;
      const size = 3 + Math.random() * 7;
      piece.style.width = size + 'px';
      piece.style.height = size + 'px';
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
      piece.style.left = ex + 'px';
      piece.style.top = ey + 'px';
      piece.style.boxShadow = `0 0 6px ${piece.style.background}`;
      document.body.appendChild(piece);

      const rotation = (Math.random() - 0.5) * 720;
      piece.animate([
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) rotate(${rotation}deg)`, opacity: 0 }
      ], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' })
      .onfinish = () => piece.remove();
    }

    originEl.style.transform = 'scale(1.08)';
    originEl.style.boxShadow = '0 0 40px rgba(250,30,78,0.5)';
    setTimeout(() => { originEl.style.transform = ''; originEl.style.boxShadow = ''; }, 350);
  }

  // ═══ RIPPLE ═══
  function ripple(e) {
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const rip = document.createElement('span');
    rip.className = 'ripple-effect';
    const size = Math.max(rect.width, rect.height);
    rip.style.width = rip.style.height = size + 'px';
    rip.style.left = (e.clientX - rect.left - size / 2) + 'px';
    rip.style.top = (e.clientY - rect.top - size / 2) + 'px';
    let container = btn.querySelector('.ripple-container');
    if (!container) {
      container = document.createElement('span');
      container.className = 'ripple-container';
      btn.appendChild(container);
    }
    container.appendChild(rip);
    setTimeout(() => rip.remove(), 700);
  }

  // ═══ HEXAGON CANVAS ═══
  function initHexCanvas() {
    const hcvs = document.getElementById('hexCanvas');
    if (!hcvs) return;
    const hctx = hcvs.getContext('2d');

    function drawHexagons() {
      const W = hcvs.width = window.innerWidth;
      const H = hcvs.height = window.innerHeight;
      hctx.clearRect(0, 0, W, H);

      const size = 45;
      const rows = Math.ceil(H / (size * 1.5)) + 2;
      const cols = Math.ceil(W / (size * 1.75)) + 2;
      const cx = W / 2, cy = H / 2;
      const maxDist = Math.hypot(W, H) / 2;

      for (let row = -1; row < rows; row++) {
        for (let col = -1; col < cols; col++) {
          const offsetX = (row % 2 === 0) ? 0 : size * 0.9;
          const x = col * size * 1.75 + offsetX;
          const y = row * size * 1.5;
          const dist = Math.hypot(x - cx, y - cy) / maxDist;
          if (dist < 0.15) continue;
          const alpha = Math.min(1, Math.pow(Math.max(0, (dist - 0.15) / 0.7), 1.4)) * 0.12;
          const skewX = (x - cx) / cx * 0.08;
          const skewY = (y - cy) / cy * 0.05;
          hctx.save();
          hctx.translate(x, y);
          hctx.transform(1, skewY, skewX, 1, 0, 0);
          hctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 6;
            const px = size * Math.cos(angle);
            const py = size * Math.sin(angle);
            i === 0 ? hctx.moveTo(px, py) : hctx.lineTo(px, py);
          }
          hctx.closePath();
          hctx.strokeStyle = `rgba(250,30,78,${alpha})`;
          hctx.lineWidth = 0.7;
          hctx.stroke();
          hctx.fillStyle = `rgba(250,30,78,${alpha * 0.06})`;
          hctx.fill();
          hctx.restore();
        }
      }
    }

    drawHexagons();
    window.addEventListener('resize', drawHexagons);
  }

  // ═══ INIT ═══
  function init() {
    // Nanobot auf Titel
    setupNanobotText('brandText');

    // Hexagone
    initHexCanvas();

    // Standby Timer
    resetStandbyTimer();
    document.addEventListener('mousemove', e => {
      resetStandbyTimer();
      disperseNanobot(e.clientX, e.clientY);
    });
    document.addEventListener('click', resetStandbyTimer);
    document.addEventListener('keydown', resetStandbyTimer);

    // Frameless Window Controls (Electron)
    if (window.wispeWindow) {
      document.getElementById('winMin')?.addEventListener('click', () => window.wispeWindow.minimize());
      document.getElementById('winMax')?.addEventListener('click', () => window.wispeWindow.maximize());
      document.getElementById('winClose')?.addEventListener('click', () => window.wispeWindow.close());
    }
  }

  return { init, explode, ripple, disperseNanobot };
})();

// Auto-Init nach DOM Ready
document.addEventListener('DOMContentLoaded', () => Hyperreal.init());
