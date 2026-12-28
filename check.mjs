// Checks farms.json before it is committed: node check.mjs [old-farms.json]
import fs from "node:fs";
const ZONES = new Set(["teldrassil", "darkshore", "moonglade", "winterspring", "felwood", "hyjal", "azshara", "ashenvale", "stonetalon", "durotar", "barrens", "mulgore", "desolace", "shendralas", "feralas", "needles", "dustwallow", "tanaris", "ungoro", "silithus", "tirisfal", "wpl", "epl", "silverpine", "alterac", "hillsbrad", "hinterlands", "arathi", "wetlands", "lochmodan", "dunmorogh", "searing", "badlands", "burning", "riverglades", "redridge", "elwynn", "westfall", "duskwood", "deadwind", "swamp", "stv", "blasted"]);
const KIND = ["dungeon", "raid", "world"], CLS = ["any", "warrior", "paladin", "hunter", "rogue", "priest", "shaman", "mage", "warlock", "druid"], PRF = ["mining", "herbalism", "skinning", "enchanting"];
const isStr = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const isPair = (v, max) => v && isStr(v.en, max) && isStr(v.ru, max);
const isUrl = v => { try { return typeof v === "string" && v.length <= 500 && new URL(v).protocol === "https:"; } catch { return false; } };
const isDay = v => /^\d{4}-\d\d-\d\d$/.test(v || "") && !isNaN(Date.parse(v));
const isGold = v => typeof v === "number" && v > 0 && v <= 5000;
function farmErrors(f) {
  const e = [], bad = m => e.push(`${(f && f.id) || "?"}: ${m}`);
  if (!f || typeof f !== "object") return ["farm is not an object"];
  if (!/^[a-z0-9-]{2,40}$/.test(f.id || "")) bad("id");
  if (!ZONES.has(f.zone)) bad(`zone "${f.zone}"`);
  if (!KIND.includes(f.kind)) bad("kind");
  for (const k of ["x", "y"]) if (f[k] != null && !(typeof f[k] === "number" && f[k] >= 0 && f[k] <= 100)) bad(k);
  if ((f.x == null) !== (f.y == null)) bad("x and y must both be set or both be null");
  if (!isStr(String(f.lvl ?? ""), 20)) bad("lvl");
  if (!Array.isArray(f.cls) || !f.cls.length || f.cls.some(c => !CLS.includes(c))) bad("cls");
  if (!Array.isArray(f.prof) || f.prof.some(c => !PRF.includes(c))) bad("prof");
  if (!isGold(f.top)) bad("top");
  if (f.timed != null && !(isGold(f.timed) && f.timed <= f.top)) bad("timed must be a number not above top, or null");
  if (f.timed != null && !isPair(f.timed_note, 160)) bad("timed_note");
  if (f.model != null && !isGold(f.model)) bad("model");
  if (f.model != null && !isStr(f.model_src, 40)) bad("model_src");
  if (!isPair(f.name, 80)) bad("name");
  if (!isPair(f.how, 500)) bad("how");
  if (!isPair(f.catch, 500)) bad("catch");
  if (f.where != null && !isPair(f.where, 300)) bad("where");
  if (!Array.isArray(f.loot) || f.loot.length > 8 || f.loot.some(l => !isStr(l, 80))) bad("loot");
  if (!Array.isArray(f.src) || !f.src.length || f.src.length > 6 || f.src.some(s => !isStr(s?.t, 60) || !isUrl(s?.u) || !isDay(s?.d))) bad("src");
  if (!isDay(f.checked)) bad("checked");
  return e;
}
const logOk = l => isDay(l?.d) && isStr(l.en, 500) && isStr(l.ru, 500) && isUrl(l.u);
function dataErrors(d) {
  if (!d || typeof d !== "object" || !Array.isArray(d.farms)) return ["not a farms.json"];
  const e = [];
  if (isNaN(Date.parse(d.updated))) e.push("updated");
  if (d.farms.length < 5 || d.farms.length > 300) e.push(`farms: ${d.farms.length}`);
  const ids = new Set(); for (const f of d.farms) { e.push(...farmErrors(f)); if (ids.has(f?.id)) e.push(`${f.id}: duplicate id`); ids.add(f?.id); }
  if (!Array.isArray(d.log) || d.log.length > 30 || d.log.some(l => !logOk(l))) e.push("log");
  return e;
}

const d = JSON.parse(fs.readFileSync(new URL("./farms.json", import.meta.url), "utf8")), e = dataErrors(d);
if (process.argv[2]) {
  const old = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), now = new Set((d.farms || []).map(f => f.id)), gone = old.farms.filter(f => !now.has(f.id)).map(f => f.id);
  if (gone.length > 2) e.push(`too many farms removed: ${gone.join(", ")}`);
  if (Date.parse(d.updated) <= Date.parse(old.updated)) e.push("updated is not newer than before");
}
if (Date.parse(d.updated) > Date.now() + 600e3) e.push("updated is in the future");
if (e.length) { console.error(e.join("\n")); process.exit(1); }
console.log(`ok: ${d.farms.length} farms, updated ${d.updated}`);
