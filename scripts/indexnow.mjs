/**
 * Tells IndexNow (Bing, Yandex, and other participating engines) which URLs
 * changed in a deployment, by comparing the live sitemap before and after it.
 *
 *   node scripts/indexnow.mjs snapshot <file>   Save the live sitemap (before the deploy is live).
 *   node scripts/indexnow.mjs submit <file>     Submit what differs from that snapshot.
 *   node scripts/indexnow.mjs submit --all      Submit every URL in the live sitemap.
 *
 * Add --dry-run to `submit` to print the URLs without sending them.
 *
 * A page counts as updated when its sitemap `lastmod` changes, so bump
 * `updatedAt` when you edit content (see next-sitemap.config.js).
 *
 * Environment (all optional):
 *   DEPLOY_COMMIT        Wait until /api/health reports this commit before submitting.
 *   INDEXNOW_SITE_URL    Site to read and submit. Default: https://toolcalcs.net
 *   INDEXNOW_ENDPOINT    Default: https://api.indexnow.org/indexnow
 *   INDEXNOW_TIMEOUT_MS  How long to wait for the deployment. Default: 20 minutes.
 *   INDEXNOW_POLL_MS     Delay between deployment checks. Default: 20 seconds.
 */
import { readFile, writeFile } from "node:fs/promises";

/** Public by design: it must match public/<key>.txt, which proves we own the site. */
const KEY = "eb5f27387f0241a4b53d5be9c7f38635";

const SITE_URL = new URL(process.env.INDEXNOW_SITE_URL || "https://toolcalcs.net");
const ENDPOINT = process.env.INDEXNOW_ENDPOINT || "https://api.indexnow.org/indexnow";
const TIMEOUT_MS = Number(process.env.INDEXNOW_TIMEOUT_MS || 20 * 60_000);
const POLL_MS = Number(process.env.INDEXNOW_POLL_MS || 20_000);

/** IndexNow's limit for one request. */
const MAX_URLS_PER_REQUEST = 10_000;
const REQUEST_TIMEOUT_MS = 30_000;

function request(url, options = {}) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
}

/** Fetches a file from the site, skipping any CDN copy of it. */
async function fetchFromSite(path) {
  const url = new URL(path, SITE_URL);
  url.searchParams.set("t", String(Date.now()));
  const response = await request(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`GET ${url.pathname} returned ${response.status}`);
  return response.text();
}

/** Returns a Map of page URL to its `lastmod` ("" when it has none). */
function parseSitemap(xml) {
  const entries = new Map();

  for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = block.match(/<loc>\s*([^<]+?)\s*<\/loc>/)?.[1];
    const lastmod = block.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/)?.[1] ?? "";
    if (loc) entries.set(loc.replaceAll("&amp;", "&"), lastmod);
  }

  // An empty result means a broken response, and diffing it would mislabel every page.
  if (entries.size === 0) throw new Error("No URLs found in the sitemap");
  return entries;
}

/** New and updated URLs, plus removed ones so engines can drop them. */
function findChangedUrls(previous, current) {
  const addedOrUpdated = [...current.keys()].filter(
    (url) => previous.get(url) !== current.get(url),
  );
  const removed = [...previous.keys()].filter((url) => !current.has(url));
  return [...addedOrUpdated, ...removed];
}

async function waitForDeployment(commit) {
  const deadline = Date.now() + TIMEOUT_MS;
  console.log(`Waiting for ${commit} to go live...`);

  while (Date.now() < deadline) {
    try {
      const health = JSON.parse(await fetchFromSite("/api/health"));
      if (health.commit === commit) return;
    } catch (error) {
      console.log(`Health check failed, retrying: ${error.message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }

  throw new Error(
    `${commit} was not live after ${Math.round(TIMEOUT_MS / 60_000)} minutes. ` +
      "Once it is, run the IndexNow workflow manually to submit all URLs.",
  );
}

async function submitUrls(urls) {
  // IndexNow rejects the request if the key file is wrong, so check it first.
  const hostedKey = (await fetchFromSite(`/${KEY}.txt`)).trim();
  if (hostedKey !== KEY) throw new Error(`/${KEY}.txt does not contain the key`);

  for (let start = 0; start < urls.length; start += MAX_URLS_PER_REQUEST) {
    const urlList = urls.slice(start, start + MAX_URLS_PER_REQUEST);
    const response = await request(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: SITE_URL.host,
        key: KEY,
        keyLocation: new URL(`/${KEY}.txt`, SITE_URL).href,
        urlList,
      }),
    });

    // 200 = accepted, 202 = accepted while the key is still being validated.
    if (response.status !== 200 && response.status !== 202) {
      throw new Error(`IndexNow returned ${response.status}: ${await response.text()}`);
    }
    console.log(`IndexNow accepted ${urlList.length} URL(s) (HTTP ${response.status}).`);
  }
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const all = args.includes("--all");
  const snapshotFile = args.find((arg) => !arg.startsWith("--"));

  if (command === "snapshot" && snapshotFile) {
    const xml = await fetchFromSite("/sitemap.xml");
    console.log(`Saved ${parseSitemap(xml).size} URL(s) to ${snapshotFile}.`);
    await writeFile(snapshotFile, xml);
    return;
  }

  if (command !== "submit" || (!all && !snapshotFile)) {
    throw new Error(
      "Usage: indexnow.mjs snapshot <file> | submit (<file> | --all) [--dry-run]",
    );
  }

  const previous = all ? new Map() : parseSitemap(await readFile(snapshotFile, "utf8"));
  if (process.env.DEPLOY_COMMIT) await waitForDeployment(process.env.DEPLOY_COMMIT);

  const current = parseSitemap(await fetchFromSite("/sitemap.xml"));
  const urls = findChangedUrls(previous, current).filter(
    (url) => new URL(url).host === SITE_URL.host,
  );

  if (urls.length === 0) {
    console.log("No new, updated, or removed URLs. Nothing to submit.");
    return;
  }

  console.log(urls.join("\n"));
  if (dryRun) {
    console.log(`Dry run: ${urls.length} URL(s) not submitted.`);
    return;
  }

  await submitUrls(urls);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
