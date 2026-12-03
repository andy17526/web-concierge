// Run locally only: source PDFs are never served to visitors.
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const { catalog } = require('../lib/catalog');
const pdfjs = require('pdfjs-dist/legacy/build/pdf.js');

async function extractPhotograph(source, firstPage = 1) {
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(source),
    isEvalSupported: false,
    useWorkerFetch: false
  }).promise;
  try {
    for (let number = firstPage; number <= doc.numPages; number += 1) {
      const page = await doc.getPage(number);
      const ops = await page.getOperatorList();
      for (let i = 0; i < ops.fnArray.length; i += 1) {
        const op = ops.fnArray[i];
        const arg = ops.argsArray[i] && ops.argsArray[i][0];
        let image = null;
        if (op === pdfjs.OPS.paintInlineImageXObject) image = arg;
        if (op === pdfjs.OPS.paintImageXObject) {
          // Do not wait on an unresolved object: it can be a mask or live in
          // the other pool. The Telegram helper is intentionally left intact.
          if (page.objs.has(arg)) image = page.objs.get(arg);
          else if (page.commonObjs.has(arg)) image = page.commonObjs.get(arg);
        }
        if (!image || image.width < 600 || image.height < 300 || !image.data) continue;
        if (![pdfjs.ImageKind.RGB_24BPP, pdfjs.ImageKind.RGBA_32BPP].includes(image.kind)) continue;
        const png = new PNG({ width: image.width, height: image.height });
        const channels = image.kind === pdfjs.ImageKind.RGB_24BPP ? 3 : 4;
        for (let pixel = 0; pixel < image.width * image.height; pixel += 1) {
          png.data[pixel * 4] = image.data[pixel * channels];
          png.data[pixel * 4 + 1] = image.data[pixel * channels + 1];
          png.data[pixel * 4 + 2] = image.data[pixel * channels + 2];
          png.data[pixel * 4 + 3] = channels === 4 ? image.data[pixel * 4 + 3] : 255;
        }
        return PNG.sync.write(png);
      }
    }
    return null;
  } finally {
    await doc.destroy();
  }
}

async function main() {
  const target = path.join(__dirname, '..', 'assets', 'catalog');
  fs.mkdirSync(target, { recursive: true });
  for (const row of catalog) {
    const source = fs.readFileSync(path.join(__dirname, '..', 'PDFs', row.sourceFile));
    // Brochure covers can be composites, decorative backgrounds or even carry
    // an inconsistent property name. These pages were reviewed manually.
    const firstPages = { 'can-goi': 3, 'villa-alen': 3, 'villa-bali': 3, 'can-bellotera': 4 };
    const image = await extractPhotograph(source, firstPages[row.slug] || 1);
    if (!image) throw new Error(`No suitable photograph found for ${row.slug}`);
    fs.writeFileSync(path.join(target, `${row.slug}.png`), image);
    console.log(`${row.slug}: photograph extracted`);
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
