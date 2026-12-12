// Calendar dates are civil dates in Japan, independent of the viewer's time zone.
export function renderDates(root, now = Date.now()) {
  const today = new Date(now + 9 * 3600000);
  const date = today.toISOString().slice(0, 10);
  const banner = root.getElementById('kc-today');
  banner.textContent = '日本時間　' + today.getUTCFullYear() + '年' + (today.getUTCMonth()+1) + '月' +
    today.getUTCDate() + '日（' + '日月火水木金土'[today.getUTCDay()] + '）';
  banner.hidden = false;
  let next = true;
  for (const row of root.querySelectorAll('.kc-dl')) {
    const n = (Date.parse(row.dataset.date) - Date.parse(date)) / 86400000;
    row.classList.toggle('kc-past', n < 0);
    row.classList.toggle('kc-next', next && n >= 0);
    row.querySelector('.kc-left').textContent = n < 0 ? '掲載日程を過ぎました' :
      n === 0 ? '今日が' + row.dataset.label : 'あと' + n + '日';
    if (n >= 0) next = false;
  }
}

const normalize = s => s.normalize('NFKC').replace(/[ヶが]/g, 'ケ').replace(/[\s　]/g, '').replace(/[‐－ー−]/g, '-').toLowerCase();
export function matchDistricts(options, term) {
  const q = normalize(term).replace(/^静岡県磐田市|^磐田市/, '');
  return options.filter(o => {
    if (/^\d+番?$/.test(q)) return parseInt(o.textContent.match(/\d+/)[0], 10) === parseInt(q, 10);
    return normalize(o.textContent + ' ' + o.dataset.areas).includes(q);
  });
}

export function setupDistricts(doc) {
  const box = doc.getElementById('kc-filter');
  if (!box) return;
  const key = 'kc-district-iwata';
  const select = doc.getElementById('kc-district');
  const [all, ...options] = Array.from(select.options);
  const input = doc.getElementById('kc-name');
  const open = doc.getElementById('kc-open');
  const areas = doc.getElementById('kc-areas');
  const message = doc.getElementById('kc-status');
  const storage = doc.getElementById('kc-storage');
  const choices = doc.getElementById('kc-choices');
  const unavailable = () => { storage.textContent = 'このブラウザでは選択を保存できません。収集表はそのまま開けます。'; };
  function remember() {
    try {
      if (select.value === all.value) localStorage.removeItem(key);
      else localStorage.setItem(key, select.value);
    } catch { unavailable(); }
  }
  function display() {
    const current = select.selectedOptions[0] || all;
    const specific = current !== all;
    areas.textContent = specific ? '対象自治会　' + current.dataset.areas : '';
    areas.hidden = !specific;
    for (const button of choices.children) button.setAttribute('aria-pressed', String(button.value === current.value));
    open.href = current.value;
    open.textContent = specific ? current.textContent + 'の収集表を開く（市公式PDF）' : '全地区の公式一覧を開く';
  }
  function filter() {
    const matches = matchDistricts(options, input.value);
    choices.replaceChildren();
    choices.hidden = matches.length < 2 || matches.length > 4;
    // e.g. 金洗 and 岡 are split by Route 150. Show the city's boundary text before choosing.
    if (!choices.hidden) {
      for (const row of matches) {
        const button = doc.createElement('button');
        button.type = 'button';
        button.value = row.value;
        const title = doc.createElement('b');
        title.textContent = row.textContent;
        const names = row.dataset.areas.match(/(?:[^、（）]|（[^）]*）)+/g) || [];
        const relevant = names.filter(name => normalize(name).includes(normalize(input.value).replace(/^静岡県磐田市|^磐田市/, '')));
        button.append(title, relevant.join('、') || row.dataset.areas);
        button.addEventListener('click', () => {
          select.value = row.value;
          display();
          remember();
          open.focus();
        });
        choices.append(button);
      }
    }
    select.replaceChildren(all, ...matches);
    select.selectedIndex = matches.length === 1 ? 1 : 0;
    select.disabled = !matches.length;
    message.textContent = !input.value.trim() ? '番号が分かる方は下の一覧から選べます。' :
      matches.length === 0 ? '該当なし。自治会名の一部を入力するか、全地区の公式一覧をご覧ください。' :
      matches.length === 1 ? '1件見つかりました。対象自治会をご確認ください。' :
      matches.length + '件あります。該当する地区を選び、対象自治会をご確認ください。';
    display();
  }
  filter();
  try {
    const saved = localStorage.getItem(key);
    if (options.some(o => o.value === saved)) {
      select.value = saved;
      message.textContent = '前回選んだ収集表を表示しています。';
      display();
    }
  } catch { unavailable(); }
  input.addEventListener('input', filter);
  select.addEventListener('change', () => { display(); remember(); });
  // Do not persist partial matches while the visitor is typing.
  open.addEventListener('click', () => { if (select.value !== all.value) remember(); });
  doc.getElementById('kc-reset').addEventListener('click', () => {
    input.value = '';
    filter();
    remember();
    message.textContent = '選択を解除しました。自治会名または番号で探せます。';
    input.focus();
  });
  box.hidden = false;
}

if (typeof document !== 'undefined') {
  renderDates(document);
  setupDistricts(document);
  window.addEventListener('pageshow', () => renderDates(document));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) renderDates(document); });
}
