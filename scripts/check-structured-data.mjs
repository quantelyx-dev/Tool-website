/**
 * Fetches every route of a running site and checks its JSON-LD.
 *
 *   npm run build && npm start        (in one terminal)
 *   npm run check:structured-data     (in another)
 *
 * Checks, per page: every block is valid JSON, has the fields its @type needs,
 * no @type appears twice, URLs and dates are sane, and the FAQ, breadcrumb and
 * article headline match the text visible on the page. Exits 1 on any failure.
 *
 * Environment (optional):
 *   BASE_URL  Server to fetch from. Default: http://localhost:3000
 *   SITE_URL  Origin the JSON-LD must use. Default: https://toolcalcs.net.
 *             Build with NEXT_PUBLIC_SITE_URL set to the same value.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const SITE_URL = (process.env.SITE_URL || "https://toolcalcs.net").replace(/\/$/, "");
const ROOT = join(import.meta.dirname, "..");

const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#x27;": "'", "&#39;": "'" };

/**
 * Drops tags by scanning characters instead of using a regex, which cannot be
 * tricked by nested or split tags. The result is only compared, never rendered.
 */
function stripTags(html) {
  let text = "";
  let insideTag = false;

  for (const char of html) {
    if (char === "<") insideTag = true;
    else if (char === ">" && insideTag) insideTag = false;
    else if (!insideTag) text += char;
  }
  return text;
}

/** Visible text of an HTML fragment. Tags go first, then entities are decoded exactly once. */
function decode(html) {
  return stripTags(html)
    .replace(/&(?:amp|lt|gt|quot|#x27|#39);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, " ")
    .trim();
}

/** Every page we serve: the sitemap, plus noindex tool pages and hidden blog posts. */
function listRoutes() {
  const sitemap = readFileSync(join(ROOT, "public", "sitemap.xml"), "utf8");
  const routes = new Set(
    [...sitemap.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || "/"),
  );

  for (const dir of readdirSync(join(ROOT, "app", "tools"), { withFileTypes: true })) {
    if (dir.isDirectory()) routes.add(`/tools/${dir.name}`);
  }
  const postsDir = join(ROOT, "lib", "blogs", "posts");
  for (const file of readdirSync(postsDir)) {
    const slug = readFileSync(join(postsDir, file), "utf8").match(/^\s*slug:\s*"([^"]+)"/m)?.[1];
    if (slug) routes.add(`/blog/${slug}`);
  }
  return [...routes].sort();
}

function extractBlocks(html, errors) {
  const nodes = [];
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];

  blocks.forEach(([, raw], index) => {
    try {
      const parsed = JSON.parse(raw);
      for (const node of Array.isArray(parsed) ? parsed : [parsed]) nodes.push(node);
    } catch (error) {
      errors.push(`block ${index + 1} is not valid JSON: ${error.message}`);
    }
  });
  return nodes;
}

const get = (node, path) => path.split(".").reduce((value, key) => value?.[key], node);

/** Fields each type must carry. Dotted paths look inside nested objects. */
const REQUIRED = {
  Organization: ["@id", "name", "url", "logo.url", "parentOrganization.name"],
  WebSite: ["@id", "name", "url", "publisher.@id"],
  WebApplication: [
    "name", "url", "description", "applicationCategory", "operatingSystem",
    "offers.price", "offers.priceCurrency", "inLanguage",
  ],
  BreadcrumbList: ["itemListElement"],
  BlogPosting: [
    "headline", "description", "datePublished", "dateModified", "image",
    "author.name", "publisher.name", "publisher.logo.url", "mainEntityOfPage.@id",
  ],
  Blog: ["name", "url", "blogPost"],
  AboutPage: ["name", "url", "mainEntity.@id"],
  FAQPage: ["mainEntity"],
};

/** Types each route kind must have, besides the site-wide Organization and WebSite. */
function expectedTypes(route, hidden) {
  const types = ["Organization", "WebSite", "BreadcrumbList"];
  if (route === "/") return ["Organization", "WebSite", "FAQPage"];
  if (route === "/about") types.push("AboutPage");
  if (route === "/blog") types.push("Blog");
  if (route.startsWith("/blog/")) types.push("BlogPosting", "FAQPage");
  // Hidden (noindex) generators are not in the tool registry and have no FAQ section.
  if (route.startsWith("/tools/") && !hidden) types.push("FAQPage", "WebApplication");
  return types;
}

function checkFields(node, errors) {
  const type = node["@type"];
  if (node["@context"] !== "https://schema.org") errors.push(`${type}: @context must be https://schema.org`);
  if (!type) return errors.push("a block has no @type");

  for (const path of REQUIRED[type] ?? []) {
    const value = get(node, path);
    const empty = value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);
    if (empty) errors.push(`${type}: missing ${path}`);
  }
  if (type === "WebApplication" && get(node, "offers.price") !== "0") {
    errors.push("WebApplication: offers.price must be the string \"0\"");
  }

  const urls = [node.url, node.image, get(node, "mainEntityOfPage.@id"), get(node, "logo.url")].filter(Boolean);
  for (const url of urls) {
    if (!url.startsWith(`${SITE_URL}/`) && url !== SITE_URL) errors.push(`${type}: URL ${url} is not under ${SITE_URL}`);
  }
}

