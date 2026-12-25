(function () {
  'use strict';
  const catalog = window.JourneyAviationData.aircraft;
  const cache = new Map();
  // 目前仅开放 C909 与 C919；其余机型在图鉴中置灰为“暂不开放”，未开放机型在加载、绘制与保存时都回退到默认开放机型。
  const OPEN_AIRCRAFT = ['c909', 'c919'];
  const isOpen = id => OPEN_AIRCRAFT.includes(String(id).toLowerCase()) && catalog.some(item => item.id === String(id).toLowerCase());
  const defaultId = (catalog.find(item => OPEN_AIRCRAFT.includes(item.id)) || catalog[0]).id;
  const normalize = id => isOpen(id) ? String(id).toLowerCase() : defaultId;
  const get = id => catalog.find(item => item.id === normalize(id));
  // The page shows the AI-generated artwork (`art`) when present; the real photograph under
  // `reference` is kept locally for provenance and shape checking.
  const displayImage = item => item.art?.localImage || item.reference.localImage;
  function load(id, retry) {
    id = normalize(id);
    if (retry && cache.get(id)?.state === 'error') cache.delete(id);
    if (cache.has(id)) return cache.get(id).promise;
    const record = {state: 'loading', image: null, promise: null};
    cache.set(id, record);
    record.promise = new Promise(resolve => {
      const image = new Image();
      let finished = false;
      const finish = state => {
        if (finished) return;
        finished = true; clearTimeout(timer);
        record.state = state; record.image = state === 'ready' ? image : null;
        resolve(record);
        document.dispatchEvent(new CustomEvent('memo:aircraft-photo', {detail:{id, state}}));
      };
      const timer = setTimeout(() => finish('error'), 12000);
      image.onload = () => finish('ready');
      image.onerror = () => finish('error');
      image.src = displayImage(get(id));
    });
    return record.promise;
  }
  async function prepare(tickets) {
    const ids = [...new Set(tickets.filter(d => d.photoStyle !== 'none').map(d => normalize(d.aircraft)))];
    const records = await Promise.all(ids.map(id => load(id, true)));
    const failures = ids.filter((_, i) => records[i].state !== 'ready');
    if (failures.length) throw new Error('飞机照片未能加载：' + failures.map(id=>get(id).name).join('、') + '。可重试或切换纯净票面。');
  }
  function draw(c, data, x, y, width, height) {
    if (data.photoStyle === 'none') return;
    const id = normalize(data.aircraft), record = cache.get(id);
    c.save(); c.beginPath(); c.rect(x, y, width, height); c.clip();
    c.fillStyle = '#eaf0f3'; c.fillRect(x,y,width,height);
    if (record?.state === 'ready') {
      const image = record.image, iw = image.naturalWidth || image.width, ih = image.naturalHeight || image.height;
      const item = get(id);
      // A verified crop only removes empty sky, preserving all aircraft parts. Contain that region;
      // never cover-crop the aircraft to fill a ticket slot.
      let crop = item.art ? item.art.crop : item.artDirection?.crop;
      const band = item.art?.subject;
      if (Array.isArray(band) && band.length === 2 && band.every(Number.isFinite) && band[0] >= 0 && band[1] <= 1 && band[1] > band[0]) {
        // Generated art: trim the sky around the aircraft band so the crop matches this slot's aspect
        // ratio (fills wide slots instead of letterboxing), but never cut into the band + margin.
        const margin = .06, desired = (iw / ih) / (width / height);
        const cropHeight = Math.min(1, Math.max(desired, band[1] - band[0] + 2 * margin));
        const centre = (band[0] + band[1]) / 2;
        crop = [0, Math.max(0, Math.min(1 - cropHeight, centre - cropHeight / 2)), 1, cropHeight];
      }
      const validCrop = Array.isArray(crop) && crop.length === 4 && crop.every(Number.isFinite)
        && crop[0] >= 0 && crop[1] >= 0 && crop[2] > 0 && crop[3] > 0
        && crop[0] + crop[2] <= 1 && crop[1] + crop[3] <= 1;
      const [cx, cy, cw, ch] = validCrop ? crop : [0, 0, 1, 1];
      const sx = cx * iw, sy = cy * ih, sw = cw * iw, sh = ch * ih;
      const scale = Math.min(width / sw, height / sh), w = sw * scale, h = sh * scale;
      c.globalAlpha = data.photoStyle === 'photo' ? 1 : .5;
      c.drawImage(image, sx, sy, sw, sh, x+(width-w)/2, y+(height-h)/2, w, h);
      c.globalAlpha = 1;
      if (data.photoStyle !== 'photo') {
        const wash = c.createLinearGradient(x,y,x,y+height);
        wash.addColorStop(0,'rgba(250,251,250,.30)');wash.addColorStop(.75,'rgba(250,251,250,.10)');wash.addColorStop(1,'rgba(250,251,250,.25)');
        c.fillStyle=wash;c.fillRect(x,y,width,height);
      }
    } else {
      c.fillStyle='#687d87';c.font='500 22px "Microsoft YaHei",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillText(record?.state==='error'?'照片加载失败，可重试或选择纯净票面':'正在载入飞机照片…',x+width/2,y+height/2);
      if (!record) load(id);
    }
    c.restore();
  }
  window.MemoAircraftPhotos = {catalog, defaultId, normalize, isOpen, get, displayImage, load, prepare, draw, status:id=>cache.get(normalize(id))?.state||'idle'};
})();
