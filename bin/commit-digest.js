#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { collectCommits, createDigest, formatDigest } from "../src/index.js";

const args = parseArgs(process.argv.slice(2));

if (args.help) {
  printHelp();
  process.exit(0);
}

try {
  const commits = collectCommits(process.cwd(), args);
  const digest = createDigest(commits);

  if (args.json) {
    console.log(JSON.stringify(digest, null, 2));
  } else {
    const output = formatDigest(digest);
    if (args.output) {
      const outPath = path.resolve(process.cwd(), args.output);
      fs.writeFileSync(outPath, output);
      console.log(`Commit digest written to ${outPath}`);
    } else {
      process.stdout.write(output);
    }
  }
} catch (error) {
  console.error(`commit-digest: ${error.message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const parsed = { since: "14 days ago", until: undefined, limit: 100, json: false, output: undefined, help: false };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") parsed.help = true;
    else if (arg === "--since") parsed.since = argv[++index];
    else if (arg === "--until") parsed.until = argv[++index];
    else if (arg === "--limit") parsed.limit = Number(argv[++index]);
    else if (arg === "--json") parsed.json = true;
    else if (arg === "--out" || arg === "-o") parsed.output = argv[++index];
    else throw new Error(`Unknown argument: ${arg}`);
  }

  if (!Number.isInteger(parsed.limit) || parsed.limit < 1) {
    throw new Error("--limit expects a positive integer");
  }

  return parsed;
}

function printHelp() {
  console.log(`Usage: commit-digest [options]

Options:
  --since <date>      Start date or git date expression (default: "14 days ago")
  --until <date>      End date or git date expression
  --limit <n>         Maximum commits to inspect (default: 100)
  --json              Print machine-readable JSON
  -o, --out <file>    Write Markdown output to a file
  -h, --help          Show help
`);
}
