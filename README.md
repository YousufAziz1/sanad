# SANAD — Source Hai Kya?

**Problem:** Har roz viral Islamic kahaniyan aur WhatsApp forwards Roman Hindi me ghoomte hain — "ye kahani sach hai kya?" Parent aur creator ke paas check karne ka koi asaan, apni bhasha wala tareeka nahi. Generic AI checker ulta khatra hai: wo zaeef/man-ghadat baat ko bhi pure confidence se "sahih" bol deta hai.

**Solution:** SANAD har claim ko Quran/hadith source se jodta hai, grade batata hai (Quran / Sahih / Zaeef / Source nahi mila), aur source na mile to saaf bolta hai: **"Source nahi mila — main confirm nahi karunga."** Fatwa nahi, sirf saboot.

## Math / Proof — mandate invariant (yahi product hai)

```
Confirm(claim)  ⇒  RetrievalScore ≥ τ (0.5)  AND  Grade ∈ {Quran, Sahih}  AND  CitationHash maujud
```

- Faisla LLM nahi karta — deterministic mandate checker karta hai (`src/sanad.js`). Is invariant ke bahar confirm mumkin hi nahi; 1,000 random claims par property test ye sabit karta hai.
- **Retrieval score:** `min(1, matchedWeight / 3)`, phrase keyword = 1.5, single token = 1. Ek akela generic lafz (0.33) kabhi confirm nahi kar sakta.
- **Claim decomposition:** Kahani chhote claims me toot ti hai, har hissa alag source se judta hai. Ek hissa Quran se, dusra joda hua — verdict alag-alag.
- **Detail guard:** Claim ka number (40 saal, 7 naujawan, 27 Ramadan) source entry se match na kare to asal waqia hone par bhi tafseel confirm nahi hoti.
- **Citation hash-chain:** Har verdict ke saath SHA-256 citation hash + poore verdict ka receipt hash. Baad me verdict badlo to hash match nahi hoga.
- **Calibrated abstention:** 50 labelled claims (`eval/cases.json`) — **50/50 pass, false-confirmation 0/50**. "Not found ≠ fabricated" — ye honesty hi brand hai.
- **Adab hard rules:** Sawab/jannat guarantee, forward-par-sawab, prophet depiction — deterministic block/flag (creator "Publish Se Pehle" preflight).

## Kyun ye copy karna mushkil hai

Generic hadith checker exist karte hain (English/Arabic apps). SANAD ka moat code nahi hai: 400k-view Islamic audience (@hikayatehidayat) ka distribution, Roman Hindi kaan, jee kar seekha adab rulebook, aur har check se badhta graded claim corpus.

## Free stack (₹0)

| Hissa | Free sach | Fallback |
|---|---|---|
| AlQuran Cloud API | Bilkul free, no key (`src/alquran.js`) | Offline graded corpus (`src/corpus.js`) — demo kabhi dead nahi |
| Retrieval + checker | Local deterministic JS, koi API nahi | — |
| Demo hosting | Vercel static (repo root `index.html`) | Local `npx serve .` |
| Future AGI tracing/evals | Free tier, `FI_API_KEY` env (`src/tracing.py`) | Bina key ke deterministic demo mode |
| Voice (Twilio phase) | Deepgram/Sarvam free credit, Twilio $25 promo | TwiML Gather |

Translation credit translator ko jata hai (en.asad = Muhammad Asad, via AlQuran Cloud). Hadith grade hamara apna verdict nahi — Bukhari/Muslim entries hi "Sahih" confirm hoti hain, zaeef entries confirm kabhi nahi.

## Chalao

```bash
node tests/test.mjs     # 50 eval + invariant property + decomposition + fallback
npx serve .             # demo UI (Roman Hindi), phir browser me kholo
```

Vercel: repo import karo, framework "Other", root directory `.` — `index.html` + `src/` static deploy ho jayega (`vercel.json` maujud hai).

Future AGI tracing (optional): `.env.example` dekho, `FI_API_KEY` apne console se lo, kabhi commit mat karo.

## Honest limitations

- Corpus abhi chhota hai (~28 graded entries) — corpus miss par SANAD abstain karta hai, jhoota confirm nahi. Ye design hai, bug nahi, lekin coverage badhani padegi.
- Keyword retrieval paraphrase miss kar sakta hai; LLM sirf samjhane ke liye baad me judega, faisla hamesha deterministic checker ka rahega.
- Grade ki aakhri tafseel ke liye mustanad ulama / Sunnah.com se verify karo. SANAD fatwa nahi deta.
- Validation gate abhi baaki hai: asli audience se 30+ doubtful claims aur creators se paid preflight — demand sabit hue bina scale ka dawa nahi.

## Paisa / future

Parents ₹149/month family plan, creators ₹299/month "Publish Se Pehle" preflight. 100 creators × ₹299 + 135 parents × ₹149 ≈ ₹50,015/month. Ek engine, do hackathon: Future AGI (7 Jan, eval demo) aur Twilio Voice AI (26 Jan, Roman Hindi voice call demo).
