// Re-encode AI-generated aircraft PNG masters (tmp-gen/aircraft) into the JPEG files the page loads.
// Usage: node scripts/encode-generated-images.cjs [--src tmp-gen]
//   aircraft/<id>.png -> assets/aircraft-references/generated/<id>.jpg  (JPEG q90)
const fs = require('node:fs');
const path = require('node:path');
const { loadImage, createCanvas } = require('@napi-rs/canvas');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const srcArg = args.indexOf('--src');
const src = path.resolve(root, srcArg >= 0 ? args[srcArg + 1] : 'tmp-gen');

const targets = [
  { group: 'aircraft', outDir: 'assets/aircraft-references/generated', format: 'jpeg', ext: '.jpg', quality: 90 }
];

(async () => {
  let total = 0;
  for (const target of targets) {
    const inDir = path.join(src, target.group);
    if (!fs.existsSync(inDir)) throw new Error('Missing source dir: ' + inDir);
    const outDir = path.join(root, target.outDir);
    fs.mkdirSync(outDir, { recursive: true });
    const files = fs.readdirSync(inDir).filter(f => f.endsWith('.png')).sort();
    for (const file of files) {
      const image = await loadImage(path.join(inDir, file));
      // Draw through a canvas so the encoder receives raw pixels, then encode.
      const canvas = createCanvas(image.width, image.height);
      canvas.getContext('2d').drawImage(image, 0, 0);
      const outPath = path.join(outDir, path.basename(file, '.png') + target.ext);
      const bytes = await canvas.encode(target.format, target.quality);
      fs.writeFileSync(outPath, bytes);
      total++;
      console.log(`${target.group}/${file} -> ${path.relative(root, outPath)}  ${image.width}x${image.height}  ${(bytes.length / 1024).toFixed(0)} KB`);
    }
  }
  console.log(`Encoded ${total} generated images.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
