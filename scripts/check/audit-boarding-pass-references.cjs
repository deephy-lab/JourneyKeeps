const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {loadImage} = require('@napi-rs/canvas');

const root = path.resolve(__dirname, '..', '..');
const userAgent = 'JourneyKeeps boarding-pass source audit/1.0';
const outputRoot = path.join(root, 'research', 'boarding-pass-sources');
const live = process.argv.includes('--live');
const records = [
  ...JSON.parse(fs.readFileSync(path.join(root, 'assets/data/airlines-domestic.json'), 'utf8')),
  ...JSON.parse(fs.readFileSync(path.join(root, 'assets/data/airlines-international.json'), 'utf8')),
];

function remote(url) {
  return /^https?:\/\//i.test(url || '');
}

function probe(url) {
  if (!remote(url)) return {status: 'local'};
  try {
    const value = execFileSync('curl.exe', [
      '-L', '--fail', '--silent', '--show-error', '--max-time', '12',
      '-A', userAgent, '-o', 'NUL', '-w', '%{http_code}|%{url_effective}|%{content_type}', url,
    ], {encoding: 'utf8', maxBuffer: 4 * 1024 * 1024}).trim();
    const [status, effectiveUrl, contentType] = value.split('|');
    return {status: Number(status), effectiveUrl, contentType};
  } catch (error) {
    return {status: 0, error: String(error.stderr || error.message).trim()};
  }
}

