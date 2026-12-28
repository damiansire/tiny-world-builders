// The pictures of a world: the small one of the list, and the wide one that fills the start page.
// With the app running: node scripts/picture.mjs http://localhost:4200/ floating-islands
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const [address, ...worlds] = process.argv.slice(2),
  folder = new URL('../public/worlds/', import.meta.url),
  SIZES = [
    { end: '', w: 480, h: 300, viewport: { width: 1280, height: 780 } },
    { end: '-wide', w: 1920, h: 960, viewport: { width: 1920, height: 1100 } },
  ];
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch();
for (const world of worlds)
  for (const { end, w, h, viewport } of SIZES) {
    const page = await browser.newPage({ viewport });
    await page.goto(new URL(world, address).href);
    await page.waitForSelector('.stage canvas');
    await page.addStyleTag({
      content: 'main > :not(.stage), app-dial { display: none !important }',
    });
    // Some worlds arrive turning, or are painted little by little.
    await page.waitForTimeout(6000);
    const stage = await page.locator('.stage').boundingBox(),
      width = Math.min(stage.width, (stage.height * w) / h),
      clip = { ...stage, x: stage.x + (stage.width - width) / 2, width },
      shot = (await page.screenshot({ clip })).toString('base64');
    const picture = await page.evaluate(
      async ([png, w, h]) => {
        const img = await createImageBitmap(
            await (await fetch('data:image/png;base64,' + png)).blob(),
          ),
          canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }),
          ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        return canvas.toDataURL('image/webp', 0.82).split(',')[1];
      },
      [shot, w, h],
    );
    writeFileSync(new URL(`${world}${end}.webp`, folder), Buffer.from(picture, 'base64'));
    await page.close();
    console.log(world + end);
  }
await browser.close();
