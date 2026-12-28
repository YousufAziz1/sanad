import assert from "node:assert";
import { readFileSync } from "node:fs";
import { checkClaim, checkStory, checkAdab, decompose, sha256, TAU, CONFIRM_GRADES, preflightScript, buildShareText, validateInput, GRADE_INFO, isNonClaim } from "../src/sanad.js";
import { CORPUS } from "../src/corpus.js";
import { fetchAyah } from "../src/alquran.js";

// SHA-256 known vector
assert.equal(sha256("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
console.log("sha256 vector OK");

// 50 labelled eval claims
const cases = JSON.parse(readFileSync(new URL("../eval/cases.json", import.meta.url), "utf8"));
assert.ok(cases.length >= 50, "eval cases kam se kam 50");
let pass = 0, falseConfirm = 0;
for (const c of cases) {
  const r = checkClaim(c.claim);
  if (r.verdict === "confirm" && c.expect !== "confirm") falseConfirm++;
  try {
    assert.equal(r.verdict, c.expect, c.claim);
    if (c.expect === "confirm") assert.equal(r.grade, c.grade, c.claim);
    pass++;
  } catch (e) { console.error("FAIL", c.claim, "=>", r.verdict, r.grade, r.score); throw e; }
}
console.log(`eval ${pass}/${cases.length} pass, false-confirmation ${falseConfirm}/${cases.length}`);

// Invariant property test: random-ish claims par confirm => score>=TAU, grade Quran/Sahih, hash
const words = ["yunus","machli","ilm","cheen","namaz","jannat","pakki","gufa","niyat","amal","wazifa","313","safar","manhoos","khajoor","maryam","forward","sawab","40","saal"];
let seed = 42; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let i = 0; i < 1000; i++) {
  const claim = Array.from({length: 3 + Math.floor(rnd()*5)}, () => words[Math.floor(rnd()*words.length)]).join(" ");
  const r = checkClaim(claim);
  if (r.verdict === "confirm") {
    assert.ok(r.score >= TAU, claim);
    assert.ok(CONFIRM_GRADES.has(r.grade), claim);
    assert.ok(r.citationHash && r.citationHash.length === 64, claim);
  }
}
console.log("invariant property test OK (1000 random claims)");

// Decomposition: ek hissa Quran, dusra joda hua — alag verdict
const story = checkStory("Yunus machli ke pet me andhera me dua karte rahe. Ye message dus logo ko bhejo jannat pakki hai.");
assert.equal(story.claims.length, 2);
assert.equal(story.claims[0].verdict, "confirm");
assert.equal(story.claims[1].verdict, "abstain");
assert.ok(story.receiptHash.length === 64);
console.log("decomposition mixed-verdict OK");

// Adab hard rules
assert.ok(checkAdab("Ye video share karo sawab pakka milega").length >= 1);
assert.equal(checkAdab("Ashab Kahf ki kahani source ke saath").length, 0);
console.log("adab rules OK");

// AlQuran fallback: network fail => fallback, throw nahi
const fb = await fetchAyah("18:9", async () => { throw new Error("offline"); });
assert.equal(fb.ok, false); assert.equal(fb.fallback, true);
const ok = await fetchAyah("18:9", async () => ({ ok:true, json: async () => ({ data:{ text:"...", surah:{englishName:"Al-Kahf"}, numberInSurah:9 } }) }));
assert.equal(ok.ok, true); assert.equal(ok.surah, "Al-Kahf");
console.log("alquran integration + offline fallback OK");

// Corpus integrity: unique ids, valid grades, confirm entries ke paas ref
assert.equal(new Set(CORPUS.map(e=>e.id)).size, CORPUS.length);
for (const e of CORPUS) { assert.ok(GRADE_INFO[e.grade], e.id); assert.ok(e.keywords.length>=2, e.id); if (CONFIRM_GRADES.has(e.grade)) assert.ok(e.ref && e.summary, e.id); }
console.log(`corpus integrity OK (${CORPUS.length} entries)`);
// Preflight + share + validation
assert.equal(preflightScript("Yunus machli ke pet me andhera me dua karte rahe").decision, "PUBLISH");
assert.equal(preflightScript("Ye message dus logo ko bhejo jannat pakki hai").decision, "HOLD");
assert.ok(buildShareText(checkStory("Amal ka daromadar niyat par hai")).includes("Bukhari 1"));
assert.equal(validateInput("").ok, false);
assert.equal(validateInput("یہ کہانی سچ ہے").code, "script");
assert.equal(validateInput("Yunus machli ke pet me dua").ok, true);
console.log("preflight + share + validation OK");

// Abraha / As-hab al-Fil regression: Quran core confirm, Seerah tafseel abstain, hook skip
const abraha = checkStory("Abrahah apni badi fauj aur jangi haathi ke saath Khana-e-Ka'bah girane nikla tha. Usne Abdul-Muttalib ke do sau oont pakad liye. Abdul-Muttalib ne jawab diya, main in oonton ka maalik hoon, aur is Ghar ka apna ek Rab hai, Wahi iski hifazat karega! Part 2 ek ghante mein yahin aayega!");
assert.equal(abraha.confirmed, 1); assert.equal(abraha.claims[0].grade, "Quran"); assert.equal(abraha.claims[0].ref, "105:1-5");
assert.equal(abraha.abstained, 2); assert.ok(abraha.claims.slice(1).every(c => c.grade === "Seerah" && c.verdict === "abstain"));
assert.equal(abraha.skipped.length, 1); assert.ok(isNonClaim("Part 2 ek ghante me aayega"));
console.log("abraha seerah-grade + hook-skip OK");
console.log("ALL TESTS PASS");
