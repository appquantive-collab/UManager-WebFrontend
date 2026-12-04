// Generate every platform's branding from the supplied master. Run npm run brand:generate in web.
import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.resolve(web, "..");
const pub = path.join(web, "public");
const native = path.join(root, "voicemunshi-app");
const BG = "#ffffff";
const master = await readFile(path.join(web, "branding/VoiceMunshi Namaste Logo Badge.png"));
const resized = size => launcherImage(size, size, true);
async function output(file, data) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
}
// Preserve the complete supplied badge, including its wordmark. The source has
// stray transparent/white pixels beyond its circular edge; clip only that rim.
const badge = await sharp(master).extract({ left: 13, top: 17, width: 1220, height: 1220 }).png().toBuffer();
const LAUNCHER_BG = "#FDE9DF";
async function launcherImage(size, visibleDiameter = size, circle = false) {
  const inset = (size - visibleDiameter) / 2;
  const background = circle ? "" : `<rect width="${size}" height="${size}" fill="${LAUNCHER_BG}"/>`;
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><clipPath id="badge"><circle cx="${size / 2}" cy="${size / 2}" r="${visibleDiameter / 2}"/></clipPath></defs>${background}<g clip-path="url(#badge)"><rect width="${size}" height="${size}" fill="${LAUNCHER_BG}"/><image x="${inset}" y="${inset}" width="${visibleDiameter}" height="${visibleDiameter}" href="data:image/png;base64,${badge.toString("base64")}"/></g></svg>`);
  const rendered = sharp(svg);
  return (circle ? rendered : rendered.removeAlpha()).png().toBuffer();
}
for (const size of [16, 32, 48, 64, 180, 192, 512, 1024]) {
  await output(path.join(pub, `logo-${size}.png`), await resized(size));
}
const png512 = await resized(512);
await output(path.join(pub, "logo.png"), png512);
await output(path.join(pub, "logo.svg"), `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><title>VoiceMunshi logo</title><image width="512" height="512" href="data:image/png;base64,${png512.toString("base64")}"/></svg>\n`);
await output(path.join(pub, "logo-maskable-512.png"), await launcherImage(512, 512 * 0.8));
for (const size of [180, 192, 512]) {
  await output(path.join(pub, `app-icon-${size}.png`), await launcherImage(size, size, size !== 180));
}
await output(path.join(pub, "app-icon-maskable-512.png"), await launcherImage(512, 512 * 0.8));

// ICO with PNG-compressed entries for desktop browsers and shortcuts.
const icoSizes = [16, 32, 48, 64, 256];
const icoImages = await Promise.all(icoSizes.map(resized));
const header = Buffer.alloc(6 + icoImages.length * 16);
header.writeUInt16LE(1, 2); header.writeUInt16LE(icoImages.length, 4);
let offset = header.length;
icoImages.forEach((image, index) => {
  const at = 6 + index * 16;
  header[at] = icoSizes[index] === 256 ? 0 : icoSizes[index];
  header[at + 1] = header[at];
  header.writeUInt16LE(1, at + 4); header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(image.length, at + 8); header.writeUInt32LE(offset, at + 12);
  offset += image.length;
});
await output(path.join(pub, "favicon.ico"), Buffer.concat([header, ...icoImages]));

// Preserve existing launch-screen dimensions and reuse the borderless portrait.
const splashDir = path.join(pub, "splash");
for (const file of (await readdir(splashDir)).filter(file => file.endsWith(".png"))) {
  const { width, height } = await sharp(path.join(splashDir, file)).metadata();
  const icon = Math.round(Math.min(width, height) * 0.42);
  const image = await sharp({ create: { width, height, channels: 3, background: BG } })
    .composite([{ input: await resized(icon), gravity: "centre" }]).png().toBuffer();
  await output(path.join(splashDir, file), image);
}
for (const name of ["logo-512.png", "logo-maskable-512.png"]) {
  await output(path.join(native, "assets/brand", name), await readFile(path.join(pub, name)));
}
const res = path.join(native, "android/app/src/main/res");
for (const [density, scale] of [["mdpi", 1], ["hdpi", 1.5], ["xhdpi", 2], ["xxhdpi", 3], ["xxxhdpi", 4]]) {
  const launcher = Math.round(48 * scale);
  const round = await launcherImage(launcher, launcher, true);
  await output(path.join(res, `mipmap-${density}/ic_launcher.png`), round);
  await output(path.join(res, `mipmap-${density}/ic_launcher_round.png`), round);
  await output(path.join(res, `mipmap-${density}/ic_launcher_foreground.png`), await launcherImage(Math.round(108 * scale), Math.round(72 * scale)));
  await output(path.join(res, `drawable-${density}/bootsplash_logo.png`), await resized(Math.round(100 * scale)));
}
const appIcons = path.join(native, "ios/VoiceMunshi/Images.xcassets/AppIcon.appiconset");
const contents = JSON.parse(await readFile(path.join(appIcons, "Contents.json"), "utf8"));
for (const image of contents.images) {
  const pixels = Math.round(Number(image.size.split("x")[0]) * Number(image.scale.replace("x", "")));
  image.filename = `logo-${pixels}.png`;
  await output(path.join(appIcons, image.filename), await launcherImage(pixels));
}
await output(path.join(appIcons, "Contents.json"), JSON.stringify(contents, null, 2) + "\n");

// Keep legacy TWA source assets consistent. RN remains the current Android build.
const twa = path.join(root, "android-app/app/src/main/res");
await output(path.join(twa, "mipmap-xxxhdpi/ic_launcher.png"), await launcherImage(192, 192, true));
await output(path.join(twa, "drawable-nodpi/ic_launcher_foreground.png"), await launcherImage(432, 288));
await output(path.join(twa, "drawable-nodpi/splash.png"), await resized(512));
console.log("Generated supplied-logo web, favicon, PWA, splash, Android and iOS assets.");
