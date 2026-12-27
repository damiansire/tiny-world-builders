// The picture of a world in the list of all of them: node scripts/picture.mjs <address of the app> <world>...
// With the app running: node scripts/picture.mjs http://localhost:4200/ floating-islands
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const [address, ...worlds] = process.argv.slice(2),
  folder = new URL('../public/worlds/', import.meta.url),
  [W, H] = [480, 300];
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch(),
  page = await browser.newPage({ viewport: { width: 1280, height: 780 } });
for (const world of worlds) {
  await page.goto(new URL(world, address).href);
  await page.waitForSelector('.stage canvas');
  await page.addStyleTag({ content: 'main > :not(.stage), app-dial { display: none !important }' });
  // Some worlds arrive turning, or are painted little by little.
  await page.waitForTimeout(6000);
  const stage = await page.locator('.stage').boundingBox(),
    width = Math.min(stage.width, (stage.height * W) / H),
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
    [shot, W, H],
  );
  writeFileSync(new URL(`${world}.webp`, folder), Buffer.from(picture, 'base64'));
  console.log(world);
}
await browser.close();
