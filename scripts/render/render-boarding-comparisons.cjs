const fs = require('node:fs');
const path = require('node:path');
const {createCanvas, loadImage} = require('@napi-rs/canvas');
const {createApp, root} = require('../test/test-environment.cjs');

const output = path.join(root, 'checks', '2026-10-01');

function fit(context, image, box) {
  const scale = Math.min(box.width / image.width, box.height / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  context.drawImage(image, box.x + (box.width - width) / 2, box.y + (box.height - height) / 2, width, height);
}

(async () => {
  const app = createApp();
  try {
    const airlines = app.win.MemoAir.getAirlines();
    const aircraft = app.win.MemoAircraftPhotos.catalog;
    await app.win.MemoAir.prepare(aircraft.map(item => ({aircraft: item.id, photoStyle: 'wash'})));
    const columns = 2;
    const cardWidth = 1200;
    const cardHeight = 500;
    const canvas = createCanvas(columns * cardWidth, Math.ceil(airlines.length / columns) * cardHeight);
    const context = canvas.getContext('2d');
    context.fillStyle = '#e9eeee';
    context.fillRect(0, 0, canvas.width, canvas.height);

    for (let index = 0; index < airlines.length; index++) {
      const airline = airlines[index];
      const x = index % columns * cardWidth;
      const y = Math.floor(index / columns) * cardHeight;
      context.fillStyle = '#fff';
      context.fillRect(x + 8, y + 8, cardWidth - 16, cardHeight - 16);
      context.fillStyle = '#173c43';
      context.font = '700 24px "Microsoft YaHei", Arial';
      context.fillText(`${airline.code} ${airline.nameZh} · ${airline.layout.versionLabel || ''}`, x + 24, y + 38);
      context.fillStyle = '#65777b';
      context.font = '16px "Microsoft YaHei", Arial';
      context.fillText('真实参考票样', x + 24, y + 68);
      context.fillText('当前纪念模板', x + 612, y + 68);

      const reference = await loadImage(path.join(root, airline.reference.localImage));
      const rendered = app.canvasFor(app.win.MemoAir.renderToCanvas({
        ...app.win.MemoAir.getData(),
        airline: airline.id,
        flightNo: airline.sample,
        aircraft: aircraft[index % aircraft.length].id,
        photoStyle: 'wash',
      }));
      const left = {x: x + 24, y: y + 84, width: 552, height: 370};
      const right = {x: x + 612, y: y + 84, width: 564, height: 370};
      context.fillStyle = '#f4f5f2'; context.fillRect(left.x, left.y, left.width, left.height);
      context.fillStyle = '#f4f5f2'; context.fillRect(right.x, right.y, right.width, right.height);
      fit(context, reference, left);
      fit(context, rendered, right);
    }
    fs.mkdirSync(output, {recursive: true});
    fs.writeFileSync(path.join(output, 'boarding-reference-vs-template.jpg'), canvas.toBuffer('image/jpeg', 90));
    console.log(`Rendered ${airlines.length} reference/template comparisons.`);
  } finally {
    app.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
