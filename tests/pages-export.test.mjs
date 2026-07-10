import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const pagesRoot = new URL("../pages-dist/", import.meta.url);

test("creates a complete GitHub Pages export under the repository path", async () => {
  const html = await readFile(new URL("index.html", pagesRoot), "utf8");

  assert.match(html, /<title>The History of Recording<\/title>/i);
  assert.match(html, /\/HistoryofRecording\/assets\//);
  assert.match(html, /src="media\/edison\.jpg"/);
  assert.match(html, /https:\/\/ebbanflo\.github\.io\/HistoryofRecording\/og\.png/);
  assert.doesNotMatch(html, /http:\/\/localhost/);
  assert.doesNotMatch(html, /(?:href|src)="\/(?:assets|media)\//);

  await Promise.all([
    access(new URL(".nojekyll", pagesRoot)),
    access(new URL("404.html", pagesRoot)),
    access(new URL("og.png", pagesRoot)),
    access(new URL("media/cassette.jpg", pagesRoot)),
  ]);
});
