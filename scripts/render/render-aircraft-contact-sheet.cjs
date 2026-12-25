const fs = require('node:fs');
const path = require('node:path');
const {createCanvas, loadImage} = require('@napi-rs/canvas');

const root = path.resolve(__dirname, '..', '..');
const models = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'data', 'aircraft-models.json'), 'utf8'));
const columns = 3;
const cardWidth = 600;
const cardHeight = 350;
const canvas = createCanvas(columns * cardWidth, Math.ceil(models.length / columns) * cardHeight);
const context = canvas.getContext('2d');
context.fillStyle = '#edf2f0';
context.fillRect(0, 0, canvas.width, canvas.height);

(async () => {
  for (let index = 0; index < models.length; index++) {
    const model = models[index];
    const x = index % columns * cardWidth;
    const y = Math.floor(index / columns) * cardHeight;
    context.fillStyle = '#fff';
    context.fillRect(x + 10, y + 10, cardWidth - 20, cardHeight - 20);
    // Show what the gallery displays: the AI-generated artwork when present, else the real photograph.
    const image = await loadImage(path.join(root, model.art?.localImage || model.reference.localImage));
    const box = {x: x + 24, y: y + 24, width: cardWidth - 48, height: 246};
    const scale = Math.min(box.width / image.width, box.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    context.drawImage(image, box.x + (box.width - width) / 2, box.y + (box.height - height) / 2, width, height);
    context.fillStyle = '#153b4d';
    context.font = '600 20px "Microsoft YaHei", Arial, sans-serif';
    context.fillText(model.name, x + 26, y + 300);
    context.fillStyle = '#667980';
    context.font = '400 15px "Microsoft YaHei", Arial, sans-serif';
    context.fillText(`${model.maker} · ${model.category}`, x + 26, y + 325);
  }
  fs.writeFileSync(path.join(root, 'assets', 'images', 'aircraft', 'contact-sheet.jpg'), await canvas.encode('jpeg', 88));
  console.log(`Rendered ${models.length} aircraft gallery images.`);
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
