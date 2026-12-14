// Genera site/og-image.jpg (vista previa de WhatsApp) a partir de la pantalla inicial.
// Uso (desde la raíz del repo, con Playwright instalado):
//   python3 -m http.server 8765 --directory site &   node herramientas/generar-og.cjs
const { chromium } = require("playwright");
const path = require("path");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto(process.env.OG_URL || "http://localhost:8765/", { waitUntil: "networkidle" });
  await p.addStyleTag({ content: `
    .fireflies,.skip{display:none!important}
    .portal-inner{display:grid;grid-template-columns:1fr 330px;grid-template-areas:"eye door" "title door" "hint door";column-gap:90px;align-items:center;text-align:left;max-width:1080px}
    .portal-eyebrow{grid-area:eye;align-self:end;margin:0}
    .portal-title{grid-area:title;font-size:76px;max-width:none;margin:.2em 0}
    .portal-hint{grid-area:hint;align-self:start;margin:0;opacity:1!important}
    .portal-door{grid-area:door;width:300px}
    .door .door-leaf{transform:rotateY(-38deg)}
  `});
  await p.evaluate(() => { document.querySelector(".portal-hint").textContent = "Confirma tu asistencia · Únete a la Compañía"; });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: path.join(__dirname, "..", "site", "og-image.jpg"), type: "jpeg", quality: 86 });
  await b.close();
})();
