// Course navigation. All lesson lists remain in the HTML without JavaScript.
(() => {
  const units = [...document.querySelectorAll('.unit-list button')];
  const menu = document.getElementById('menu');
  const nav = document.getElementById('nav');
  function select(unit) {
    for (const button of units) {
      button.setAttribute('aria-pressed', String(button === unit));
      document.getElementById(button.getAttribute('aria-controls')).hidden = button !== unit;
    }
  }
  if (units.length) {
    const fromHash = () => select(units.find(b => b.getAttribute('aria-controls') === location.hash.slice(1)) || units[1]);
    units.forEach(button => button.addEventListener('click', () => {
      select(button);
      history.replaceState(null,'','#' + button.getAttribute('aria-controls'));
    }));
    fromHash();
    window.addEventListener('hashchange', fromHash);
    document.querySelector('.course').classList.add('enhanced');
  } else if (location.hash === '#lessons') {
    location.replace('/courses');
  }
  function showProgress() {
  try {
    const state = JSON.parse(localStorage.getItem('firing-angle:l2.1:study-v1'));
    const views = {"sim":"Simulator","ideas":"Theory","derive":"Derivations","examples":"Numericals","written":"Written exams","revision":"Quick revision","check":"Concept quiz","test":"Extra practice","glossary":"Glossary"};
    if (state && Object.hasOwn(views,state.view)) {
      const resume = document.querySelector('[data-resume]');
      resume.hash = state.view;
      resume.firstChild.nodeValue = 'Resume learning ';
      const details = document.getElementById('saved');
      details.textContent = 'Last opened · ' + views[state.view] + ' · ' + (state.done?.length || 0) + ' of ' + Object.keys(views).length + ' sections complete';
      details.hidden = false;
    }
  } catch {}
  }
  showProgress();
  window.addEventListener('pageshow', showProgress);
  function toggle(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => toggle(!nav.classList.contains('open')));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) toggle(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggle(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!menu.contains(e.target) && !nav.contains(e.target)) toggle(false);
  });
  // Only track sections on this page. The practice test lives in the lesson.
  const links = [...nav.querySelectorAll('a[href^="#"]')]
    .map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }))
    .filter(item => item.section);
  function highlight() {
    const active = links.filter(item => item.section.getBoundingClientRect().top < 135).pop();
    const bottom = window.innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    for (const item of links) {
      if (item === (bottom ? links.at(-1) : active)) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', highlight, {passive:true});
  highlight();
})();

// Ideal single-phase bridge with continuous current. Angles are in degrees.
(() => {
  const $ = id => document.getElementById(id);
  if (!$('heroWave')) return;
  const svg = $('heroWave'), slider = $('heroA'), play = $('heroPlay');
  const rad = Math.PI / 180;
  const x = deg => +(48 + deg * 494 / 720).toFixed(2);
  const y = value => +(96 - value * 79).toFixed(2);
  const path = (a, b, sign) => {
    const point = t => x(t) + ',' + y(sign * Math.sin(t * rad));
    let line = 'M' + point(a);
    for (let t = a + 3; t < b; t += 3) line += 'L' + point(t);
    return line + 'L' + point(b);
  };

  svg.innerHTML = `
    <defs>
      <pattern id="grid" x="48" y="17" width="30.875" height="19.75" patternUnits="userSpaceOnUse">
        <path d="M30.875 0H0V19.75" fill="none" stroke="#304058" stroke-width="1.1"/>
      </pattern>
    </defs>
    <rect x="48" y="17" width="494" height="158" fill="url(#grid)" stroke="#34435b"/>
    <path d="M48 96H542" stroke="#6c7c94"/>
    <path d="${path(0,720,1)}" fill="none" stroke="#8a9bb4" stroke-width="1.5" stroke-dasharray="4 5"/>
    <g text-anchor="end">
      <text x="38" y="22">+Vₘ</text><text x="38" y="101">0</text><text x="38" y="180">−Vₘ</text>
    </g>
    ${[0,180,360,540,720].map(t => `
      <path d="M${x(t)} 17V175" stroke="#394961"/>
      <text x="${x(t)}" y="205" text-anchor="middle">${t}°</text>`).join('')}
    <g id="traces"></g>
    <path id="mean" stroke="#f7cd76" stroke-width="1.6" stroke-dasharray="7 5"/>`;

  function draw() {
    const angle = Number(slider.value);
    const average = 2 / Math.PI * Math.cos(angle * rad);
    let traces = '';
    // Include the tail of the preceding half-cycle, then four firing instants.
    for (let k = -1; k < 4; k++) {
      const start = Math.max(0, angle + 180 * k);
      const end = Math.min(720, angle + 180 * (k + 1));
      if (end <= start) continue;
      const sign = k % 2 === 0 ? 1 : -1;
      const color = sign === 1 ? '#ff7259' : '#52c7ff';
      const line = path(start, end, sign);
      const jump = start ? 'M' + x(start) + ',' + y(-Math.sin(angle * rad)) + 'V' + y(Math.sin(angle * rad)) : '';
      traces += `
        <path d="${line}V96H${x(start)}Z" fill="${color}" opacity=".13"/>
        <path d="${jump}${line}" stroke="${color}" fill="none" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>`;
      if (start) traces += `<circle cx="${x(start)}" cy="${y(Math.sin(angle*rad))}" r="4.1" fill="${color}" stroke="#101b2e" stroke-width="1.5"/>`;
    }
    $('traces').innerHTML = traces;
    $('mean').setAttribute('d', 'M48 ' + y(average) + 'H542');
    $('heroVal').innerHTML = average.toFixed(3).replace('-', '−') + ' V<sub>m</sub>';
    $('heroMode').textContent = angle === 90 ? 'Zero mean' : angle > 90 ? 'Inverter' : 'Rectifier';
    $('heroMode').classList.toggle('inv', angle > 90);
    $('heroAlpha').value = angle + '°';
    slider.style.setProperty('--fill', angle / 1.8 + '%');
    slider.setAttribute('aria-valuetext', angle + ' degrees');
  }
  let timer, direction = 1;
  function setPlaying(playing) {
    clearInterval(timer);
    play.setAttribute('aria-pressed', String(playing));
    play.title = playing ? 'Pause animation' : 'Animate firing angle';
    play.setAttribute('aria-label', play.title);
    if (playing) timer = setInterval(() => {
      if (+slider.value >= 180) direction = -1;
      if (+slider.value <= 0) direction = 1;
      slider.value = +slider.value + direction;
      draw();
    }, 50);
  }
  slider.addEventListener('input', () => { setPlaying(false); draw(); });
  play.addEventListener('click', () => setPlaying(play.getAttribute('aria-pressed') !== 'true'));
  new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) setPlaying(false); }).observe(svg);
  document.addEventListener('visibilitychange', () => { if (document.hidden) setPlaying(false); });
  draw();
})();