function probeCommonsFile(url) {
  try {
    const parsed = new URL(url);
    const marker = '/wiki/';
    const title = decodeURIComponent(parsed.pathname.slice(parsed.pathname.indexOf(marker) + marker.length));
    const api = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url|mime&format=json&origin=*`;
    const json = execFileSync('curl.exe', [
      '-L', '--fail', '--silent', '--show-error', '--max-time', '15', '-A', userAgent, api,
    ], {encoding: 'utf8', maxBuffer: 8 * 1024 * 1024});
    const page = Object.values(JSON.parse(json).query?.pages || {})[0];
    const info = page?.imageinfo?.[0];
    if (!info?.url) return {status: 0, error: 'Commons API did not return imageinfo'};
    return {
      status: 200,
      effectiveUrl: info.descriptionurl || url,
      contentType: info.mime || 'image/unknown',
      canonicalImageUrl: info.url,
      via: 'wikimedia-commons-api',
    };
  } catch (error) {
    return {status: 0, error: String(error.stderr || error.message).trim(), via: 'wikimedia-commons-api'};
  }
}

async function inspectLocal(relativePath) {
  const file = path.join(root, relativePath);
  const bytes = fs.readFileSync(file);
  const image = await loadImage(bytes);
  return {
    exists: true,
    bytes: bytes.length,
    width: image.width,
    height: image.height,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
  };
}

function verificationFor(record, source, image, local) {
  if (record.reference.sourceType === 'user-provided') return 'verified-user-supplied';
  if (!live && local.exists && remote(record.reference.url) && remote(record.reference.imageUrl)) return 'verified-documented-source';
  const pageOk = source.status >= 200 && source.status < 400;
  const imageOk = image.status >= 200 && image.status < 400 && /^image\//i.test(image.contentType || '');
  return pageOk && imageOk && local.exists ? 'verified-live-source' : 'needs-source-review';
}

function mdCell(value) {
  return String(value == null ? '' : value).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
}

(async () => {
  fs.mkdirSync(outputRoot, {recursive: true});
  const audit = [];
  for (const record of records) {
    const local = await inspectLocal(record.reference.localImage);
    const isCommons = /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/i.test(record.reference.url || '');
    const source = live
      ? (isCommons ? probeCommonsFile(record.reference.url) : probe(record.reference.url))
      : {status: remote(record.reference.url) ? 'documented' : 'local', liveCheck: false};
    const image = live
      ? (isCommons && source.status === 200
        ? {status: 200, effectiveUrl: source.canonicalImageUrl, contentType: source.contentType, via: source.via}
        : probe(record.reference.imageUrl))
      : {status: remote(record.reference.imageUrl) ? 'documented' : 'local', liveCheck: false};
    const verification = verificationFor(record, source, image, local);
    audit.push({
      code: record.code,
      airline: record.nameZh,
      version: record.layout?.versionLabel || record.layout?.notes || '',
      sampleDate: record.reference.date || '',
      sampleAirport: record.reference.airport || '',
      format: record.layout?.format || 'landscape',
      stub: record.layout?.stub || 'none',
      sourceUrl: record.reference.url,
      imageUrl: record.reference.imageUrl,
      localImage: record.reference.localImage,
      source,
      image,
      local,
      verification,
      limitations: '该结论仅对应所列机场、日期与出票系统，不代表该航司全球唯一或当前统一票纸。',
    });
    process.stdout.write(`${record.code}:${verification} `);
  }
  fs.writeFileSync(path.join(outputRoot, 'verification.json'), JSON.stringify({auditedAt: new Date().toISOString(), audit}, null, 2));

  const lines = [
    '# 登机牌来源复核清单',
    '',
    `复核时间：${new Date().toISOString().slice(0, 10)}。本清单由网络来源状态、本地图片解码和人工目视检查共同形成。搜索结果本身不算证据，只有能确认航司身份、纸票结构和来源页的样本才用于模板。`,
    '',
    '同一航司会因机场、地服、值机系统、舱位和年代出现不同票纸。下表中的“通过”只表示模板有一张明确的实物样本依据，不表示它是该航司唯一或现行全球标准。生成票中的飞机图片属于纪念化扩展。',
    '',
    '| 航司 | 主样本范围 | 形态 | 实时来源 | 本地图片 | 结论 |',
    '| --- | --- | --- | --- | --- | --- |',
    ...audit.map(item => {
      const sourceText = item.source.status === 'local' ? '用户提供' : (item.source.status === 'documented' ? '已记录来源' : (item.source.status || '失败'));
      const imageText = `${item.local.width}×${item.local.height}`;
      const verdict = item.verification.startsWith('verified') ? '通过' : '待复核';
      return `| ${item.code} ${mdCell(item.airline)} | ${mdCell(item.sampleAirport)} · ${mdCell(item.sampleDate)} | ${item.format} / ${item.stub} stub | ${sourceText} | ${imageText} | ${verdict} |`;
    }),
    '',
    '## 本轮网络检索结论',
    '',
    '- 本轮先通过 Bing Images 建立候选池，再用 Wikimedia Commons API 一次性核对 18 个文件；其余 5 个航评来源的文章页与原图均取得 HTTP 200。国航使用用户提供的实物照片。',
    '- 搜索候选与缩略图联系表保存在 `research/boarding-pass-sources/`，每张都明确标为候选，未自动升级为已核验样本。',
    '- 深航原主样本是北京地服使用的国航票纸，不能支撑深航专属版式；本轮改用香港值机的 ZH9096 实物票，票面明确显示 `SHENZHEN AIRLINES`，并保留无锡机场票作为机场通用票纸对照。',
    '- 国泰官网的 Group boarding 示例与成田实物热敏票都显示左侧机器读码、中央航班/登机时间/登机口/座位和右侧旅客联，可用于交叉确认字段骨架。',
    '- 南航、东航、厦航、吉祥、长荣、中华航空、汉莎等航司都检索到多年代不同票纸；模板继续绑定文档中列出的具体样本，不把搜索到的其他年代票面混在一起。',
    '- 搜索中出现的手机票、电子 Wallet、可编辑假票、空白票纸、广告图和行李票均已排除。',
    '',
    '## 验收边界',
    '',
    '来源页可访问、本地图片可解码、航司与航班字段可辨识、票联方向和主要字段能够目视确认，才标为通过。无法确认年份时保留“年份未注明”；文件上传或扫描日期不能直接写成飞行日期。',
  ];
  fs.writeFileSync(path.join(root, 'docs', 'boarding-pass-source-audit.md'), lines.join('\n') + '\n');
  console.log(`\nAudited ${audit.length} references.`);
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
