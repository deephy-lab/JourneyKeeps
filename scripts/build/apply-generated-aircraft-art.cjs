// Attach the AI-generated display artwork (`art`) to every aircraft record in assets/data/aircraft-models.json.
// The real photograph under `reference` (author / license / localImage) is left untouched and stays on disk.
// Re-run after regenerating images: node scripts/build/apply-generated-aircraft-art.cjs
const fs = require('node:fs');
const path = require('node:path');
const { loadImage, createCanvas } = require('@napi-rs/canvas');

const root = path.resolve(__dirname, '..', '..');
const dataPath = path.join(root, 'assets', 'data', 'aircraft-models.json');
const generatedAt = '2026-12-25';
const generator = 'gpt-image-2.6-sunburst';

// Locate the aircraft vertically. The aircraft is centred, so the left and right image edges of every
// row are sky; a pixel counts as subject when it differs from that row's edge colour (this tolerates
// vertical sky gradients). Returns [top, bottom] as fractions of the image height, or null when
// nothing is detected.
async function detectSubjectBand(image) {
  const w = 320, h = Math.max(1, Math.round(image.height * w / image.width));
  const canvas = createCanvas(w, h), context = canvas.getContext('2d');
  context.drawImage(image, 0, 0, w, h);
  const data = context.getImageData(0, 0, w, h).data;
  const pixel = (x, y) => { const i = (y * w + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
  const edge = Math.max(2, Math.round(w * 0.03));
  const rows = [];
  for (let y = 0; y < h; y++) {
    const sky = [0, 0, 0];
    let n = 0;
    for (let x = 0; x < edge; x++) for (const p of [pixel(x, y), pixel(w - 1 - x, y)]) { sky[0] += p[0]; sky[1] += p[1]; sky[2] += p[2]; n++; }
    const skyRgb = sky.map(v => v / n);
    let different = 0;
    for (let x = edge; x < w - edge; x++) {
      const p = pixel(x, y);
      if (Math.abs(p[0] - skyRgb[0]) + Math.abs(p[1] - skyRgb[1]) + Math.abs(p[2] - skyRgb[2]) > 50) different++;
    }
    rows.push(different / (w - 2 * edge));
  }
  const isSubject = share => share > 0.01;
  const first = rows.findIndex(isSubject);
  const last = rows.length - 1 - [...rows].reverse().findIndex(isSubject);
  if (first < 0 || last < first) return null;
  return [first / h, (last + 1) / h];
}

const STYLE = 'Photorealistic aviation photograph, side view, entire aircraft fully in frame and centered, flying against a vivid deep blue sky with a subtle gradient, bright natural sunlight, crisp detail, realistic proportions. Clean livery, no readable text, no brand logos, no watermark, no people.';
const PROMPTS = {
  'c909': 'COMAC ARJ21 / C909 regional jet: short fuselage, T-tail, two engines mounted on the rear fuselage sides, swept wings with upturned wingtips. Livery white with red and blue accents.',
  'c919': 'COMAC C919 narrow-body airliner: single-aisle fuselage, two large high-bypass underwing engines, upturned wingtips, four-panel cockpit windshield. Livery white with red and blue accents.',
  'a320neo': 'Airbus A320neo narrow-body airliner: relatively short fuselage, very large underwing engine nacelles, tall sharklet wingtips. Livery deep blue and white.',
  'a321neo': 'Airbus A321neo narrow-body airliner: noticeably long fuselage, two underwing engines, sharklet wingtips, a long row of cabin windows. Livery vivid pink and light purple.',
  'a330-300': 'Airbus A330-300 wide-body airliner: long wide fuselage, two underwing engines, traditional upward-canted wingtip fences. Livery white with dark navy and red accents.',
  'a350-900': 'Airbus A350-900 wide-body airliner: distinctive black cockpit window mask surrounding the windshield, gracefully curved upward-swept wingtips, rounded nose, two underwing engines. Livery white with a deep maroon tail.',
  'a380-800': 'Airbus A380-800 double-deck four-engine wide-body airliner: two full-length rows of windows along the entire fuselage, four underwing engines, massive broad wings, thick fuselage. Livery white with red and gold accents.',
  'b737-800': 'Boeing 737-800 narrow-body airliner: classic 737 nose, two underwing engines, blended upturned winglets. Livery white with dark navy and red accents.',
  'b747-400': 'Boeing 747-400 four-engine wide-body airliner: iconic upper-deck hump at the front, four underwing engines, upward-canted winglets on the wingtips. Livery white with a dark navy tail.',
  'b777-300er': 'Boeing 777-300ER wide-body airliner: very long wide fuselage, two extremely large-diameter engines, six-wheel main landing gear bogies, swept wingtips. Livery white with blue and red accents.',
  'b787-9': 'Boeing 787-9 Dreamliner wide-body airliner: smooth long fuselage, raked wingtips sweeping upward, two underwing engines, smooth rounded nose. Livery white with a black tail.',
  'e190': 'Embraer E190 regional jet: slim short fuselage, two underwing engines, conventional tail, upturned wingtips. Livery light blue and white.',
  'a220-300': 'Airbus A220-300 small narrow-body airliner: rounded nose with five cockpit windshield panels, two underwing engines, upturned wingtips, compact narrow-body proportions. Livery white and blue.',
  'a330-900': 'Airbus A330-900neo wide-body twin-engine airliner: new composite swept wingtips with extended wingspan, A330 family cockpit profile, long wide fuselage, two underwing engines. Livery white and blue.',
  'a340-600': 'Airbus A340-600 four-engine wide-body airliner: extremely long slender wide-body fuselage, four underwing engines, a center main landing gear under the belly, traditional upward-canted winglets. Livery white with a dark navy tail.',
  'b737-max8': 'Boeing 737 MAX 8 narrow-body airliner: flat-bottomed engine nacelles with chevron serrated trailing edges, distinctive split "Advanced Technology" winglets, classic 737 nose. Livery white with blue and red accents.',
  'b747-8i': 'Boeing 747-8 Intercontinental four-engine wide-body airliner: iconic upper-deck hump stretched longer than earlier 747s, longer fuselage, four underwing engines, raked swept wingtips. Livery white with a dark navy tail.',
  'b777-9': 'Boeing 777-9 (777X) ultra-long twin-engine wide-body airliner: extremely long wide fuselage, huge GE9X engines with chevron serrated trailing edges, slender long composite wings with folding wingtips. Livery white with dark blue accents.',
  'e195-e2': 'Embraer E195-E2 regional jet: long slender fuselage, noticeably oversized underwing engines, smooth swept wingtips without winglets. Livery dark navy and white.',
  'crj900': 'Bombardier CRJ900 regional jet: slender fuselage, T-tail, two engines mounted on the rear fuselage sides, low-mounted wings with upturned winglets. Livery white with dark navy and yellow accents.',
  'atr72-600': 'ATR 72-600 turboprop regional airliner: high-mounted straight wings, two turboprop engines with six-blade propellers, T-tail, slender fuselage, main landing gear pods under the fuselage. Livery white and blue.'
};

(async () => {
  const models = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  for (const model of models) {
    const prompt = PROMPTS[model.id];
    if (!prompt) throw new Error('No prompt recorded for ' + model.id);
    const localImage = `assets/images/aircraft/art/${model.id}.jpg`;
    const image = await loadImage(path.join(root, localImage));
    const subject = await detectSubjectBand(image);
    // `art` is appended after `reference` and `artDirection`, keeping the real photo provenance first.
    model.art = {
      type: 'ai-generated',
      generator,
      generatedAt,
      localImage,
      width: image.width,
      height: image.height,
      // Vertical extent of the aircraft (fractions of height); the ticket renderer crops the sky
      // around this band to fit each ticket slot without ever cutting the aircraft.
      subject,
      prompt: `${prompt} ${STYLE}`,
      note: '页面图鉴与票面底图使用本 AI 生成图；reference 中的实拍照片仍保留在本地，仅作来源与外形核对。涂装为示意配色，不代表任何航司。'
    };
    console.log(`${model.id.padEnd(10)} ${image.width}x${image.height}  aircraft band ${subject ? subject.map(v => v.toFixed(2)).join('–') : 'not detected'}`);
  }
  fs.writeFileSync(dataPath, JSON.stringify(models, null, 2) + '\n');
  console.log(`Attached generated art to ${models.length} aircraft records.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
