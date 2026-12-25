(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const air = window.MemoAir;
  const airlines = window.JourneyAviationData.airlines;
  const planes = window.MemoAircraftPhotos.catalog;
  const planeCard = $('aircraftTemplatesCard');
  if (!air || !planeCard) return;

  const el = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value) node.textContent = value;
    return node;
  };
  const openPlanes = planes.filter(plane => window.MemoAircraftPhotos.isOpen(plane.id));
  $('aircraftTemplateCount').textContent = '开放 ' + openPlanes.length + ' / ' + planes.length + ' 款机型';
  planes.forEach(plane => {
    const open = window.MemoAircraftPhotos.isOpen(plane.id);
    const button = el('button', 'aircraft-photo-card');
    button.type = 'button';
    button.dataset.aircraft = plane.id;
    button.setAttribute('aria-pressed', 'false');
    if (!open) {
      button.setAttribute('aria-disabled', 'true');
      button.title = plane.name + ' 暂不开放';
    }

    const image = document.createElement('img');
    image.src = window.MemoAircraftPhotos.displayImage(plane);
    image.loading = 'lazy';
    image.alt = '';
    image.setAttribute('aria-hidden', 'true');

    button.append(image, el('strong', '', plane.name), el('span', '', plane.category || plane.maker));
    if (!open) button.append(el('span', 'aircraft-photo-locked', '暂不开放'));
    button.setAttribute('aria-label', '选择 ' + plane.name + ' 作为登机牌飞机背景');
    button.addEventListener('click', () => {
      if (!open) {
        document.dispatchEvent(new CustomEvent('memo:notice', { detail: { mode: 'air', message: plane.name + ' 暂不开放，目前可选用 C909 与 C919。' } }));
        return;
      }
      const current = air.getData();
      air.setData({ aircraft: plane.id, photoStyle: current.photoStyle === 'none' ? 'wash' : current.photoStyle });
      sync();
    });
    $('aircraftPhotoGrid').append(button);
  });

  let maker = '';
  function filterPlanes() {
    const query = $('aircraftSearch').value.toLowerCase().trim();
    let visible = 0;
    $('aircraftPhotoGrid').classList.toggle('searching', Boolean(query || maker));
    $('aircraftPhotoGrid').querySelectorAll('[data-aircraft]').forEach(button => {
      const plane = planes.find(item => item.id === button.dataset.aircraft);
      const haystack = [plane.id, plane.name, plane.maker, plane.category, ...(plane.reference.observations || [])].join(' ').toLowerCase();
      button.hidden = Boolean((maker && plane.maker !== maker) || !haystack.includes(query));
      if (!button.hidden) visible++;
    });
    $('aircraftSearchEmpty').hidden = visible > 0;
    $('aircraftTemplateResult').textContent = '显示 ' + visible + ' / ' + planes.length + ' 款';
    $('moreAircraft').hidden = Boolean(query || maker || visible <= 6);
  }

  planeCard.querySelectorAll('[data-plane-maker]').forEach(button => button.addEventListener('click', () => {
    maker = button.dataset.planeMaker;
    planeCard.querySelectorAll('[data-plane-maker]').forEach(item => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    filterPlanes();
  }));
  $('aircraftSearch').addEventListener('input', filterPlanes);
  $('moreAircraft').addEventListener('click', () => {
    const expanded = $('aircraftPhotoGrid').classList.toggle('expanded');
    $('moreAircraft').textContent = expanded ? '收起机型' : '展开全部机型';
    $('moreAircraft').setAttribute('aria-expanded', String(expanded));
  });

  const controls = el('div', 'aviation-photo-controls');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', '飞机背景显示方式');
  controls.append(el('span', 'photo-control-label', '飞机背景'));
  [
    ['wash', '柔和底图'],
    ['photo', '较清晰底图'],
    ['none', '纯净票面']
  ].forEach(([value, label]) => {
    const button = el('button', 'filter-chip', label);
    button.type = 'button';
    button.dataset.photoStyle = value;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      air.setData({ photoStyle: value });
      sync();
    });
    controls.append(button);
  });
  const jump = el('button', 'text-button', '选择飞机型号');
  jump.type = 'button';
  jump.setAttribute('aria-label', '前往飞机图鉴选择机型');
  jump.addEventListener('click', () => planeCard.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  controls.append(jump);

  const toolbar = $('airPage').querySelector('.air-preview-card .preview-toolbar');
  toolbar.classList.add('air-preview-toolbar');
  toolbar.prepend(controls);
  const state = el('p', 'aviation-load-status');
  state.id = 'aircraftLoadStatus';
  state.setAttribute('role', 'status');
  state.setAttribute('aria-live', 'polite');
  toolbar.after(state);
  const retry = el('button', 'text-button', '重新加载飞机照片');
  retry.type = 'button';
  retry.hidden = true;
  retry.addEventListener('click', () => window.MemoAircraftPhotos.load(air.getData().aircraft, true));
  state.after(retry);

  let frame;
  function sync() {
    const data = air.getData();
    const airline = airlines.find(item => item.id === data.airline) || airlines[0];
    const plane = window.MemoAircraftPhotos.get(data.aircraft);

    controls.querySelectorAll('[data-photo-style]').forEach(button => {
      const active = button.dataset.photoStyle === data.photoStyle;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $('aircraftPhotoGrid').querySelectorAll('[data-aircraft]').forEach(button => {
      const active = button.dataset.aircraft === plane.id;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    const reference = airline.reference;
    const yearMatch = reference && String(reference.date || '').match(/^\d{4}/);
    const year = yearMatch ? yearMatch[0] + ' 年' : '';
    const sampleWhere = reference ? [reference.airport, year].filter(Boolean).join(' / ') : '';
    $('airlineTemplateNote').textContent = reference
      ? '依据' + (sampleWhere ? ' ' + sampleWhere : '') + '实物票样重绘 · 选择即自动切换布局'
      : '选择航司后自动切换对应的纪念登机牌布局。';

    const status = window.MemoAircraftPhotos.status(plane.id);
    state.textContent = data.photoStyle === 'none'
      ? '当前为纯净票面，飞机照片不会出现在预览和导出图片中。'
      : status === 'ready'
        ? plane.name + ' · 本地照片已就绪'
        : status === 'error'
          ? '飞机照片加载失败，请重试或暂时使用纯净票面。'
          : plane.name + ' · 正在加载照片…';
    retry.hidden = data.photoStyle === 'none' || status !== 'error';
  }

  document.addEventListener('memo:change', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(sync);
  });
  document.addEventListener('memo:aircraft-photo', sync);
  filterPlanes();
  sync();
})();
