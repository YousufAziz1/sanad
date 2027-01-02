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

// Story-level verdict: poori kahani match => narration jumle source se judte hain
const sauQatl = checkStory(`Is aadmi ne sau qatl kiye the, phir bhi Allah ne use maaf kar diya. Bani Israel mein ek aadmi tha jisne ninyanve logon ko qatl kiya tha. Phir uske dil mein tauba ka khayal aaya. Wo ek raahib ke paas gaya aur poocha, kya meri tauba qubool ho sakti hai? Raahib ne kaha, nahi, tumhare liye koi maafi nahi. Usne raahib ko bhi qatl kar diya, aur ab sau poore ho gaye. Magar usne himmat nahi haari. Wo phir ek sachche aalim ke paas gaya aur wahi sawal poocha. Bas ye buri basti chhod do, aur us basti mein chale jaao jahan nek log Allah ki ibadat karte hain. Magar aadhe raaste mein hi use maut aa gayi. Marte waqt usne apna seena nek basti ki taraf jhuka diya. Ab rehmat ke farishte aur azaab ke farishte aapas mein behes karne lage. Aur hukm hua, zameen naapo! Wo nek basti se sirf ek baalisht zyada qareeb nikla, aur Allah ne use maaf kar diya. Yaad rakho, agar niyat sachchi ho to koi gunah Allah ki rehmat se bada nahi. Kya aapko lagta hai sirf mahol badalne se insaan ki zindagi badal sakti hai? Comment mein batao. Ye sachcha waqia hai Sahih al-Bukhari Hadith number teen hazaar chaar sau sattar aur Sahih Muslim Hadith number do hazaar saat sau chhiyasath mein. is story me kisis carecter ka face islam ke hisab se face pr noor rakhna h ky`);
assert.equal(sauQatl.story?.id, "sau-qatl-tauba");
assert.ok(sauQatl.confirmed >= 15, `confirmed ${sauQatl.confirmed}`);
assert.equal(sauQatl.abstained, 0);
assert.equal(sauQatl.lessons, 1);
assert.equal(sauQatl.skipped.length, 3); // audience sawal + comment CTA + noor-face meta
assert.ok(sauQatl.claims.every(c => c.verdict !== "confirm" || (c.score >= TAU && c.citationHash)));
assert.equal(preflightScript(sauQatl.claims.map(c=>c.claim).join(". ")).decision, "PUBLISH");
console.log(`story-level sau-qatl OK (${sauQatl.confirmed} confirm, 0 abstain, seekh alag, 3 hook skip)`);

// Regression (30 Dec): natural reel-script alfaaz — exact phrase tootne par bhi
// story match hona chahiye. Pehle ye 3/12 confirm deta tha.
const reelScript = checkStory(`Ek aadmi ne sau qatl kiye the. Phir bhi Allah ne use maaf kar diya. Pehle usne ek rahib se poochha, kya meri tauba qubool ho sakti hai? Rahib ne kaha, nahi. Gusse me usne rahib ko bhi maar diya, ye sauwa qatl tha. Phir ek aalim ne kaha, tauba ka darwaza band nahi hai. Apni buri basti chhodo, nek logo ki basti ki taraf chalo. Wo nikal pada. Magar aadhe raaste me maut aa gayi. Rehmat ke farishte aur azaab ke farishte behes karne lage. Allah ne hukm diya, zameen naapo. Wo nek basti se sirf ek baalisht zyada qareeb nikla, aur use maaf kar diya gaya.`);
assert.equal(reelScript.story?.id, "sau-qatl-tauba");
assert.equal(reelScript.abstained, 0, `reel script abstained ${reelScript.abstained}`);
console.log(`story-level reel-script alfaaz OK (${reelScript.confirmed} confirm, 0 abstain)`);

// Joda hua alag claim story ke saath confirm nahi hota; number detail bhi block
const mixedStory = checkStory(sauQatl.claims.map(c=>c.claim).join(". ") + ". Rajab ke pehle Jummah ki namaz se saare gunah maaf ho jate hain. Usne 40 saal tak sau qatl kiye the.");
assert.equal(mixedStory.claims.at(-2).verdict, "abstain");
assert.equal(mixedStory.claims.at(-1).verdict, "abstain");
console.log("story mixed-claim + detail guard OK");

// Gufa teen aadmi story-level
const gufa = checkStory("Teen aadmi gufa me gaye, pathar gufa band ho gaya. Ek ne kaha main maa baap ko doodh pehle pilata tha. Dusre ne gunah se rukne ki dua ki. Teesre ne mazdoor ki mazdoori badha kar di thi. Phir gufa se pathar hata aur wo bahar nikal aaye.");
assert.equal(gufa.story?.id, "gufa-teen-aadmi"); assert.equal(gufa.abstained, 0);
console.log("story-level gufa OK");

