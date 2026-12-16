const fs = require("fs");
const path = require("path");
const NM = "C:/Users/RAKESH/Desktop/GRAV_PROJECT/grav-backend/node_modules/";
const puppeteer = require(NM + "puppeteer");
const QRCode = require(NM + "qrcode");
const ICONS = "C:/Users/RAKESH/Desktop/GRAV_PROJECT/chefo-track/node_modules/lucide-react/dist/esm/icons/";
const dir = __dirname;
const outPdf = process.argv[2];

function icon(name) {
  let src = fs.readFileSync(path.join(ICONS, name + ".mjs"), "utf8");
  const re = src.match(/from '\.\/([a-z0-9-]+)\.mjs'/);
  if (!src.includes("__iconData = {") && re) src = fs.readFileSync(path.join(ICONS, re[1] + ".mjs"), "utf8");
  const m = src.match(/node:\s*(\[[\s\S]*?\n  \])/) || src.match(/node:\s*(\[\[.*\]\])/);
  if (!m) throw new Error("icon parse " + name);
  const node = Function("return " + m[1])();
  const inner = node
    .map(([tag, attrs]) => "<" + tag + " " + Object.entries(attrs).filter(([k]) => k !== "key").map(([k, v]) => `${k}="${v}"`).join(" ") + "/>")
    .join("");
  return `<svg class="i" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
}

(async () => {
  let html = fs.readFileSync(path.join(dir, process.env.BROCHURE || "brochure.html"), "utf8");
  const qr = await QRCode.toString("https://wa.me/919938179834", { type: "svg", margin: 0, color: { dark: "#0d2c57", light: "#ffffff" } });
  html = html.replace("{{qr}}", qr.replace("<svg ", '<svg style="width:34mm;height:34mm;display:block" '));
  const missing = [];
  html = html.replace(/\{\{i:([a-z0-9-]+)\}\}/g, (_, n) => {
    try { return icon(n); } catch (e) { missing.push(n); return ""; }
  });
  if (missing.length) { console.error("missing icons:", [...new Set(missing)].join(", ")); process.exit(2); }
  const built = path.join(dir, "built.html");
  fs.writeFileSync(built, html);

  const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new" });
  const p = await b.newPage();
  await p.goto("file:///" + built.replace(/\\/g, "/"), { waitUntil: "networkidle0", timeout: 120000 });
  await p.evaluate(() => document.fonts.ready);
  const font = await p.evaluate(() => document.fonts.check('800 20px "Plus Jakarta Sans"'));
  console.log("font loaded:", font, "odia:", await p.evaluate(() => document.fonts.check('700 20px "Noto Sans Oriya"', "ଓଡ଼ିଆ")));
  await p.pdf({ path: outPdf, format: "A4", printBackground: true, preferCSSPageSize: true });
  // per-page previews
  await p.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1.4 });
  await p.addStyleTag({ content: "body{background:#fff}" });
  const pages = await p.$$("section.page");
  fs.mkdirSync(path.join(dir, "preview"), { recursive: true });
  for (let i = 0; i < pages.length; i++) await pages[i].screenshot({ path: path.join(dir, "preview", `page${String(i + 1).padStart(2, "0")}.png`) });
  console.log("pages", pages.length);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
