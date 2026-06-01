import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { categorize, createDigest, formatDigest, parseGitLog } from "../src/index.js";

test("categorizes conventional commit subjects", () => {
  assert.equal(categorize("feat(cli): add JSON output"), "features");
  assert.equal(categorize("fix: handle empty log"), "fixes");
  assert.equal(categorize("feat!: change output schema"), "breaking");
  assert.equal(categorize("ci: add workflow"), "maintenance");
});

test("parses git log and creates digest", () => {
  const commits = parseGitLog([
    "abcdef123\tAda\t2026-05-01\tfeat: add digest",
    "123456789\tLin\t2026-05-02\tfix: handle dates"
  ].join("\n"));
  const digest = createDigest(commits);

  assert.equal(digest.total, 2);
  assert.equal(digest.groups.features.length, 1);
  assert.equal(digest.authors.length, 2);
});

test("formats Markdown digest", () => {
  const digest = createDigest(parseGitLog("abcdef123\tAda\t2026-05-01\tfeat: add digest"));
  const markdown = formatDigest(digest);

  assert.match(markdown, /Highlights/);
  assert.match(markdown, /Features/);
});

test("CLI help renders", () => {
  const bin = fileURLToPath(new URL("../bin/commit-digest.js", import.meta.url));
  const output = execFileSync(process.execPath, [bin, "--help"], { encoding: "utf8" });

  assert.match(output, /Usage: commit-digest/);
});
