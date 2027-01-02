// SANAD engine — deterministic mandate checker.
// LLM faisla nahi karta. Confirm sirf tab jab invariant pura ho:
//   Confirm(claim) => score >= TAU AND grade in {Quran, Sahih} AND citationHash maujud
// Warna abstention: "Source nahi mila / confirm nahi karunga" — ye haar nahi, product hai.
// Fatwa kabhi nahi: SANAD sirf source aur grade batata hai.
import { CORPUS } from "./corpus.js?v=20261230-1";

export const TAU = 0.5;
export const CONFIRM_GRADES = new Set(["Quran", "Sahih"]);

// ---------- SHA-256 (pure JS, browser + node dono me sync) ----------
const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
export function sha256(ascii) {
  const bytes = new TextEncoder().encode(ascii);
  const bitLen = bytes.length * 8;
  const withPad = (((bytes.length + 9 + 63) >> 6) << 6);
  const buf = new Uint8Array(withPad);
  buf.set(bytes); buf[bytes.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(withPad - 4, bitLen >>> 0);
  dv.setUint32(withPad - 8, Math.floor(bitLen / 4294967296));
  let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const w = new Int32Array(64);
  const rr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < withPad; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getInt32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rr(w[i-15],7) ^ rr(w[i-15],18) ^ (w[i-15] >>> 3);
      const s1 = rr(w[i-2],17) ^ rr(w[i-2],19) ^ (w[i-2] >>> 10);
      w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0;
    }
    let [a,b,c,d,e,f,g,hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rr(e,6) ^ rr(e,11) ^ rr(e,25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rr(a,2) ^ rr(a,13) ^ rr(a,22);
      const mj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + mj) | 0;
      hh=g; g=f; f=e; e=(d+t1)|0; d=c; c=b; b=a; a=(t1+t2)|0;
    }
    h = [(h[0]+a)|0,(h[1]+b)|0,(h[2]+c)|0,(h[3]+d)|0,(h[4]+e)|0,(h[5]+f)|0,(h[6]+g)|0,(h[7]+hh)|0];
  }
  return h.map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
}

// ---------- Roman Hindi normalization ----------
const SYN = { niyyat:"niyat", pakizgi:"safai", ayub:"ayyub", qabr:"qabar", hadees:"hadith", riwayt:"riwayat",
  rahib:"raahib", raahibon:"raahib", chhodo:"chhod", chhodkar:"chhod", chhoddo:"chhod", balisht:"baalisht",
  farishton:"farishte", farishta:"farishte", qatal:"qatl", katal:"qatl", toba:"tauba", taubah:"tauba" };
export function normalize(text) {
  return String(text || "").toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/).filter(Boolean)
    .map(t => SYN[t] || t).join(" ");
}

// ---------- Claim decomposition ----------
// Kahani ko chhote claims me todo: har hissa alag source se jodo.
// Ek hissa Quran se, dusra joda hua — verdict alag-alag milega.
export function decompose(text) {
  const parts = String(text || "")
    .split(/(?:[.!?;\n]+|\baur phir\b|\bphir uske baad\b|\buske baad\b)/i)
    .map(s => s.trim()).filter(s => s.length >= 8);
  return parts.length ? parts : [String(text || "").trim()].filter(Boolean);
}

// ---------- Retrieval scoring ----------
// score = min(1, matchedWeight / 3); phrase keyword = 1.5, single token = 1.
// Ek akela generic lafz (score 0.33) kabhi confirm nahi kar sakta — TAU=0.5.
export function scoreEntry(claimNorm, entry) {
  let weight = 0; const matched = []; const seen = new Set();
  const padded = " " + claimNorm + " ";
  for (const kw of entry.keywords) {
    const k = normalize(kw);
    if (!k || seen.has(k)) continue; seen.add(k);
    if (padded.includes(" " + k + " ")) { weight += k.includes(" ") ? 1.5 : 1; matched.push(kw); }
  }
  return { score: Math.min(1, weight / 3), weight, matched };
}

