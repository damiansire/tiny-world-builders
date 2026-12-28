// The pictures of a world: the one of the README, and those of the start page: a tile, and what fills the screen behind,
// also for a phone that is upright.
// With the app running: node scripts/picture.mjs http://localhost:4200/ floating-islands
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const [address, ...worlds] = process.argv.slice(2),
  folder = new URL('../public/worlds/', import.meta.url),
  VIEWS = [
    { viewport: { width: 1280, height: 780 }, pictures: [['', 480, 300]] },
    {
      viewport: { width: 1920, height: 1100 },
      pictures: [
        ['-wide', 1920, 960],
        ['-tall', 480, 960],
        ['-tile', 480, 480],
      ],
    },
  ];
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch();
for (const world of worlds)
  for (const { viewport, pictures } of VIEWS) {
    const page = await browser.newPage({ viewport });
    await page.goto(new URL(world, address).href);
    await page.waitForSelector('.stage canvas');
    await page.addStyleTag({
      content: 'main > :not(.stage), app-dial { display: none !important }',
    });
    // Some worlds arrive turning, or are painted little by little.
    await page.waitForTimeout(6000);
    const stage = await page.locator('.stage').boundingBox(),
      shot = (await page.screenshot({ clip: stage })).toString('base64');
    for (const [end, w, h] of pictures) {
      const picture = await page.evaluate(
        async ([png, w, h]) => {
          const img = await createImageBitmap(
              await (await fetch('data:image/png;base64,' + png)).blob(),
            ),
            canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }),
            ctx = canvas.getContext('2d'),
            // The middle of the world, with the shape of the picture.
            width = Math.min(img.width, (img.height * w) / h),
            height = (width * h) / w;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, (img.width - width) / 2, 0, width, height, 0, 0, w, h);
          return canvas.toDataURL('image/webp', 0.82).split(',')[1];
        },
        [shot, w, h],
      );
      writeFileSync(new URL(`${world}${end}.webp`, folder), Buffer.from(picture, 'base64'));
      console.log(world + end);
    }
    await page.close();
  }
await browser.close();