function checkDates(node, errors) {
  if (node["@type"] !== "BlogPosting") return;
  const published = Date.parse(node.datePublished);
  const modified = Date.parse(node.dateModified);
  if (Number.isNaN(published) || Number.isNaN(modified)) return errors.push("BlogPosting: unparseable date");
  if (modified < published) errors.push("BlogPosting: dateModified is before datePublished");
  if (modified > Date.now()) errors.push("BlogPosting: dateModified is in the future");
}

function checkBreadcrumb(node, html, route, errors) {
  const items = node.itemListElement;
  const visible = [
    ...html.matchAll(/data-slot="breadcrumb-(?:link|page)"[^>]*>([\s\S]*?)<\/(?:a|span)>/g),
  ].map((m) => decode(m[1]));

  if (items.length !== visible.length || items.some((item, i) => item.name !== visible[i])) {
    errors.push(`BreadcrumbList [${items.map((i) => i.name)}] does not match visible [${visible}]`);
  }
  items.forEach((item, i) => {
    if (item.position !== i + 1) errors.push("BreadcrumbList: positions are not 1..n");
    if (i < items.length - 1 && !item.item) errors.push(`BreadcrumbList: "${item.name}" needs an item URL`);
  });
  const last = items.at(-1);
  if (last?.item && new URL(last.item).pathname !== route) errors.push("BreadcrumbList: last item URL is not this page");
}

function checkFaq(node, html, errors) {
  const visible = [...html.matchAll(/<details[^>]*>\s*<summary[\s\S]*?<h3[^>]*>([\s\S]*?)<\/h3>[\s\S]*?<\/summary>\s*<p[^>]*>([\s\S]*?)<\/p>\s*<\/details>/g)]
    .map((m) => ({ q: decode(m[1]), a: decode(m[2]) }));
  const structured = node.mainEntity.map((entry) => ({
    q: entry.name?.replace(/\s+/g, " ").trim(),
    a: entry.acceptedAnswer?.text?.replace(/\s+/g, " ").trim(),
  }));

  if (visible.length === 0) return errors.push("FAQPage: no visible FAQ found on the page");
  if (visible.length !== structured.length) {
    return errors.push(`FAQPage: ${structured.length} questions in JSON-LD but ${visible.length} visible`);
  }
  structured.forEach((entry, i) => {
    if (entry.q !== visible[i].q) errors.push(`FAQPage: question ${i + 1} differs from the visible text`);
    if (entry.a !== visible[i].a) errors.push(`FAQPage: answer ${i + 1} differs from the visible text`);
  });
}

function checkVisibleMatches(node, html, route, errors) {
  if (node["@type"] === "BreadcrumbList") checkBreadcrumb(node, html, route, errors);
  if (node["@type"] === "FAQPage") checkFaq(node, html, errors);
  if (node["@type"] === "BlogPosting") {
    const h1 = decode(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "");
    if (!h1.startsWith(node.headline.replace(/…$/, ""))) errors.push(`BlogPosting: headline "${node.headline}" is not the page h1 "${h1}"`);
  }
  if (["BlogPosting", "WebApplication", "Blog", "AboutPage"].includes(node["@type"]) && node.url) {
    if (new URL(node.url).pathname !== route) errors.push(`${node["@type"]}: url ${node.url} is not this page`);
  }
}

async function checkRoute(route) {
  const errors = [];
  const response = await fetch(BASE_URL + route);
  if (!response.ok) return { route, errors: [`HTTP ${response.status}`], types: [] };

  const html = await response.text();
  const nodes = extractBlocks(html, errors);
  const types = nodes.map((node) => node["@type"]);
  const hidden = /<meta name="robots" content="noindex/.test(html);

  for (const type of new Set(types)) {
    if (types.filter((t) => t === type).length > 1) errors.push(`${type} appears more than once`);
  }
  for (const type of expectedTypes(route, hidden)) {
    if (!types.includes(type)) errors.push(`expected a ${type} block`);
  }
  for (const node of nodes) {
    checkFields(node, errors);
    checkDates(node, errors);
    checkVisibleMatches(node, html, route, errors);
  }
  return { route, errors, types };
}

const routes = listRoutes();
let failed = 0;
for (const route of routes) {
  const { errors, types } = await checkRoute(route);
  if (errors.length) failed += 1;
  console.log(`${errors.length ? "FAIL" : "ok  "} ${route}  [${types.join(", ")}]`);
  for (const error of errors) console.log(`       - ${error}`);
}
console.log(`\n${routes.length - failed}/${routes.length} routes passed`);
process.exitCode = failed ? 1 : 0;
