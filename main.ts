// Entry program for the boost-x-daily-20261207-2000 bounty on make.fun.
// Node 22, standard library only.
//
// Play code for this round (code 0 of 4): makefun-walkway-orange-mesa.
// Every post named in POSTS.json must carry this code in its own
// words, together with make.fun or a tag of @makefunai. The code is
// checked by the house against the posts on X, not by this program —
// this program only checks the addresses in POSTS.json, and the house
// reads the code from the posts themselves.
//
// For this round the program copies POSTS.json to /output: the four
// @cancan2799 quote posts for boost-x-daily 20261207, each carrying
// the play code above. It only validates the addresses first, then
// hands the file's exact bytes over untouched.
//
// The entry is four of my own quote posts on X, all from @cancan2799.
// Each one quotes a different recent post from @makefunai and carries
// @makefunai plus the play code in words of its own. The addresses of
// those posts live in POSTS.json at the repository root.
//
// The house reads POSTS.json out of the repository and the posts off X,
// so nothing this program writes is scored. Its whole job is to check
// POSTS.json is shaped the way the bounty expects, then hand its exact
// bytes over to /output/POSTS.json.
//
// This round also refuses a post whose words repeat another post in the
// list, so each quote post is written in words of its own for the
// @makefunai post it answers — that is a property of the posts
// themselves, not something this program can check from POSTS.json.
//
// Try it outside the grader container with:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`main.ts: POSTS.json rejected — ${message}`);
  process.exit(1);
}

// One post address, and nothing else: https://x.com/<handle>/status/<digits>
const postAddress = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/([0-9]+)$/;

// The pool floor for this round: 2129538928789303646.
// X ids grow with time, so one of my own posts with an id below it
// was made before the pool opened, which means something got mixed
// up in POSTS.json.
const poolFloor = 2129538928789303646n;

const source = join(botDir, 'POSTS.json');
const target = join(outputDir, 'POSTS.json');

let raw: string;
try {
  raw = readFileSync(source, 'utf8');
} catch (error) {
  fail(`could not read ${source}: ${(error as Error).message}`);
}

// The starter ships POSTS.json with a placeholder address in it. If
// that placeholder is still there, the entry was never filled in, and
// the address pattern below would only say the shape is wrong — say
// plainly what happened instead.
if (raw.includes('<handle>') || raw.includes('<id>')) {
  fail('still holds the starter placeholder address — replace it with your posts');
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch (error) {
  fail(`not valid JSON: ${(error as Error).message}`);
}

if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
  fail('must be a JSON object holding a "posts" list');
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('"posts" must be a list of post addresses');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`must name 1 to 4 posts, but names ${posts.length}`);
}

const seen = new Set<string>();
let account: string | null = null;

for (const item of posts) {
  if (typeof item !== 'string') {
    fail(`every post address must be text, got ${JSON.stringify(item)}`);
  }
  const match = postAddress.exec(item);
  if (match === null) {
    fail(`"${item}" is not an https://x.com/<handle>/status/<digits> address`);
  }
  if (seen.has(item)) {
    fail(`the same post is listed twice: ${item}`);
  }
  seen.add(item);
  const handle = match[1];
  const statusId = match[2];
  // X snowflake ids are 18 or 19 digits long. A shorter number is
  // not a post id at all — it is a typo, a pasted count, or a
  // different kind of number that slipped into the list.
  if (statusId.length < 18) {
    fail(`"${item}" has a status id of only ${statusId.length} digits — not a real X post id`);
  }
  if (BigInt(statusId) < poolFloor) {
    fail(`"${item}" is older than this round's pool floor (${poolFloor})`);
  }
  if (handle.toLowerCase() === 'makefunai') {
    fail(`a post by @makefunai is not one of my posts: ${item}`);
  }
  if (account === null) {
    account = handle;
  } else if (handle !== account) {
    fail(`all posts must come from one account, but found @${account} and @${handle}`);
  }
}

// Copy the bytes through untouched: re-encoding the JSON could shuffle
// whitespace or key order, and the house should see exactly what the
// repository holds.
mkdirSync(outputDir, { recursive: true });
writeFileSync(target, raw, 'utf8');
console.log(`main.ts: wrote ${posts.length} post address(es) from @${account} to ${target}`);