const NUM_WORDS = { /* ek/do aam lafz hain, number nahi ginte — lekin "do sau" = 200 */ teen:3, chaar:4, char:4, paanch:5, panch:5, chhe:6, saat:7, aath:8, nau:9, dus:10, gyarah:11, sau:100, hazaar:1000, hazar:1000 };
const MULTIPLIERS = { do:2, teen:3, chaar:4, char:4, paanch:5, panch:5, chhe:6, saat:7, aath:8, nau:9, dus:10 };
export function claimNumbers(claimNorm) {
  const nums = []; const toks = claimNorm.split(" ");
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i], next = toks[i + 1];
    if (MULTIPLIERS[t] !== undefined && (next === "sau" || next === "hazaar" || next === "hazar")) {
      nums.push(MULTIPLIERS[t] * NUM_WORDS[next]); i++; continue;
    }
    if (/^\d+$/.test(t)) nums.push(parseInt(t, 10));
    else if (NUM_WORDS[t] !== undefined) nums.push(NUM_WORDS[t]);
  }
  return nums;
}

// ---------- Non-claim hook (Part 2 / subscribe / next video) ----------
// Ye jumle dawa nahi, video ka hook hain — inpar source verdict dena hi galat hai.
export function isNonClaim(text) {
  const t = normalize(text);
  return /\bpart\s*\d+\b/.test(t)
    || /(agla part|next part|dusra part|part do|ek ghante me|kal aayega|jald aayega|video aayega|subscribe|follow karo|comment karo|like karo|share karo channel|aisa kya hua jisne|phir kya hua aage)/.test(t)
    // Audience sawal / CTA — dawa nahi, engagement hook hai
    || /(comment mein batao|comment me batao|kya aapko lagta|aapko kya lagta|apni raay batao|aapki raay kya|batao comment)/.test(t)
    // Production meta — video banane ka sawal, kahani ka claim nahi
    || /((face|chehra|chehre|carecter|character).{0,30}(noor rakh|noor hona|noor rakho|dikhana|banana))/.test(t)
    || /(noor rakhna h|thumbnail me|voice over kar|animation me dikha)/.test(t);
}

// Seekh / moral jumla — kahani se alag check hoga, source na mile to ye
// "confirm nahi" wala dawa nahi, sirf seekh hai (blocker nahi banta).
export function isLesson(text) {
  const t = normalize(text);
  return /^(yaad rakho|isse seekh|is kahani se seekh|sabaq ye|seekh ye|moral)/.test(t)
    || /(is kahani se seekh|isse ye seekh|yaad rakho agar)/.test(t);
}

// Source citation jumla — "Bukhari Hadith number ..." kahani ka hissa nahi,
// hawala hai; kahani match ho to usi source se confirm hoga.
export function isCitation(text) {
  const t = normalize(text);
  return /(bukhari|muslim).{0,40}(hadith number|hadith no|mein hai|me hai)/.test(t)
    || /(ye sachcha waqia hai|ye waqia sahih|source sahih|hawala sahih)/.test(t);
}

// ---------- Adab hard rules (creator preflight) ----------
export function checkAdab(text) {
  const t = normalize(text); const flags = [];
  if (/(sawab|jannat|gunah maaf).{0,30}(pakka|guarantee|pakki|zaroor milega)/.test(t) || /(pakka|guarantee).{0,30}(sawab|jannat)/.test(t))
    flags.push({ rule:"sawab-guarantee", msg:"Sawab/jannat ki guarantee ka dawa hai — source ke baghair ye claim publish mat karo." });
  if (/(nabi|prophet|rasool).{0,30}(chehra|face|tasveer|photo|drawing)/.test(t))
    flags.push({ rule:"depiction", msg:"Prophet depiction ka ishara hai — Noor/light only rakho, chehra kabhi nahi." });
  if (/(forward|share|bhejo).{0,30}(sawab|jannat|gunah)/.test(t))
    flags.push({ rule:"forward-sawab", msg:"Forward karne par sawab ka dawa hai — iska source nahi hota, hatao." });
  return flags;
}

