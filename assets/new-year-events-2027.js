// 日程と本文はHTML側で管理。スクリプトがないときも全件を読める。
(() => {
  const plan = document.getElementById('plan');
  const list = document.getElementById('events');
  const events = Array.from(list.children);
  const days = Array.from(plan.querySelectorAll('.days button'));
  const purposes = Array.from(plan.querySelectorAll('.purposes button'));
  const venue = document.getElementById('venue');
  const title = document.getElementById('result-title');
  const clear = document.getElementById('show-all');
  const share = plan.querySelector('.line-share');
  const canonical = document.querySelector('link[rel=canonical]').href;
  const end = days.at(-1).value;
  let day = '', genre = '';

  function markToday() {
    const date = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
    document.getElementById('archive').hidden = date <= end;
    for (const b of days) {
      if (b.value === date) b.setAttribute('aria-current', 'date');
      else b.removeAttribute('aria-current');
    }
  }
  function filters(url) {
    for (const [key, value] of Object.entries({day, genre, venue: venue.value})) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    url.hash = 'plan';
    return url;
  }
  function show() {
    const labels = [];
    for (const b of days) {
      b.setAttribute('aria-pressed', String(b.value === day));
      if (b.value === day) labels.push(b.getAttribute('aria-label'));
    }
    for (const b of purposes) {
      b.setAttribute('aria-pressed', String(b.value === genre));
      if (genre && b.value === genre) labels.push(b.textContent);
    }
    if (venue.value) labels.push(venue.selectedOptions[0].textContent);
    const filtered = labels.length > 0;
    clear.setAttribute('aria-pressed', String(!filtered));
    let count = 0;
    const rows = day ? [...events].sort((a,b) => a.dataset.order - b.dataset.order) : events;
    rows.forEach((event, i) => {
      const data = event.dataset;
      event.hidden = Boolean(
        (day && (day < data.start || day > data.end || day === data.skip)) ||
        (genre && !data.genre.split(' ').includes(genre)) ||
        (venue.value && !data.venue.split(' ').includes(venue.value))
      );
      if (!event.hidden) count++;
      if (list.children[i] !== event) list.insertBefore(event, list.children[i]);
    });
    for (const note of list.querySelectorAll('[data-on]')) {
      note.hidden = !!day && !note.dataset.on.split(' ').includes(day);
    }
    document.querySelector('#fossils .when strong').textContent =
      day === '2027-01-11' ? '10:00〜15:00' : '10:00〜16:30';
    const label = labels.join('・');
    const parts = filtered ? labels : ['すべての催し'];
    title.replaceChildren(...parts.map((text, i) => {
      const part = document.createElement('span');
      part.textContent = text + (i < parts.length - 1 ? '・' : '（' + count + '件）');
      return part;
    }));
    document.getElementById('no-events').hidden = !!count;
    share.hidden = !count;
    // 共有先には選択した条件だけを含め、流入元などのパラメータは渡さない。
    const dest = new URL(share.href);
    const caption = '磐田の年末年始イベント 2026–2027' + (label ? ' ' + label : '');
    dest.searchParams.set('url', filtered ? filters(new URL(canonical)).href : canonical);
    dest.searchParams.set('text', caption);
    share.href = dest.href;
    share.setAttribute('aria-label', caption + 'をLINEで送る（新しい画面）');
    share.textContent = filtered ? '結果をLINEで送る' : 'LINEで送る';
  }
  function readSelection() {
    const params = new URL(location.href).searchParams;
    day = days.find(b => b.value === params.get('day'))?.value || '';
    genre = purposes.find(b => b.value === params.get('genre'))?.value || '';
    venue.value = params.get('venue') || '';
    if (!venue.value) venue.value = '';
    show();
  }
  function apply() {
    show();
    if (location.protocol !== 'file:') history.pushState(null, '', filters(new URL(location.href)));
    if (title.getBoundingClientRect().bottom > innerHeight || plan.getBoundingClientRect().top < -10) {
      plan.scrollIntoView();
    }
  }
  function reset() {
    day = genre = venue.value = '';
    apply();
  }
  clear.addEventListener('click', () => { if (day || genre || venue.value) reset(); });
  document.getElementById('reset-plan').addEventListener('click', () => {
    reset();
    clear.focus({preventScroll:true});
    plan.scrollIntoView();
  });
  days.forEach(b => b.addEventListener('click', () => {
    day = day === b.value ? '' : b.value;
    apply();
  }));
  purposes.forEach(b => b.addEventListener('click', () => {
    if (!genre && !b.value) return;
    genre = genre === b.value ? '' : b.value;
    apply();
  }));
  venue.addEventListener('change', apply);
  window.addEventListener('popstate', readSelection);
  window.addEventListener('pageshow', markToday);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) markToday(); });
  markToday();
  readSelection();
  document.getElementById('back-days').hidden = false;
  plan.hidden = false;
})();
