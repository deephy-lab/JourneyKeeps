const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {createCanvas, loadImage} = require('@napi-rs/canvas');

const root = path.resolve(__dirname, '..', '..');
const outputRoot = path.join(root, 'research', 'boarding-pass-sources');
const candidateRoot = path.join(outputRoot, 'candidates');
const userAgent = 'JourneyKeeps boarding-pass source audit/1.0';

const airlines = [
  ...JSON.parse(fs.readFileSync(path.join(root, 'assets/data/airlines-domestic.json'), 'utf8')),
  ...JSON.parse(fs.readFileSync(path.join(root, 'assets/data/airlines-international.json'), 'utf8')),
];

function decodeEntities(value) {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function cleanText(value = '') {
  return decodeEntities(String(value)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

async function fetchText(url) {
  try {
    const response = await fetch(url, {headers: {'user-agent': userAgent}});
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
    return response.text();
  } catch (error) {
    try {
      return execFileSync('curl.exe', ['-L', '--fail', '--silent', '--show-error', '-A', userAgent, url], {
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
      });
    } catch {
      throw error;
    }
  }
}

async function searchBing(airline) {
  const query = `"${airline.nameEn}" "boarding pass" paper`;
  const url = `https://www.bing.com/images/search?q=${encodeURIComponent(query)}&form=HDRSC3&first=1`;
  const html = await fetchText(url);
  const matches = [...html.matchAll(/\bm="([^"]+)"/g)];
  const seen = new Set();
  const results = [];
  for (const match of matches) {
    let record;
    try {
      record = JSON.parse(decodeEntities(match[1]));
    } catch {
      continue;
    }
    const imageUrl = safeUrl(record.murl);
    const sourcePage = safeUrl(record.purl);
    const thumbnailUrl = safeUrl(record.turl);
    if (!imageUrl || !sourcePage || seen.has(imageUrl)) continue;
    seen.add(imageUrl);
    results.push({
      provider: 'bing-images',
      query,
      title: cleanText(record.t || record.desc || ''),
      sourcePage,
      imageUrl,
      thumbnailUrl,
      status: 'candidate-unverified',
    });
    if (results.length >= 12) break;
  }
  return {searchUrl: url, results};
}

async function searchCommons(airline) {
  const query = `${airline.nameEn} boarding pass`;
  const params = new URLSearchParams({
    action: 'query', generator: 'search', gsrsearch: query, gsrnamespace: '6', gsrlimit: '12',
    prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '900', format: 'json', origin: '*',
  });
  const apiUrl = `https://commons.wikimedia.org/w/api.php?${params}`;
  const data = JSON.parse(await fetchText(apiUrl));
  const results = Object.values(data.query?.pages || {}).map(page => {
    const info = page.imageinfo?.[0] || {};
    const metadata = info.extmetadata || {};
    return {
      provider: 'wikimedia-commons',
      query,
      title: cleanText(page.title?.replace(/^File:/, '') || ''),
      description: cleanText(metadata.ImageDescription?.value || ''),
      date: cleanText(metadata.DateTimeOriginal?.value || metadata.DateTime?.value || ''),
      credit: cleanText(metadata.Credit?.value || metadata.Artist?.value || ''),
      license: cleanText(metadata.LicenseShortName?.value || metadata.UsageTerms?.value || ''),
      sourcePage: info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
      imageUrl: info.url || '',
      thumbnailUrl: info.thumburl || info.url || '',
      status: 'candidate-unverified',
    };
  });
  return {apiUrl, results};
}

function extension(contentType, url) {
  if (/png/i.test(contentType)) return '.png';
  if (/webp/i.test(contentType)) return '.webp';
  if (/gif/i.test(contentType)) return '.gif';
  const ext = path.extname(new URL(url).pathname).toLowerCase();
  return ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
}

async function downloadCandidate(url, baseName) {
  let bytes;
  let type = '';
  try {
    const response = await fetch(url, {headers: {'user-agent': userAgent}});
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    type = response.headers.get('content-type') || '';
    if (!type.startsWith('image/')) throw new Error(`not an image: ${type}`);
    bytes = Buffer.from(await response.arrayBuffer());
  } catch (error) {
    try {
      bytes = execFileSync('curl.exe', ['-L', '--fail', '--silent', '--show-error', '-A', userAgent, url], {
        encoding: null,
        maxBuffer: 32 * 1024 * 1024,
      });
    } catch {
      throw error;
    }
  }
  if (bytes.length < 2500) throw new Error(`image too small: ${bytes.length} bytes`);
  const file = `${baseName}${extension(type, url)}`;
  fs.writeFileSync(file, bytes);
  return path.relative(root, file).replace(/\\/g, '/');
}

async function renderContact(airline, records) {
  const cards = [];
  for (const record of records) {
    if (!record.localImage) continue;
    try {
      cards.push({record, image: await loadImage(path.join(root, record.localImage))});
    } catch (error) {
      record.downloadError = `decode failed: ${error.message}`;
    }
  }
  if (!cards.length) return '';
  const columns = 3;
  const cardWidth = 640;
  const cardHeight = 430;
  const canvas = createCanvas(cardWidth * columns, Math.ceil(cards.length / columns) * cardHeight);
  const context = canvas.getContext('2d');
  context.fillStyle = '#e8eeee';
  context.fillRect(0, 0, canvas.width, canvas.height);
  cards.forEach(({record, image}, index) => {
    const x = index % columns * cardWidth;
    const y = Math.floor(index / columns) * cardHeight;
    context.fillStyle = '#fff';
    context.fillRect(x + 8, y + 8, cardWidth - 16, cardHeight - 16);
    context.fillStyle = '#16363d';
    context.font = '700 24px "Microsoft YaHei", Arial';
    context.fillText(`${airline.code} · ${index + 1} · ${record.provider}`, x + 24, y + 38);
    context.fillStyle = '#4f666b';
    context.font = '16px "Microsoft YaHei", Arial';
    context.fillText(cleanText(record.title).slice(0, 68), x + 24, y + 65, cardWidth - 48);
    const box = {x: x + 24, y: y + 82, width: cardWidth - 48, height: 310};
    context.fillStyle = '#f3f5f3';
    context.fillRect(box.x, box.y, box.width, box.height);
    const scale = Math.min(box.width / image.width, box.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    context.drawImage(image, box.x + (box.width - width) / 2, box.y + (box.height - height) / 2, width, height);
    context.fillStyle = '#9b2c2c';
    context.font = '600 14px "Microsoft YaHei", Arial';
    context.fillText('候选，尚未核验', x + 24, y + 412);
  });
  const file = path.join(outputRoot, `${airline.code}-candidates.jpg`);
  fs.writeFileSync(file, canvas.toBuffer('image/jpeg', 88));
  return path.relative(root, file).replace(/\\/g, '/');
}

async function researchAirline(airline) {
  const target = path.join(candidateRoot, airline.code);
  fs.mkdirSync(target, {recursive: true});
  const searches = await Promise.allSettled([searchCommons(airline), searchBing(airline)]);
  const commons = searches[0].status === 'fulfilled' ? searches[0].value : {error: searches[0].reason.message, results: []};
  const bing = searches[1].status === 'fulfilled' ? searches[1].value : {error: searches[1].reason.message, results: []};
  const records = [...commons.results, ...bing.results];
  for (let index = 0; index < records.length; index++) {
    const record = records[index];
    const url = record.thumbnailUrl || record.imageUrl;
    if (!url) continue;
    try {
      record.localImage = await downloadCandidate(url, path.join(target, String(index + 1).padStart(2, '0')));
    } catch (error) {
      record.downloadError = error.message;
    }
  }
  const contactSheet = await renderContact(airline, records);
  const report = {
    code: airline.code,
    nameZh: airline.nameZh,
    nameEn: airline.nameEn,
    retrieved: new Date().toISOString(),
    warning: 'Search results are candidates only. A human must inspect the image and source page before setting status to verified.',
    existingReference: airline.reference,
    searches: {commons, bing},
    contactSheet,
    candidates: records,
  };
  fs.writeFileSync(path.join(outputRoot, `${airline.code}.json`), JSON.stringify(report, null, 2));
  return report;
}

(async () => {
  fs.mkdirSync(candidateRoot, {recursive: true});
  const reports = [];
  for (const airline of airlines) {
    process.stdout.write(`${airline.code} `);
    reports.push(await researchAirline(airline));
  }
  fs.writeFileSync(path.join(outputRoot, 'index.json'), JSON.stringify(reports, null, 2));
  console.log(`\nSaved ${reports.length} airline research reports to ${path.relative(root, outputRoot)}.`);
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
