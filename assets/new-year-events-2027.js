// 日程と本文はHTML側で管理。スクリプトがないときも全件を読める。
(() => {
  const plan = document.getElementById('plan');
  const list = document.getElementById('events');
  const events = Array.from(list.children);
  const controls = Array.from(plan.querySelectorAll('button'));
  const title = document.getElementById('result-title');
  const all = document.getElementById('show-all');
  const end = controls.at(-1).value;
  const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
  document.getElementById('archive').hidden = today <= end;

  function show(button) {
    const day = button.value;
    let count = 0;
    controls.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    const sorted = day ? [...events].sort((a,b) => a.dataset.order - b.dataset.order) : events;
    for (const event of sorted) {
      const {start, end, skip} = event.dataset;
      event.hidden = Boolean(day && (day < start || day > end || day === skip));
      if (!event.hidden) count++;
      list.append(event);
    }
    const fossilTime = document.querySelector('#fossils .when strong');
    fossilTime.textContent = day === '2027-01-11' ? '10:00〜15:00' : '10:00〜16:30';
    const label = day ? button.getAttribute('aria-label') + 'の催し' : 'すべての催し';
    title.textContent = label + '（' + count + '件）';
  }

  function readSelection() {
    const day = new URL(location.href).searchParams.get('day');
    show(controls.find(button => button.value === day) || all);
  }
  plan.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    show(button);
    if (title.getBoundingClientRect().bottom > window.innerHeight * .7) plan.scrollIntoView();
    if (location.protocol === 'file:') return;
    const url = new URL(location.href);
    if (button.value) url.searchParams.set('day',button.value);
    else url.searchParams.delete('day');
    url.hash = 'plan';
    history.pushState(null, '', url);
  });
  window.addEventListener('popstate', readSelection);
  readSelection();
  document.getElementById('back-days').hidden = false;
  plan.hidden = false;
})();
