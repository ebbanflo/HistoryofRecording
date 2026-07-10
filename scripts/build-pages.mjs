import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const clientDir = path.join(root, "dist", "client");
const workerPath = path.join(root, "dist", "server", "index.js");
const outputDir = path.join(root, "pages-dist");
const basePath = (process.env.PAGES_BASE_PATH ?? "/HistoryofRecording").replace(/\/$/, "");
const publicOrigin = process.env.PAGES_ORIGIN ?? "https://ebbanflo.github.io";
const publicUrl = `${publicOrigin}${basePath}/`;

await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });
await cp(clientDir, outputDir, { recursive: true });

const workerUrl = pathToFileURL(workerPath);
workerUrl.searchParams.set("pages-export", `${Date.now()}`);
const { default: worker } = await import(workerUrl.href);
const response = await worker.fetch(
  new Request(`http://localhost${basePath}/`, { headers: { accept: "text/html" } }),
  { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
  { waitUntil() {}, passThroughOnException() {} },
);

if (!response.ok) throw new Error(`Static render failed with ${response.status}`);

let html = await response.text();
html = html
  .replace("<head>", `<head><base href="${publicUrl}"><link rel="canonical" href="${publicUrl}">`)
  .replaceAll("http://localhost:3000/", publicUrl)
  .replaceAll("http://localhost/", publicUrl)
  .replaceAll('href="/assets/', `href="${basePath}/assets/`)
  .replaceAll('src="/assets/', `src="${basePath}/assets/`)
  .replaceAll("url(/assets/", `url(${basePath}/assets/`)
  .replaceAll('url("/assets/', `url("${basePath}/assets/`)
  .replaceAll("url('/assets/", `url('${basePath}/assets/`);

const assetDir = path.join(outputDir, "assets");
for (const file of await readdir(assetDir)) {
  if (!file.endsWith(".css")) continue;
  const cssPath = path.join(assetDir, file);
  const css = await readFile(cssPath, "utf8");
  await writeFile(
    cssPath,
    css
      .replaceAll("url(/assets/", `url(${basePath}/assets/`)
      .replaceAll('url("/assets/', `url("${basePath}/assets/`)
      .replaceAll("url('/assets/", `url('${basePath}/assets/`),
  );
}

await Promise.all([
  writeFile(path.join(outputDir, "index.html"), html),
  writeFile(path.join(outputDir, "404.html"), html),
  writeFile(path.join(outputDir, ".nojekyll"), ""),
]);

console.log(`GitHub Pages export created at ${outputDir}`);
