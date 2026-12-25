const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const modelsPath = path.join(root, 'assets', 'data', 'aircraft-models.json');
const metadataPath = path.join(root, 'assets', 'aircraft-references', 'source-metadata.json');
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
  '# 飞机照片模板与来源',
  '',
  `最近更新：2026-10-02。已下载并逐图检查 ${models.length} 个代表性机型。素材来自 Airbus、Boeing、ATR 制造商官网，以及 Wikimedia Commons 中可追溯作者和许可的航空摄影作品；现有部分 Commons 条目还保留了 Airliners.net 原始摄影链接。`,
  '',
  '筛选优先级为：机型身份明确、分辨率足够票面输出、背景简洁、横向构图、机头和尾翼完整。制造商官网素材按私人本地项目用途保存并明确标注来源，不把官网发布误写为开放许可；Commons 素材保留作者与许可链接。',
  '',
  '照片中的涂装属于拍摄时的航空公司，不随登机牌航司选项自动变化。选择机型不表示该航司当前运营此型号。这里保存的是机型摄影素材，不是航司机队数据库。',
  '',
  '本地文件统一等比缩放并转为 JPEG，最长边不超过 1800 像素。票面绘制按每张照片的保守裁切范围移除多余天空或地面，再等比完整显示飞机，不拉伸机身。',
  '',
  '自 2026-12-25 起，页面图鉴和票面底图改用 AI 生成的机型图稿（`art.localImage`，位于 `assets/aircraft-references/generated/`），涂装为示意配色，不对应任何航司。下文的实拍照片仍保存在本地，仅作来源与外形核对，`reference` 字段继续记录作者、许可与来源链接。',
  '',
  '## 模板目录',
  '',
  '| ID | 机型 | 制造商 | 类型 | 页面图稿（AI 生成） | 实拍照片（本地保留） |',
  '| --- | --- | --- | --- | --- | --- |',
  ...models.map(model => `| \`${model.id}\` | ${model.name} | ${model.maker} | ${model.category} | ${model.art ? `[查看](../${model.art.localImage})` : '—'} | [查看](../${model.reference.localImage}) |`),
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
    `- 来源：[${sourceLabel(reference)}](${reference.url}) · [本次下载图片](${reference.imageUrl})`,
    `- 作者或发布方：${reference.author}；拍摄或发布日期：${reference.photoDate}。`,
    `- 使用条件：${reference.licenseUrl ? `[${reference.license}](${reference.licenseUrl})` : reference.license}。`,
    `- 本地文件：\`${reference.localImage}\`，${reference.width} × ${reference.height}。`,
    `- 观察特征：${reference.observations.join('；')}。`,
    ...(model.art ? [`- 页面图稿：\`${model.art.localImage}\`，${model.art.width} × ${model.art.height}，${model.art.generator} 生成于 ${model.art.generatedAt}；飞机位于画面高度 ${Math.round(model.art.subject?.[0] * 100)}%–${Math.round(model.art.subject?.[1] * 100)}% 处，提示词见数据文件的 \`art.prompt\`。`] : []),
    ''
  );
}

lines.push(
  '## 使用与更新',
  '',
  '数据入口为 `assets/data/aircraft-models.json`。`npm run fetch:aircraft` 可重新下载本轮新增的制造商和 Commons 素材并统一编码；`npm run build:aircraft-docs` 会重建本文档并补全来源元数据；`npm run render:aircraft` 生成总览图。',
  '',
  'Airbus 与 Boeing 产品页除提供机型规格外，还提供可直接核验的媒体图片；Embraer E195-E2 官网用于核对当前产品命名，但最终采用背景更干净的 Commons 侧视实拍。CRJ900 现已停产，因此采用可追溯的航空摄影作品。JetPhotos、Airliners.net 等平台适合检索涂装和机型候选，但本轮优先保存能够稳定追溯页面、作者和下载地址的素材。',
  '',
  '照片源页存在历史日期、原型机涂装和历史航司涂装，不能据此推断当前航司机队。Boeing 777-9 属 777X 系列，图片为制造商测试机；不表示已由票面所选航司执飞。',
  '',
  `![${models.length} 款机型页面图稿总览（AI 生成）](../assets/aircraft-references/contact-sheet.jpg)`,
  '',
  `![${models.length} 款机型实拍照片总览（本地保留的来源参考）](../assets/aircraft-references/contact-sheet-photos.jpg)`,
  ''
);
fs.writeFileSync(docsPath, lines.join('\n'));
console.log(`Built aircraft source documentation for ${models.length} models.`);
