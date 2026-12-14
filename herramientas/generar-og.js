// Genera site/og-image.jpg (vista previa de WhatsApp) a partir de la propia web.
// Uso (desde la raíz del repo, con Playwright instalado):
//   python3 -m http.server 8765 --directory site &   node herramientas/generar-og.js
const { chromium } = require("playwright");
const path = require("path");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto(process.env.OG_URL || "http://localhost:8765/", { waitUntil: "networkidle" });
  await p.addStyleTag({ content: `
    .hero-ground,.ribbon-nav,main,.footer,.fireflies,.door-hint,.skip,body::before{display:none!important}
    .hero{height:630px;padding-top:34px}
    .hero-name{font-size:62px}
    .hero-pre{font-size:26px}
    .scene{--w:760px;margin-top:-150px}
    .og-tag{position:absolute;left:0;right:0;bottom:22px;text-align:center;z-index:5;font:italic 600 28px 'EB Garamond',serif;color:#fbf2da;text-shadow:0 2px 6px rgba(0,0,0,.7)}
  `});
  await p.evaluate(() => {
    document.querySelector(".door").classList.add("open");
    const t = document.createElement("div");
    t.className = "og-tag";
    t.textContent = "✦ Estás invitado · Apúntate a la Compañía ✦";
    document.querySelector(".hero").appendChild(t);
  });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(__dirname, "..", "site", "og-image.jpg"), type: "jpeg", quality: 86, clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await b.close();
})();
