# SANAD — Future AGI Hacks Submission Pack (copy-paste ready)

Deadline: **7 Jan 2027, 11:59 PM IST** · Spaces dashboard → Future AGI Hacks → Project submission
Prize sach (dashboard announcement): Winner $250 / Runner-up $150 / $100 — total $500. Headline $5,000 par bharosa mat karo.

## 1. Track choice

**Track 5 — Research and knowledge work** ✅

Kyun: SANAD ka core kaam knowledge verification hai — claim ko source se jodna, grade dena, saboot na mile to abstain karna. Ye "Real business" (orders/payments) nahi hai; MandateShop wala angle ab nahi hai, team name MandateShop hai par project SANAD hai — form me project name SANAD hi likhna.
Backup agar track list me naam alag dikhe: **Open innovation**.

## 2. Form fields — exact copy-paste

**Project name:**
```
SANAD — Source Hai Kya?
```

**Tagline (short, agar field ho):**
```
Roman Hindi Islamic claim checker that confirms only with a graded source — otherwise it refuses.
```

**Track:**
```
Research and knowledge work
```

**GitHub repo:**
```
https://github.com/YousufAziz1/sanad
```

**Live link:**
```
https://sanad-ashy-zeta.vercel.app/
```

**Tech stack:**
```
Vanilla JavaScript (deterministic mandate checker + retrieval), AlQuran Cloud free API (no key), offline graded corpus, SHA-256 citation/receipt hashing, Python Future AGI tracing + faithfulness eval wiring (FI_API_KEY via env), Vercel static hosting. Zero paid services.
```

**Problem description (main field — ye paste karo):**
```
Every day, viral Islamic stories and WhatsApp forwards circulate in Roman Hindi, and parents and creators ask one question: "Ye kahani sach hai kya?" (Is this story true?) They have no easy way to check in their own language. A generic AI checker makes it worse — it confidently labels weak or fabricated claims as authentic.

SANAD is a Roman Hindi claim-checking agent. It decomposes a story into small claims, retrieves graded sources (Quran / Sahih Bukhari-Muslim / Zaeef / not found) from an offline graded corpus plus the free AlQuran Cloud API, and shows the grade with a citation hash. If no reliable source is found, it says clearly: "Source nahi mila — main confirm nahi karunga." It gives evidence, never a fatwa, and "not found" is never presented as "fabricated".

The decision is not made by an LLM. A deterministic mandate checker enforces the invariant: Confirm(claim) ⇒ RetrievalScore ≥ 0.5 AND Grade ∈ {Quran, Sahih} AND CitationHash exists. Outside this invariant, confirmation is impossible — proven by a 1,000-random-claim property test. A detail guard blocks confirmation when a claim's number (e.g. 40 years, 7 youths) does not match the source, and adab hard rules flag sawab/jannat guarantees and forward-for-reward messages. On 143 labelled eval claims SANAD scores 143/143 with 0 false confirmations.

I built this from lived experience: my Islamic story reels (@hikayatehidayat) reached 400,000 views, and source-checking every story by hand is the bottleneck. Future: parents ₹149/month family plan, creators ₹299/month "Publish Se Pehle" preflight before posting a story.
```

**Anti-hallucination paragraph (agar alag field ho):**
```
SANAD cannot hallucinate a confirmation because the LLM never decides. Confirmation requires all three: retrieval score ≥ 0.5, grade Quran or Sahih, and a SHA-256 citation hash — enforced by a deterministic checker and a 1,000-case property test. Weak (zaeef) and unsourced viral claims are shown as such and never confirmed; detail mismatches force abstention. Eval: 143 labelled claims, 143/143 pass, false-confirmation 0/143. Future AGI tracing + faithfulness eval wiring is included (src/tracing.py) to observe every verdict against its source context.
```

**Setup steps (agar field ho):**
```
git clone https://github.com/YousufAziz1/sanad
cd sanad
node tests/test.mjs   # 143 eval claims + invariant property test
npx serve .           # Roman Hindi demo UI
```
Live demo bina setup ke: https://sanad-ashy-zeta.vercel.app/

## 3. Demo video script — 2 minute (screen record, camera nahi)