// Expansion v5: mashhoor kahaniyan — multi-line script confirm, wrong detail abstain
const v5 = [
  ["isra-aqsa",
   "Shab e miraj me masjid haram se masjid aqsa tak safar karaya gaya. Ye isra miraj wali raat thi. Masjid aqsa tak safar ek hi raat me hua. Masjid al aqsa tak le jaya gaya taaki nishaniyan dikhayi jayen. Masjid aqsa ka safar Quran me bayan hai.",
   "Shab e miraj ka safar 40 din chala tha."],
  ["miraj-namaz",
   "Buraq par sawar hokar aasmanon ka safar miraj hua. Sidratul muntaha tak rasai hui. Miraj me namaz farz hui. Pehle pachaas namazein paanch reh gayin. Buraq ki sawari ka zikr sahih riwayat me hai.",
   "Miraj me 70 namazein farz hui thi."],
  ["hijrat-ghaar-thawr",
   "Hijrat me ghaar e thawr me Nabi aur unke saathi chhupe. Ghaar me do the aur dushman qareeb tha. Saathi ko gham na karo kaha gaya. Gham na karo allah hamare saath hai. Allah ne sakina nazil ki aur madad farmayi.",
   "Ghaar ke munh jaala makdi ka jaala ghaar par tha."],
  ["pehli-wahi-iqra",
   "Ghaar e hira wahi aayi aur pehli wahi iqra thi. Iqra bismi rabbik kaha gaya. Padho apne rab ke naam se farmaya gaya. Hira me wahi ke baad Nabi ghar wapas aaye. Khadija ne tasalli di aur waraqa bin nawfal ke paas le gayin.",
   "Pehli wahi me 30 ayat nazil hui thi."],
  ["hajra-zamzam",
   "Hajra zamzam ki kahani me paani khatm ho gaya tha. Paani ki talash hajra Safa ki taraf daudin. Safa marwah daudi aur saat chakkar lagaye. Phir zamzam ka chashma phoota. Ismail ke paas paani nikal aaya aur zamzam phoota.",
   "Hajra ne safa marwah ke 100 chakkar lagaye."],
  ["sulayman-bilqis",
   "Hudhud khabar laya ke saba ki malika bilqis hai. Hudhud sulayman ko khabar di. Bilqis ka khat aaya aur malika bilqis hazir hui. Bilqis ka takht palak jhapakte hazir ho gaya. Sheeshe ka farsh dekh kar usne paani samjha.",
   "Bilqis ke paas 1000 sipahi the."],
  ["dawood-jalut",
   "Talut ki fauj nikli aur nahar ka imtihan talut ne liya. Thode log sabr par qayam rahe. Dawood jalut ke muqable me aaye. Dawood ne jalut ko qatl kiya. Jalut mara gaya aur Allah ne dawood ko mulk aur hikmat di.",
   "Jalut dus feet lamba tha."],
  ["qarun-khazana",
   "Qarun ka khazana itna tha ke chabiyan bojh thi. Khazanon ki chabiyan qarun ke paas thi. Qarun ka maal dekh kar log hairan hote. Usne gharoor kiya. Phir qarun zameen me dhansa aur qarun ko zameen nigal gayi.",
   "Qarun ke khazane 500 oonton par ladte the."],
  ["luqman-naseehat",
   "Luqman ki naseehat bete ke liye mashhoor hai. Luqman ne bete ko kaha shirk na karna luqman ki pehli baat thi. Luqman bete namaz qayam karne ko kehte. Gaal na phulao luqman ne farmaya. Awaaz past rakho luqman ki naseehat hai.",
   "Luqman ki naseehat 100 saal tak bete ko di gayi."],
  ["adam-tauba",
   "Adam ki tauba Allah ne qubool ki. Adam ne tauba ki aur adam ko kalimaat sikhaye gaye. Rabbana zalamna keh kar dua ki. Adam ki dua tauba ke saath qubool hui. Adam hawwa tauba karke Allah ki taraf rujoo hue.",
   "Adam ki tauba se pehle 40 din rote rahe."],
  ["zakariya-yahya",
   "Zakariya ki dua budhape me qubool hui. Budhape me beta zakariya ko mila. Yahya ki khushkhabri di gayi. Zakariya yahya ka naam suna to hairan hue. Teen din ishare zakariya ne logon se baat ki.",
   "Zakariya ki dua ke waqt umar sau saal thi."],
];
for (const [id, script, wrong] of v5) {
  const r = checkStory(script);
  assert.equal(r.story?.id, id, id);
  assert.equal(r.abstained, 0, `${id} abstained ${r.abstained}: ${r.claims.filter(c=>c.verdict!=="confirm").map(c=>c.claim)}`);
  assert.ok(r.confirmed >= 4, `${id} confirmed ${r.confirmed}`);
  const w = checkStory(script + " " + wrong);
  assert.equal(w.claims.at(-1).verdict, "abstain", `${id} wrong-detail false-confirm: ${wrong}`);
}
console.log(`story-level v5 mashhoor kahaniyan OK (${v5.length} stories, wrong-detail sab abstain)`);
console.log("ALL TESTS PASS");
