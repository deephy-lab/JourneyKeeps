const fs = require('node:fs');
const path = require('node:path');
const {createCanvas, loadImage} = require('@napi-rs/canvas');

const root = path.resolve(__dirname, '..', '..');
const outputDir = path.join(root, 'assets', 'images', 'aircraft', 'photos');

const sources = [
  {
    id: 'a220-300',
    url: 'https://mediarenditions.airbus.com/qPjbsNj98brrK3-b-2DK7_22ZH78MVsWrSdND_makpM/resize?src=kpkp%3A%2F%2Fairbus%2F38%2F535%2F535423-4hj3fsdhv6.jpg&w=2560&h=1200&poiX=50&poiY=50&el=true&t=fill-down'
  },
  {
    id: 'a330-900',
    url: 'https://mediarenditions.airbus.com/_DR2598pgdP2oANfw9XNVaPpbEcqHR3fJmNf6ANj4U8/resize?src=kpkp://airbus/38/529/529804-mmlb73r3a6.jpg&w=2560&h=1200&t=fill&f=webp'
  },
  {
    id: 'a340-600',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/73/20251024_Airbus_A340-642_of_Lufthansa_%28D-AIHW%29_on_final_approach_at_HKG.jpg/1920px-20251024_Airbus_A340-642_of_Lufthansa_%28D-AIHW%29_on_final_approach_at_HKG.jpg'
  },
  {
    id: 'b737-max8',
    url: 'https://www.boeing.com/content/theboeingcompany/us/en/commercial/737max/_jcr_content/root/container/section_copy/layout_container/layout_column/gallery/item_1764014556745.coreimg.jpeg/1781558240164/737max-gallery-2-737-8-in-flight.jpeg'
  },
  {
    id: 'b747-8i',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/99/Boeing_747-8i_D-ABYK_on_final_approach_to_Boston_2.jpg/1920px-Boeing_747-8i_D-ABYK_on_final_approach_to_Boston_2.jpg'
  },
  {
    id: 'b777-9',
    url: 'https://www.boeing.com/content/theboeingcompany/us/en/commercial/777x/_jcr_content/root/container/section_2061115427/layout_container/layout_column/gallery/item_1.coreimg.jpeg/1782747175631/777x-gallery-1.jpeg'
  },
  {
    id: 'e195-e2',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/Porter_Airlines_C-GKQK_Embraer_E195-E2_aircraft_at_Tampa_International_Airport.jpg/1920px-Porter_Airlines_C-GKQK_Embraer_E195-E2_aircraft_at_Tampa_International_Airport.jpg'
  },
  {
    id: 'crj900',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/D-ACNA_Lufthansa_CityLine_Bombardier_CRJ-900_FRA.jpg/1920px-D-ACNA_Lufthansa_CityLine_Bombardier_CRJ-900_FRA.jpg'
  },
  {
    id: 'atr72-600',
    url: 'https://www.atr-aircraft.com/wp-content/uploads/2020/06/ATR_small_7.jpg'
  }
];

async function fetchBuffer(url) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          'Accept': 'image/avif,image/webp,image/jpeg,image/*,*/*;q=0.8',
          'User-Agent': 'JourneyKeeps/2.2 aircraft-source-refresh'
        }
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise(resolve => setTimeout(resolve, attempt * 1200));
    }
  }
  throw new Error(`Failed after 3 attempts: ${url}`, {cause: lastError});
}

async function normalize(source) {
  const image = await loadImage(await fetchBuffer(source.url));
  const scale = Math.min(1, 1800 / image.width, 1200 / image.height);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  const target = path.join(outputDir, `${source.id}.jpg`);
  fs.writeFileSync(target, await canvas.encode('jpeg', 88));
  return {id: source.id, width, height, bytes: fs.statSync(target).size};
}

(async () => {
  fs.mkdirSync(outputDir, {recursive: true});
  const results = [];
  const failures = [];
  const warnings = [];
  for (const source of sources) {
    try {
      results.push(await normalize(source));
    } catch (error) {
      const target = path.join(outputDir, `${source.id}.jpg`);
      if (fs.existsSync(target)) {
        const image = await loadImage(target);
        results.push({
          id: source.id,
          width: image.width,
          height: image.height,
          bytes: fs.statSync(target).size,
          cached: true
        });
        warnings.push(`${source.id}: remote refresh failed; kept the verified local image (${error.message})`);
      } else {
        failures.push({id: source.id, error});
      }
    }
  }
  if (results.length) console.log(results.map(item => `${item.id}: ${item.width}x${item.height}, ${item.bytes} bytes${item.cached ? ' (cached)' : ''}`).join('\n'));
  if (warnings.length) console.warn(`Warnings:\n${warnings.join('\n')}`);
  if (failures.length) {
    const details = failures.map(item => `${item.id}: ${item.error.message}`).join('\n');
    throw new Error(`Could not refresh ${failures.length} aircraft image(s):\n${details}`);
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