Pehle live site kholo, zoom 110%, notifications band. Har step par bolna hai (voice ya captions — Roman Hindi captions chalenge).

| Time | Screen par karo | Bolo |
|---|---|---|
| 0:00–0:15 | Live site ka top dikhao | "Har roz viral Islamic kahani ghoomti hai — sach hai kya? SANAD Roman Hindi me source check karta hai. Source mile to saboot, na mile to confirm nahi karega. Fatwa nahi, sirf saboot." |
| 0:15–0:35 | Chip 1 click: "Yunus machli ke pet me…" | "Sahi claim — Quran source, grade, citation hash ke saath confirm. 'Quran ayat live dekho' se asli ayat bhi khulti hai." (button click karke dikhao) |
| 0:35–0:55 | Chip 2: "Ilm hasil karo chahe Cheen jana pade" | "Ye mashhoor baat zaeef hai — SANAD confirm nahi karta, grade saaf dikhata hai. Yahi wo jagah hai jahan normal AI jhoota confidence deta hai." |
| 0:55–1:15 | Chip 3: "Ye message dus logo ko bhejo jannat pakki hai" | "Forward-par-jannat guarantee — adab rule ise flag karta hai. Sawab ka waada koi agent nahi kar sakta." |
| 1:15–1:35 | Chip 4: mixed kahani (Ashab Kahf + Rajab namaz) | "Kahani do hisso me tootti hai — ek hissa Quran se confirm, joda hua hissa abstain. Poori kahani ko ek jhoota label nahi milta." |
| 1:35–1:50 | Terminal: `node tests/test.mjs` chalao | "Proof: 143 labelled claims, 143/143 pass, false-confirmation zero. Aur 1,000 random claims par invariant test — confirm sirf tab, jab score, grade aur citation hash teeno hon." |
| 1:50–2:00 | Future AGI trace/eval screenshot dikhao | "Future AGI tracing se har verdict source ke against observe hota hai. SANAD — source hai kya? Nahi hai, to confirm nahi." |

Video YouTube par **Unlisted ya Public** upload karo (Private mat karna — judge nahi dekh payega), title: `SANAD — Source Hai Kya? | Future AGI Hacks Demo`. Link form me paste karo.

## 4. Trace / eval screenshot steps (+10 bonus)

⚠️ Sach pehle: tracing wiring code me hai (`src/tracing.py`), lekin live trace tabhi banega jab tumhari Future AGI API key se run hoga. Screenshot me key kabhi mat dikhana — key wali line crop karna.

1. https://app.futureagi.com login karo (wahi email jo registration me diya) → API key copy karo. **Key chat me mat bhejna.**
2. PC par PowerShell kholo, sanad folder me jao. Key sirf usi window ke liye set karo:
   ```powershell
   $env:FI_API_KEY="yahan-apni-key-paste-karo"
   ```
3. Packages install (ek baar):
   ```powershell
   pip install fi-instrumentation-otel traceai-openai ai-evaluation
   ```
4. Chalao:
   ```powershell
   python src/tracing.py
   ```
   "SANAD tracing ready" aana chahiye. Agar error aaye to screenshot bhejo (key crop karke), main fix karunga — khud guess mat karo.
5. app.futureagi.com dashboard me project **sanad** kholo → trace dikhe to uska screenshot lo. Eval/faithfulness score dikhe to dusra screenshot.
6. Agar live trace na bane: terminal me `node tests/test.mjs` ka output screenshot lo (143/143, false-confirmation 0/143) — ye eval evidence hai. Form me sach likho ki tracing wiring included hai; jo screenshot hai wahi lagao, bana hua trace claim mat karo.

## 5. Submit se pehle checklist

- [ ] Live link khul raha hai, 5 chips kaam kar rahe hain (verified 28 Dec: site live hai)
- [ ] Repo public hai, README upar problem/math dikhata hai
- [ ] Demo video public/unlisted, 3 minute se kam, link khul raha hai
- [ ] Trace ya test-output screenshot laga hai, key kahin nahi dikh rahi
- [ ] Track = Research and knowledge work, project name = SANAD
- [ ] Submit karke dashboard me "submitted" dikhe — screenshot le lo, wahi saboot hai