// ---------- Mandate checker (invariant yahin enforce hota hai) ----------
export function checkClaim(claim, corpus = CORPUS) {
  const norm = normalize(claim);
  let best = null;
  for (const entry of corpus) {
    const { score, matched } = scoreEntry(norm, entry);
    if (!best || score > best.score) best = { entry, score, matched };
  }
  const adab = checkAdab(claim);
  const base = { claim, entryId: best?.entry.id || null, score: best ? +best.score.toFixed(3) : 0, matched: best?.matched || [], adab };

  // Detail guard: claim me number hai jo source entry me nahi — joda hua detail, abstain.
  const nums = claimNumbers(norm);
  const detailMismatch = best && nums.some(n => !(best.entry.allowedNumbers || []).includes(n));

  if (!best || best.score < TAU) {
    return { ...base, verdict:"abstain", grade:"NoSource", source:null, ref:null, citationHash:null,
      reason:"Source nahi mila — main confirm nahi karunga. (Not found ka matlab jhoota sabit hona nahi hai.)" };
  }
  const citationHash = sha256(`${best.entry.id}|${best.entry.source}|${best.entry.ref}|${best.entry.summary}`);
  if (detailMismatch) {
    return { ...base, verdict:"abstain", grade:best.entry.grade, source:best.entry.source, ref:best.entry.ref,
      title:best.entry.title, summary:best.entry.summary, citationHash,
      reason:`Asal waqia source me hai (${best.entry.ref}), lekin claim ka number/detail (${nums.join(", ")}) source se match nahi karta — is tafseel ko confirm nahi karunga.` };
  }
  if (!CONFIRM_GRADES.has(best.entry.grade)) {
    return { ...base, verdict:"abstain", grade:best.entry.grade, source:best.entry.source, ref:best.entry.ref,
      title:best.entry.title, summary:best.entry.summary, citationHash,
      reason: best.entry.grade === "Zaeef"
        ? "Ye riwayat zaeef kahi gayi hai — sahih keh kar confirm nahi karunga."
        : best.entry.grade === "Seerah"
        ? "Ye tafseel Seerah ki riwayat me aati hai, Quran ya Sahih hadith me is lafz ke saath nahi — is liye SANAD isey Quran/Sahih keh kar confirm nahi karega. Caption me saaf likho: 'Seerah riwayat ke mutabiq'."
        : "Is dawe ka mustanad source nahi mila — confirm nahi karunga." };
  }
  // Invariant gate: yahan tak sirf score>=TAU, grade Quran/Sahih, hash maujud.
  return { ...base, verdict:"confirm", grade:best.entry.grade, source:best.entry.source, ref:best.entry.ref,
    title:best.entry.title, summary:best.entry.summary, ayah:best.entry.ayah || null, citationHash,
    reason:`Source mil gaya: ${best.entry.source} ${best.entry.ref}. Ye fatwa nahi, sirf saboot hai.` };
}

