// Plays every guided tutorial in a real browser, in English and Spanish, and
// fails at the first step that cannot be done. Run it after changing the
// interface: `npm run check:tutorials`.
//
// Uses the dev server at http://127.0.0.1:5110 when it is running (or
// K511_URL); otherwise it starts one. The browser is Microsoft Edge by
// default; set K511_BROWSER=chrome to use Google Chrome. The tutorials need
// their files in the Object library folder (see scripts/objectLibrary.mjs).
import { chromium } from "playwright-core";
import path from "node:path";
import { root } from "./aliases.mjs";

const speed = Number(process.env.K511_TUTORIAL_SPEED ?? 8);
async function reachable(url) {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

let url = process.env.K511_URL ?? "http://127.0.0.1:5110/";
let server = null;
if (!(await reachable(url))) {
  const { createServer } = await import("vite");
  server = await createServer({
    configFile: path.join(root, "vite.config.ts"),
    server: { port: 5119, strictPort: false, host: "127.0.0.1" },
  });
  await server.listen();
  url = server.resolvedUrls.local[0];
}

const browser = await chromium.launch({
  channel: process.env.K511_BROWSER ?? "msedge",
});
let failed = false;
try {
  const ids = await (async () => {
    const page = await browser.newPage();
    await page.goto(url);
    await page.locator('[data-tour="tutorials"]').click();
    const items = page.locator("[data-tutorial]");
    await items.first().waitFor();
    const list = await items.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("data-tutorial")),
    );
    await page.close();
    // K511_TUTORIALS=zorro,pez checks only those.
    const only = process.env.K511_TUTORIALS?.split(",");
    return only ? list.filter((id) => only.includes(id)) : list;
  })();
  for (const id of ids)
    for (const language of ["en", "es"]) {
      const page = await browser.newPage({
        viewport: { width: 1600, height: 950 },
      });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(url + "?tutorialSpeed=" + speed);
      if (language === "es")
        await page.getByRole("button", { name: "Español" }).click();
      await page.locator('[data-tour="tutorials"]').click();
      await page.locator(`[data-tutorial="${id}"]`).click();
      await page.locator("[data-tutorial-start]").click();
      const layer = page.locator(".tutorial-layer");
      let steps = 0;
      for (;;) {
        await page.waitForFunction(
          () =>
            ["showing", "done", "error"].includes(
              document.querySelector(".tutorial-layer")?.dataset
                .tutorialPhase ?? "",
            ),
          null,
          { timeout: 180000 },
        );
        const phase = await layer.getAttribute("data-tutorial-phase");
        const step = await layer.getAttribute("data-tutorial-step");
        if (phase === "done") {
          console.log(`✓ ${id} (${language}): ${steps} steps`);
          break;
        }
        if (phase === "error") {
          failed = true;
          const message = await page.locator(".tutorial-error").innerText();
          console.error(`✗ ${id} (${language}) at step "${step}": ${message}`);
          break;
        }
        steps++;
        await page.locator("[data-tutorial-next]").click();
      }
      if (errors.length) {
        failed = true;
        console.error(
          `✗ ${id} (${language}) page errors:\n  ` + errors.join("\n  "),
        );
      }
      await page.close();
    }
} finally {
  await browser.close();
  await server?.close();
}
process.exit(failed ? 1 : 0);
