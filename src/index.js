import { execFileSync } from "node:child_process";

const CATEGORY_ORDER = ["breaking", "features", "fixes", "docs", "tests", "maintenance", "other"];

export function collectCommits(cwd, options = {}) {
  const args = [
    "log",
    `--max-count=${options.limit ?? 100}`,
    "--pretty=format:%H%x09%an%x09%ad%x09%s",
    "--date=short"
  ];

  if (options.since) args.push(`--since=${options.since}`);
  if (options.until) args.push(`--until=${options.until}`);

  const output = execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  });

  return parseGitLog(output);
}

export function parseGitLog(output) {
  return (output ?? "")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [hash, author, date, ...subjectParts] = line.split("\t");
      const subject = subjectParts.join("\t");
      return { hash, shortHash: hash.slice(0, 7), author, date, subject, category: categorize(subject) };
    });
}

export function createDigest(commits) {
  const groups = Object.fromEntries(CATEGORY_ORDER.map((category) => [category, []]));
  const authors = new Map();

  for (const commit of commits) {
    groups[commit.category].push(commit);
    authors.set(commit.author, (authors.get(commit.author) ?? 0) + 1);
  }

  return {
    total: commits.length,
    authors: [...authors.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    groups,
    highlights: buildHighlights(groups),
    generatedAt: new Date().toISOString()
  };
}

export function formatDigest(digest) {
  const lines = [
    "# Commit Digest",
    "",
    `Generated from ${digest.total} commits.`,
    "",
    "## Highlights",
    "",
    ...formatList(digest.highlights, (item) => `- ${item}`),
    "",
    "## Contributors",
    "",
    ...formatList(digest.authors, (author) => `- ${author.name}: ${author.count} commits`)
  ];

  for (const category of CATEGORY_ORDER) {
    const commits = digest.groups[category];
    if (!commits.length) continue;
    lines.push("", `## ${title(category)}`, "");
    lines.push(...commits.map((commit) => `- ${commit.subject} (${commit.shortHash}, ${commit.author})`));
  }

  return `${lines.join("\n")}\n`;
}

export function categorize(subject) {
  const lower = subject.toLowerCase();
  if (lower.includes("breaking change") || /^[a-z]+(?:\(.+\))?!:/.test(lower)) return "breaking";
  if (/^(feat|feature)(\(.+\))?:/.test(lower)) return "features";
  if (/^(fix|bugfix|hotfix)(\(.+\))?:/.test(lower)) return "fixes";
  if (/^(docs|doc)(\(.+\))?:/.test(lower)) return "docs";
  if (/^(test|tests)(\(.+\))?:/.test(lower)) return "tests";
  if (/^(chore|ci|build|refactor|perf|style)(\(.+\))?:/.test(lower)) return "maintenance";
  return "other";
}

function buildHighlights(groups) {
  const highlights = [];
  if (groups.breaking.length) highlights.push(`${groups.breaking.length} breaking changes need release attention.`);
  if (groups.features.length) highlights.push(`${groups.features.length} feature commits are ready for release notes.`);
  if (groups.fixes.length) highlights.push(`${groups.fixes.length} fixes landed.`);
  if (groups.maintenance.length) highlights.push(`${groups.maintenance.length} maintenance commits may not need user-facing notes.`);
  return highlights;
}

function formatList(items, formatter) {
  return items.length ? items.map(formatter) : ["- None"];
}

function title(category) {
  return category.replace(/\b\w/g, (char) => char.toUpperCase());
}