// ---------- Story-level verdict ----------
// Pehle poori kahani match karo. Strong match (5+ alag keywords, narration
// ke 4+ jumle, dusre entry se saaf aage) ho to kahani ke jumle usi source
// se judte hain — har jumla akela NoSource nahi hota. Hifazat: jo jumla
// khud kisi dusre entry se strong match kare (joda hua claim), adab flag
// rakhe, ya number detail mismatch kare, wo alag hi check hoga.
const STORY_IDS = new Set(["ashab-kahf","yunus-machli","maryam-isa","musa-khidr","yusuf-sapna","ibrahim-aag","nuh-kashti","ayub-sabr","sulayman-cheenti","ashab-fil"]);
function storyMatch(narrationText, corpus) {
  const norm = normalize(narrationText);
  const STOP = new Set(["allah","aadmi","logon","kaha","gaya","phir","usne","uski","uske","mein","hain","tha","thi","the","kar","karke","sahih","bukhari","muslim","hadith","quran","surah","hazrat","farmaya","bayan","karta","karti","wala","wali","wale","apne","apni","yeh","woh","aur","nahi","bhi","se","ko","ka","ki","ke","me","par"]);
  const toks = new Set(norm.split(" ").filter(Boolean));
  const ranked = corpus
    .filter(e => (e.story || STORY_IDS.has(e.id)) && CONFIRM_GRADES.has(e.grade))
    .map(entry => {
      const s = scoreEntry(norm, entry);
      // Natural bayan me exact phrase aksar toot jata hai ("buri basti chhodo",
      // "baalisht zyada qareeb") — is liye keywords ke distinctive lafz bhi gino.
      const kwToks = new Set(entry.keywords.flatMap(k => normalize(k).split(" "))
        .filter(t => t.length >= 4 && !STOP.has(t)));
      const tokenHits = [...kwToks].filter(t => toks.has(t)).length;
      return { entry, ...s, tokenHits, combined: s.weight + 0.25 * tokenHits };
    })
    .sort((a, b) => b.combined - a.combined);
  const [top, second] = ranked;
  if (!top) return null;
  const strongPhrase = top.matched.length >= 5 && top.weight >= 6;
  const strongTokens = top.matched.length >= 3 && top.weight >= 4.5 && top.tokenHits >= 8;
  if (!strongPhrase && !strongTokens) return null;
  if (second && top.combined < second.combined + 2) return null; // ambiguous
  top.vocab = new Set(normalize([top.entry.title, top.entry.summary, ...top.entry.keywords].join(" "))
    .split(" ").filter(t => t.length >= 4 && !STOP.has(t)));
  top.keyVocab = new Set(normalize([top.entry.title, ...top.entry.keywords].join(" "))
    .split(" ").filter(t => t.length >= 4 && !STOP.has(t)));
  return top;
}
function inheritedClaim(claim, story, kind, matched) {
  const e = story.entry;
  return { claim, entryId: e.id, kind, inherited: true, verdict: "confirm", grade: e.grade,
    source: e.source, ref: e.ref, title: e.title, summary: e.summary, ayah: e.ayah || null,
    score: +story.score.toFixed(3), matched, adab: checkAdab(claim),
    citationHash: sha256(`${e.id}|${e.source}|${e.ref}|${e.summary}`),
    reason: kind === "citation"
      ? `Hawala sahi hai: poori kahani ka source ${e.source} ${e.ref} hai.`
      : `Ye jumla usi kahani ka hissa hai jiska source mil gaya: ${e.source} ${e.ref}. Fatwa nahi, sirf saboot.` };
}
export function checkStory(text, corpus = CORPUS) {
  const parts = decompose(text);
  const skipped = parts.filter(isNonClaim);
  const rest = parts.filter(p => !isNonClaim(p));
  const narration = rest.filter(p => !isLesson(p) && !isCitation(p));
  const story = narration.length >= 4 ? storyMatch(narration.join(". "), corpus) : null;
  const claims = rest.map(part => {
    if (isLesson(part)) {
      const own = checkClaim(part, corpus);
      return own.verdict === "confirm" ? { ...own, kind: "lesson" }
        : { ...own, kind: "lesson", verdict: "lesson", grade: "NoSource",
            reason: "Ye kahani ki seekh hai, source ka dawa nahi — is liye is par confirm/abstain verdict nahi. Seekh ko apni baat keh kar bayan karo, hadith ka hawala mat do." };
    }
    if (isCitation(part) && story) return inheritedClaim(part, story, "citation", story.matched.slice(0, 4));
    const own = checkClaim(part, corpus);
    if (!story) return { ...own, kind: "claim" };
    if (own.verdict === "confirm" && own.entryId === story.entry.id) return { ...own, kind: "narration" };
    if (own.score >= TAU && own.entryId !== story.entry.id) return { ...own, kind: "claim" }; // joda hua alag claim
    if (own.adab.length) return { ...own, kind: "claim" };
    const nums = claimNumbers(normalize(part));
    if (nums.some(n => !(story.entry.allowedNumbers || []).includes(n))) {
      const e = story.entry;
      return { ...own, kind: "claim", verdict: "abstain", grade: e.grade, source: e.source, ref: e.ref,
        title: e.title, summary: e.summary, entryId: e.id,
        citationHash: sha256(`${e.id}|${e.source}|${e.ref}|${e.summary}`),
        reason: `Kahani ka source hai (${e.ref}), lekin is jumle ka number/detail (${nums.join(", ")}) source se match nahi karta — is tafseel ko confirm nahi karunga.` };
    }
    const sent = scoreEntry(normalize(part), story.entry);
    const toks = normalize(part).split(" ").filter(Boolean);
    // Kahani ke khulase/keywords ke lafz share kare to ye usi waqia ka jumla hai
    // (exact phrase zaroori nahi: "raahib ko bhi qatl" bhi judta hai).
    const shared = toks.filter(t => story.vocab.has(t));
    if (sent.matched.length >= 1 || shared.length >= 2 || toks.some(t => story.keyVocab.has(t)) || toks.length <= 7)
      return inheritedClaim(part, story, "narration", sent.matched.length ? sent.matched : shared.slice(0, 4));
    return { ...own, kind: "claim" }; // lamba jumla, kahani se koi lafz match nahi — alag check
  });
  const receiptHash = sha256((story ? story.entry.id + "::" : "") + claims.map(c => `${c.verdict}|${c.grade}|${c.citationHash || "none"}`).join("::"));
  return { claims, skipped, receiptHash,
    story: story ? { id: story.entry.id, title: story.entry.title, grade: story.entry.grade,
      source: story.entry.source, ref: story.entry.ref, score: +story.score.toFixed(3), matched: story.matched } : null,
    confirmed: claims.filter(c => c.verdict === "confirm").length,
    abstained: claims.filter(c => c.verdict === "abstain").length,
    lessons: claims.filter(c => c.verdict === "lesson").length };
}

