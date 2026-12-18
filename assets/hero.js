// Hero oscilloscope: output voltage of a single-phase full converter with a
// large inductive load (continuous current), redrawn as the firing angle moves.
(() => {
  const svg = document.getElementById('heroWave');
  if (!svg) return;
  const $ = (id) => document.getElementById(id);
  const W = 560, H = 230, L = 34, R = 10, MID = 112, A = 86;
  const X = (t) => L + (t / 720) * (W - L - R);
  const Y = (v) => MID - v * A;
  const D = Math.PI / 180;
  const slider = $('heroA'), out = $('heroVal'), mode = $('heroMode'), play = $('heroPlay');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let alpha = 60, playing = !reduce.matches, t0 = null, raf = 0;

  // static parts: axes, supply sine, tick labels
  const sup = [];
  for (let t = 0; t <= 720; t += 4) sup.push(`${t ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(Math.sin(t * D)).toFixed(1)}`);
  svg.innerHTML = `
    <line class="ax" x1="${L}" x2="${W - R}" y1="${MID}" y2="${MID}"/>
    <path class="sup" d="${sup.join('')}"/>
    <g id="hwNeg"></g><g id="hwGate"></g>
    <path class="p1" id="hwP1"/><path class="p2" id="hwP2"/>
    <line class="avg" id="hwAvg" x1="${L}" x2="${W - R}"/>
    <text x="${L - 6}" y="${Y(1) + 5}" text-anchor="end">+V<tspan dy="3" font-size="10">m</tspan></text>
    <text x="${L - 6}" y="${MID + 5}" text-anchor="end">0</text>
    <text x="${L - 6}" y="${Y(-1) + 5}" text-anchor="end">−V<tspan dy="3" font-size="10">m</tspan></text>
    ${[180, 360, 540, 720].map((t) => `<text x="${X(t)}" y="${H - 4}" text-anchor="middle">${t}°</text>`).join('')}`;

  function draw(a) {
    // which pair conducts at angle t: T1,T2 from a to a+180, then T3,T4
    const p1 = [], p2 = [], neg = [];
    let cur = null, seg = [], negRun = null;
    const flush = () => { if (seg.length) (cur === 1 ? p1 : p2).push('M' + seg.join('L')); seg = []; };
    // samples every 2°, plus the exact gate angles so each jump lands on its pulse
    const ts = [];
    for (let i = 0; i <= 720; i += 2) ts.push(i);
    for (let k = 0; k < 4; k++) { const g = a + 180 * k; if (g > 0 && g < 720) ts.push(g); }
    ts.sort((x, y) => x - y);
    for (const t of ts) {
      const ph = (((t - a) % 360) + 360 + 1e-9) % 360;
      const pair = ph < 180 ? 1 : 2;
      const v = pair === 1 ? Math.sin(t * D) : -Math.sin(t * D);
      if (pair !== cur) {
        if (cur !== null) {
          // close the segment with a vertical jump at the gate pulse
          seg.push(`${X(t).toFixed(1)} ${Y(pair === 1 ? -Math.sin(t * D) : Math.sin(t * D)).toFixed(1)}`);
        }
        flush(); cur = pair;
      }
      seg.push(`${X(t).toFixed(1)} ${Y(v).toFixed(1)}`);
      if (v < 0) { (negRun ??= [`${X(t).toFixed(1)} ${MID}`]).push(`${X(t).toFixed(1)} ${Y(v).toFixed(1)}`); }
      else if (negRun) { negRun.push(`${X(t).toFixed(1)} ${MID}`); neg.push('M' + negRun.join('L') + 'Z'); negRun = null; }
    }
    flush();
    if (negRun) { negRun.push(`${X(720).toFixed(1)} ${MID}`); neg.push('M' + negRun.join('L') + 'Z'); }
    $('hwP1').setAttribute('d', p1.join(''));
    $('hwP2').setAttribute('d', p2.join(''));
    $('hwNeg').innerHTML = neg.map((d) => `<path class="neg" d="${d}"/>`).join('');
    const gates = [];
    for (let k = 0; k < 4; k++) { const t = a + 180 * k; if (t <= 720) gates.push(`<line class="gate" x1="${X(t)}" x2="${X(t)}" y1="${Y(1.12)}" y2="${Y(-1.12)}"/>`); }
    $('hwGate').innerHTML = gates.join('');
    const vo = (2 / Math.PI) * Math.cos(a * D);
    const avg = $('hwAvg'); avg.setAttribute('y1', Y(vo)); avg.setAttribute('y2', Y(vo));
    out.innerHTML = `${vo < 0 ? "−" : ""}${Math.abs(vo).toFixed(3)} V<sub>m</sub>`;
    const inv = a > 90;
    mode.textContent = a === 90 ? 'Vo = 0' : inv ? 'Inverter: power to the supply' : 'Rectifier: power to the load';
    mode.classList.toggle('inv', inv);
    slider.value = Math.round(a);
    $('heroAlpha').textContent = Math.round(a) + '°';
  }

  function loop(ts) {
    if (!playing) return;
    t0 ??= ts;
    // sweep α between 10° and 150° over 14 s
    alpha = 80 - 70 * Math.cos(((ts - t0) / 14000) * 2 * Math.PI);
    draw(alpha);
    raf = requestAnimationFrame(loop);
  }
  function setPlaying(v) {
    playing = v;
    play.textContent = v ? 'Pause' : 'Play';
    play.setAttribute('aria-pressed', String(v));
    cancelAnimationFrame(raf);
    if (v) {
      // resume from the current α: find the phase of the sweep that gives it
      const c = Math.min(1, Math.max(-1, (80 - alpha) / 70));
      t0 = performance.now() - (Math.acos(c) / (2 * Math.PI)) * 14000;
      raf = requestAnimationFrame(loop);
    }
  }
  slider.addEventListener('input', () => { setPlaying(false); alpha = +slider.value; draw(alpha); });
  play.addEventListener('click', () => setPlaying(!playing));
  // pause when the card is off screen, to save battery
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && playing) { cancelAnimationFrame(raf); raf = 0; } else if (e.isIntersecting && playing && !raf) setPlaying(true); }).observe(svg);
  draw(alpha);
  setPlaying(playing);
})();
