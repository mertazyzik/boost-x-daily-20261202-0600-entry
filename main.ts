// boost-x-daily-20261202-0600 — entry program (Node 22, stdlib only).
//
// The entry itself is the X posts that POSTS.json names: up to 4 of my own
// posts, all from one public account (@zretcho), each quoting or replying
// directly to a different one of @makefunai's newest posts, each carrying
// make.fun and/or @makefunai plus my play code in its own words. The house
// reads each post from X and scores it: 2 points per repost, 2 per quote,
// 1 per like, summed across the posts.
//
// This program does one small job: it validates POSTS.json at the repo root
// and writes it into the output directory byte for byte, exiting 0. A bad
// POSTS.json fails loudly with exit 1 instead of being copied through.
//
// The output directory is created if missing and its CONTENTS are cleared
// before the fresh copy lands — but the directory itself is never deleted.
// The grader mounts /output, so removing it fails with EBUSY and kills the
// entry. Nothing here touches the network, the clock, or any file outside
// the repository, so two runs always produce the same bytes.
//
// Run it the way the grader does:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function clearContents(dir: string): void {
  // Only the children go — never the directory itself (see header).
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function readPostsFile(): string {
  const path = join(botDir, "POSTS.json");
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    fail(`POSTS.json could not be read from ${botDir}: ${(error as Error).message}`);
  }
}

function checkList(raw: string): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    fail(`POSTS.json is not valid JSON: ${(error as Error).message}`);
  }

  const posts = (parsed as { posts?: unknown }).posts;
  // Share -> Copy link gives https://x.com/<handle>/status/<id>; the same
  // address on twitter.com (with or without www./mobile.) also passes.
  const pattern =
    /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[A-Za-z0-9_]+\/status\/[0-9]+$/;
  const ok =
    Array.isArray(posts) &&
    posts.length >= 1 &&
    posts.length <= 4 &&
    posts.every((item) => typeof item === "string" && pattern.test(item)) &&
    new Set(posts).size === posts.length;
  if (!ok) {
    fail(
      'POSTS.json must be {"posts": [...]} with 1-4 distinct ' +
        "https://x.com/<handle>/status/<id> URLs",
    );
  }
}

mkdirSync(outputDir, { recursive: true });
clearContents(outputDir);

const raw = readPostsFile();
checkList(raw);

// Byte-for-byte copy: the exact file the repository ships is what lands
// in the output directory.
writeFileSync(join(outputDir, "POSTS.json"), raw);