// ---------- Grade samjhao (parent-friendly) ----------
export const GRADE_INFO = {
  Quran: { label:"Quran me hai", matlab:"Ye baat Quran ki ayat se sabit hai. Ayat number diya gaya hai, khud khol kar padh sakte ho." },
  Sahih: { label:"Sahih hadith", matlab:"Ye riwayat Sahih al-Bukhari ya Sahih Muslim me hai — sabse mustanad hadith kitabein." },
  Zaeef: { label:"Zaeef riwayat", matlab:"Muhaddiseen ne is riwayat ko kamzor kaha hai. Is liye SANAD isey sahih keh kar confirm nahi karta." },
  Seerah: { label:"Seerah riwayat", matlab:"Ye tafseel Seerah ki kitabon/riwayaton me aati hai, lekin Quran ya Sahih al-Bukhari/Muslim me is lafz ke saath sabit nahi. SANAD isey jhoota nahi kehta — sirf Quran/Sahih keh kar confirm nahi karta. Kehna hai to saaf kaho: 'Seerah riwayat ke mutabiq'." },
  NoSource: { label:"Source nahi mila", matlab:"Is dawe ka mustanad source SANAD ko nahi mila. Iska matlab ye nahi ke baat pakka jhooti hai — matlab sirf ye ke saboot ke baghair confirm karna galat hoga." },
};

// ---------- Creator preflight: Publish Se Pehle ----------
export function preflightScript(text, corpus = CORPUS) {
  const r = checkStory(text, corpus);
  const adabFlags = r.claims.flatMap(c => c.adab);
  const blockers = [];
  for (const c of r.claims) if (c.verdict === "abstain") blockers.push(c.grade === "Seerah" ? `Seerah tafseel hai — caption/script me saaf likho "Seerah riwayat ke mutabiq", Quran ka hawala mat do: "${c.claim.slice(0,80)}"` : `Source confirm nahi: "${c.claim.slice(0,80)}" (${c.grade})`);
  for (const a of adabFlags) blockers.push(`Adab: ${a.msg}`);
  const decision = blockers.length === 0 ? "PUBLISH" : "HOLD";
  return { decision, blockers, ...r,
    summary: decision === "PUBLISH"
      ? "Har claim ka source mil gaya aur adab flag koi nahi. Caption me source zaroor likho."
      : "Ruko — neeche wale hisse theek kiye baghair publish mat karo. Ya source jodo, ya wo hissa hata do." };
}

// ---------- WhatsApp share receipt ----------
export function buildShareText(result, url = "https://sanad-ashy-zeta.vercel.app/") {
  const lines = ["*SANAD — Source Hai Kya?*"];
  if (result.story) lines.push(`✅ Kahani ka source mila (${result.story.grade}): ${result.story.title} — ${result.story.grade === "Quran" ? "Quran " + result.story.ref : result.story.ref} (${result.confirmed} jumle usi waqia ke)`);
  for (const c of result.claims.filter(c => !c.inherited && c.verdict !== "lesson")) {
    lines.push(c.verdict === "confirm"
      ? `✅ Source mila (${c.grade}): ${c.title || c.claim} — ${c.grade==='Quran' ? 'Quran '+c.ref : c.ref}`
      : `✋ Confirm nahi (${c.grade}): ${c.claim}`);
  }
  lines.push(`Receipt: ${result.receiptHash.slice(0,16)}…`);
  lines.push("Fatwa nahi, sirf saboot. Apna claim check karo: " + url);
  return lines.join("\n");
}

// ---------- Input samjho: error states ----------
export function validateInput(text) {
  const t = String(text || "").trim();
  if (!t) return { ok:false, code:"empty", msg:"Pehle kahani ya forward yahan paste karo, phir check dabao." };
  if (t.length < 8) return { ok:false, code:"short", msg:"Ye bahut chhota hai. Poori baat likho — misal: 'Yunus machli ke pet me dua karte rahe'." };
  if (t.length > 2000) return { ok:false, code:"long", msg:"Ye bahut lamba hai (2000 characters se zyada). Sirf wo hissa paste karo jiska source chahiye." };
  if (/[\u0600-\u06FF\u0900-\u097F]/.test(t)) return { ok:false, code:"script", msg:"SANAD abhi Roman Hindi samajhta hai (jaise 'ye kahani sach hai kya'). Urdu/Hindi script wali baat ko Roman me likh kar bhejo." };
  return { ok:true };
}
