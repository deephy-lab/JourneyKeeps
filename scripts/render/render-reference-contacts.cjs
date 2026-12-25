const fs = require('node:fs');
const path = require('node:path');
const {createCanvas, loadImage} = require('@napi-rs/canvas');

const root = path.resolve(__dirname, '..', '..');
const output = path.join(root, 'checks', '2026-10-01');

async function render(input, fileName) {
  const records = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'data', input), 'utf8'));
  const columns = 3, cardWidth = 600, cardHeight = 430;
  const canvas = createCanvas(cardWidth * columns, cardHeight * Math.ceil(records.length / columns));
  const context = canvas.getContext('2d');
  context.fillStyle = '#edf1f2'; context.fillRect(0, 0, canvas.width, canvas.height);

  for (let index = 0; index < records.length; index++) {
    const record = records[index], x = index % columns * cardWidth, y = Math.floor(index / columns) * cardHeight;
    context.fillStyle = '#fff'; context.fillRect(x + 10, y + 10, cardWidth - 20, cardHeight - 20);
    context.fillStyle = '#29424a'; context.font = '600 25px "Microsoft YaHei", Arial';
    context.fillText(record.code + ' ' + record.nameZh, x + 26, y + 45);
    context.fillStyle = '#697980'; context.font = '400 17px "Microsoft YaHei", Arial';
    const scope = [record.reference.airport, record.reference.date].filter(Boolean).join(' · ');
    context.fillText(scope, x + 26, y + 74, cardWidth - 52);

    const image = await loadImage(path.join(root, record.reference.localImage));
    const box = {x:x + 26, y:y + 94, width:cardWidth - 52, height:cardHeight - 122};
    const scale = Math.min(box.width / image.width, box.height / image.height);
    const width = image.width * scale, height = image.height * scale;
    context.fillStyle = '#f4f5f2'; context.fillRect(box.x, box.y, box.width, box.height);
    context.drawImage(image, box.x + (box.width - width) / 2, box.y + (box.height - height) / 2, width, height);
  }
  fs.writeFileSync(path.join(output, fileName), canvas.toBuffer('image/jpeg', 88));
}

(async () => {
  fs.mkdirSync(output, {recursive:true});
  await render('airlines-domestic.json', 'domestic-reference-contact.jpg');
  await render('airlines-international.json', 'international-reference-contact.jpg');
  console.log('Rendered domestic and international reference contacts.');
})().catch(error => { console.error(error); process.exitCode = 1; });
