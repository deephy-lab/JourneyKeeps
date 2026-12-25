const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const modelsPath = path.join(root, 'assets', 'data', 'aircraft-models.json');
const metadataPath = path.join(root, 'assets', 'images', 'aircraft', 'source-metadata.json');
const docsPath = path.join(root, 'docs', 'aircraft-models.md');
const models = JSON.parse(fs.readFileSync(modelsPath, 'utf8'));
const existingMetadata = fs.existsSync(metadataPath) ? JSON.parse(fs.readFileSync(metadataPath, 'utf8')) : {};

const sourceLabel = reference => {
  const host = new URL(reference.url).hostname;
  if (host.endsWith('airbus.com')) return 'Airbus 官方页面';
  if (host.endsWith('boeing.com')) return 'Boeing 官方页面';
  if (host.endsWith('atr-aircraft.com')) return 'ATR 官方页面';
  return 'Wikimedia Commons 文件说明页';
};

for (const model of models) {
  if (existingMetadata[model.id]) continue;
  existingMetadata[model.id] = {
    url: model.reference.url,
    imageUrl: model.reference.imageUrl,
    licenses: [model.reference.license],
    fields: {
      Date: model.reference.photoDate,
      Source: sourceLabel(model.reference),
      Author: model.reference.author
    },
    description: model.reference.note
  };
}
fs.writeFileSync(metadataPath, JSON.stringify(existingMetadata, null, 2) + '\n');

const lines = [
  '# 飞机图稿与来源',
  '',
  `最近更新：2026-12-25。收录 ${models.length} 个代表性机型，页面图稿为 AI 生成；外形核对依据来自 Airbus、Boeing、ATR 制造商官网，以及 Wikimedia Commons 中可追溯作者和许可的航空摄影作品，来源信息保留在下文。`,
  '',
  '筛选参考图时优先选择机型身份明确、横向构图、机头和尾翼完整的素材。参考图本身不随仓库分发，这里只保留作者、许可与来源链接；制造商官网素材不视作开放许可，Commons 素材保留作者与许可链接。',
  '',
  '参考图中的涂装属于拍摄时的航空公司；页面图稿的涂装为示意配色，不随登机牌航司选项自动变化。选择机型不表示该航司当前运营此型号。',
  '',
  '票面绘制按每张图稿标注的飞机位置裁切多余天空，再等比完整显示飞机，不拉伸机身。',
  '',
  '页面图鉴和票面底图使用 AI 生成的机型图稿（`art.localImage`，位于 `assets/images/aircraft/art/`），涂装为示意配色，不对应任何航司。实拍参考图不随仓库分发；`reference` 字段只记录参考图的作者、许可与来源链接，以及用于外形核对的观察特征。',
  '',
  '## 模板目录',
  '',
  '| ID | 机型 | 制造商 | 类型 | 页面图稿（AI 生成） |',
  '| --- | --- | --- | --- | --- |',
  ...models.map(model => `| \`${model.id}\` | ${model.name} | ${model.maker} | ${model.category} | ${model.art ? `[查看](../${model.art.localImage})` : '—'} |`),
  '',
  '## 图片溯源与辨识特征',
  ''
];

for (const model of models) {
  const reference = model.reference;
  lines.push(
    `### ${model.name}`,
    '',
    reference.note,
    '',
    `- 参考图来源：[${sourceLabel(reference)}](${reference.url}) · [原图链接](${reference.imageUrl})`,
    `- 作者或发布方：${reference.author}；拍摄或发布日期：${reference.photoDate}。`,
    `- 使用条件：${reference.licenseUrl ? `[${reference.license}](${reference.licenseUrl})` : reference.license}。`,
    `- 观察特征：${reference.observations.join('；')}。`,
    ...(model.art ? [`- 页面图稿：\`${model.art.localImage}\`，${model.art.width} × ${model.art.height}，${model.art.generator} 生成于 ${model.art.generatedAt}；飞机位于画面高度 ${Math.round(model.art.subject?.[0] * 100)}%–${Math.round(model.art.subject?.[1] * 100)}% 处，提示词见数据文件的 \`art.prompt\`。`] : []),
    ''
  );
}

lines.push(
  '## 使用与更新',
  '',
  '数据入口为 `assets/data/aircraft-models.json`。`npm run build:aircraft-docs` 会重建本文档；`npm run render:aircraft` 生成页面图稿总览。',
  '',
  'Airbus 与 Boeing 产品页提供机型规格与媒体图片；Embraer E195-E2 官网用于核对产品命名，外形核对采用 Commons 侧视实拍；CRJ900 现已停产，采用可追溯的航空摄影作品。',
  '',
  '照片源页存在历史日期、原型机涂装和历史航司涂装，不能据此推断当前航司机队。Boeing 777-9 属 777X 系列，图片为制造商测试机；不表示已由票面所选航司执飞。',
  '',
  `![${models.length} 款机型页面图稿总览（AI 生成）](../assets/images/aircraft/contact-sheet.jpg)`,
  '',
  ''
);
fs.writeFileSync(docsPath, lines.join('\n'));
console.log(`Built aircraft source documentation for ${models.length} models.`);
