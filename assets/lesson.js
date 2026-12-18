// One lesson document keeps the simulator and in-progress answers alive between views.
(() => {
  const $ = id => document.getElementById(id);
  const key = 'firing-angle:l2.1:study-v1';
  let state = {};
  try { state = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  const save = () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch {} };
  const dialog = $('refresher');
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-fund]');
    if (trigger) {
      const note = $('fund-' + trigger.dataset.fund).cloneNode(true);
      note.removeAttribute('id');
      note.querySelector('h2').id = 'refTitle';
      $('refBody').replaceChildren(note);
      dialog.showModal();
      dialog.scrollTop = 0;
    }
    if (event.target.closest('.closeRef') || event.target === dialog) dialog.close();
  });
  $('printNotes').onclick = () => window.print();
  const checklist = [...document.querySelectorAll('.checklist input')];
  function checkList() {
    state.parts = checklist.map(box => box.checked);
    $('listResult').textContent = state.parts.filter(Boolean).length + ' of 5 parts included';
    save();
  }
  checklist.forEach((box,i) => {
    box.checked = !!state.parts?.[i];
    box.onchange = checkList;
  });
  checkList();

  const links = [...document.querySelectorAll('#chapters a')];
  const sections = [...document.querySelectorAll('#reader > section')];
  const pages = links.map(a => a.hash.slice(1));
  const completed = new Set(Array.isArray(state.done) ? state.done.filter(v => pages.includes(v)) : []);
  const currentPage = () => pages.indexOf(state.view);
  function progress() {
    state.done = [...completed];
    $('completion').value = completed.size;
    $('progressText').textContent = completed.size + ' of ' + pages.length + ' complete';
    links.forEach((a,i) => {
      a.classList.toggle('done',completed.has(pages[i]));
      a.setAttribute('aria-label', a.textContent.trim() + (completed.has(pages[i]) ? ', completed' : ''));
    });
    const done = completed.has(state.view);
    $('mark').textContent = done ? '✓ Completed' : 'Mark complete';
    $('mark').setAttribute('aria-pressed', String(done));
    save();
  }
  $('mark').onclick = () => {
    if (completed.has(state.view)) completed.delete(state.view);
    else completed.add(state.view);
    progress();
  };
  function menu(open) {
    $('chapterToggle').setAttribute('aria-expanded',String(open));
    $('sidebar').classList.toggle('open',open);
  }
  $('chapterToggle').onclick = () => menu(!$('sidebar').classList.contains('open'));
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && $('sidebar').classList.contains('open')) {
      menu(false);
      $('chapterToggle').focus();
    }
  });
  document.addEventListener('click', e => { if (!$('sidebar').contains(e.target)) menu(false); });
  function route(initial = false) {
    const target = $(location.hash.slice(1));
    const section = target?.closest('#reader > section') || $('sim');
    const id = section.dataset.view;
    state.view = id;
    const index = currentPage();
    const name = links[index].textContent.trim();
    menu(false);
    if (dialog.open) dialog.close();
    document.body.dataset.view = id;
    document.title = name + ' · Single-phase full converter · Firing Angle';
    $('currentPart').textContent = name;
    for (const item of sections) item.hidden = item.dataset.view !== id;
    links.forEach((a,i) => {
      if (i === index) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    $('previous').setAttribute('aria-label', index ? 'Previous · ' + links[index-1].textContent.trim() : 'Return to course library');
    $('next').setAttribute('aria-label', links[index+1] ? 'Next · ' + links[index+1].textContent.trim() : 'Return to course library');
    $('previous').href = index ? links[index-1].hash : '/courses';
    $('previous').textContent = '← ' + (index ? links[index-1].textContent.trim() : 'Library');
    $('next').href = links[index+1]?.hash || '/courses';
    $('next').textContent = (links[index+1]?.textContent.trim() || 'Library') + ' →';
    progress();
    if (!initial) $('reader').focus({preventScroll:true});
    if (section !== $(id) || target?.matches('article,.walk')) {
      (target || section).scrollIntoView({behavior:'instant',block:'start'});
    } else {
      window.scrollTo({top:0,behavior:'instant'});
    }
  }
  window.addEventListener('hashchange', () => route());
  document.addEventListener('click',e => {
    const link = e.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      route();
    }
  });
  route(true);

  // Concept checks have their own storage and never reset the longer test.
  const cards = [...document.querySelectorAll('.mc')];
  let answers = Array.isArray(state.answers) ? state.answers.slice(0,cards.length) : [];
  let n = Number.isInteger(state.question) ? Math.max(0,Math.min(cards.length,state.question)) : 0;
  const result = i => answers[i] === Number(cards[i].dataset.answer);
  const answered = i => Number.isInteger(answers[i]) && answers[i] >= 0 && answers[i] <= 3;
  function render(focus = false) {
    const count = cards.filter((_,i) => answered(i)).length;
    const score = cards.filter((_,i) => result(i)).length;
    if (n === cards.length && count !== cards.length) n = cards.findIndex((_,i) => !answered(i));
    const end = n === cards.length;
    state.question = n;
    state.answers = answers;
    save();
    $('mcProgress').value = count;
    $('mcStatus').textContent = count + ' of ' + cards.length + ' checked · ' + score + ' correct';
    $('mcResults').hidden = !end;
    $('mcBack').parentElement.hidden = end;
    $('mcBack').disabled = n === 0;
    $('mcNext').disabled = !answered(n);
    $('mcNext').textContent = n === cards.length - 1 ? 'View results →' : 'Next question →';
    cards.forEach((card,i) => {
      card.hidden = i !== n;
      if (card.hidden) return;
      const checked = answered(i);
      const choices = [...card.querySelectorAll('input')];
      choices.forEach((choice,j) => {
        choice.disabled = checked;
        choice.checked = answers[i] === j;
        choice.parentElement.classList.toggle('right',checked && j === Number(card.dataset.answer));
        choice.parentElement.classList.toggle('wrong',checked && j === answers[i] && !result(i));
      });
      card.querySelector('button[type=submit]').hidden = checked;
      const feedback = card.querySelector('.feedback');
      feedback.hidden = !checked;
      feedback.querySelector('strong').textContent = result(i) ? 'Correct.' :
        'Correct answer — ' + choices[Number(card.dataset.answer)].nextElementSibling.textContent;
    });
    if (end) {
      $('mcTotal').textContent = score + ' / ' + cards.length + ' correct';
      $('mcAdvice').textContent = score === cards.length ? 'Try writing the full derivation from memory.' : 'Revisit these questions and their explanations.';
      $('mcMissed').replaceChildren();
      cards.forEach((card,i) => {
        if (result(i)) return;
        const b = document.createElement('button');
        b.textContent = 'Q' + (i+1) + ' · ' + card.querySelector('.tip').textContent;
        b.onclick = () => { n = i; render(true); };
        $('mcMissed').append(b);
      });
    }
    if (focus && state.view === 'check') {
      const destination = end ? $('mcTotal') : cards[n].querySelector('legend');
      destination.tabIndex = -1;
      destination.focus({preventScroll:true});
      destination.scrollIntoView({block:'nearest'});
    }
  }
  cards.forEach((card,i) => card.onsubmit = e => {
    e.preventDefault();
    const selected = card.querySelector('input:checked');
    if (!selected || answered(i)) return;
    answers[i] = Number(selected.value);
    render();
    const feedback = card.querySelector('.feedback');
    feedback.tabIndex = -1;
    feedback.focus();
    feedback.scrollIntoView({block:'nearest'});
  });
  $('mcBack').onclick = () => { n--; render(true); };
  $('mcNext').onclick = () => { n++; render(true); };
  $('mcReview').onclick = () => { n = 0; render(true); };
  $('mcRetry').onclick = () => { n = 0; answers = []; render(true); };
  render();
})();
