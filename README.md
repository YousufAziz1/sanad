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
- **Story-level verdict:** Pehle poori kahani match hoti hai (5+ alag keywords). Strong match par narration jumle usi source se judte hain — misal sau-qatl tauba (Bukhari 3470 · Muslim 2766) ke 20 jumle confirm, seekh alag, comment/face-noor meta skip. Joda hua alag claim ya number-detail mismatch phir bhi alag abstain hota hai.
- **Calibrated abstention:** 143 labelled claims (`eval/cases.json`) — **143/143 pass, false-confirmation 0/143**. "Not found ≠ fabricated" — ye honesty hi brand hai.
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
node tests/test.mjs     # 143 eval + invariant property + decomposition + fallback
npx serve .             # demo UI (Roman Hindi), phir browser me kholo
```

Vercel: repo import karo, framework "Other", root directory `.` — `index.html` + `src/` static deploy ho jayega (`vercel.json` maujud hai).

Future AGI tracing (optional): `.env.example` dekho, `FI_API_KEY` apne console se lo, kabhi commit mat karo.

## Honest limitations

- Corpus abhi chhota hai (85 graded entries: Quran / Sahih / Seerah / Zaeef / NoSource — Seerah tafseel Quran/Sahih keh kar confirm nahi hoti, sirf label ke saath bayan hoti hai) — corpus miss par SANAD abstain karta hai, jhoota confirm nahi. Ye design hai, bug nahi, lekin coverage badhani padegi.
- Keyword retrieval paraphrase miss kar sakta hai; LLM sirf samjhane ke liye baad me judega, faisla hamesha deterministic checker ka rahega.
- Grade ki aakhri tafseel ke liye mustanad ulama / Sunnah.com se verify karo. SANAD fatwa nahi deta.
- Validation gate abhi baaki hai: asli audience se 30+ doubtful claims aur creators se paid preflight — demand sabit hue bina scale ka dawa nahi.

## Paisa / future

Parents ₹149/month family plan, creators ₹299/month "Publish Se Pehle" preflight. 100 creators × ₹299 + 135 parents × ₹149 ≈ ₹50,015/month. Ek engine, do hackathon: Future AGI (7 Jan, eval demo) aur Twilio Voice AI (26 Jan, Roman Hindi voice call demo).


## Product detail (target audience: Roman Hindi parents + creators)

- **Do mode:** Parent (bachon/forward se pehle check) aur Creator "Publish Se Pehle" preflight — PUBLISH/HOLD decision, blockers ki list ke saath (`preflightScript`).
- **Onboarding:** 3-step "kaise kaam karta hai", grouped misalein (source milega / confirm nahi / mili-juli kahani), grade ka matlab parent-friendly bhasha me, FAQ.
- **Share receipt:** WhatsApp share (`wa.me`), receipt copy, print/PDF — har verdict ke saath citation + receipt hash.
- **Mobile pehle:** bade tap target (48px), sticky header, voice input (Web Speech, hi-IN, jahan available), clipboard paste, char count, Ctrl+Enter.
- **Error states:** khaali/chhota/lamba input aur Urdu-Hindi script par saaf Roman Hindi rehnumai (`validateInput`); live ayat fail ho to offline summary, demo dead nahi.
- **Privacy:** claim browser me hi check hota hai, server par nahi jata; history sirf localStorage me, ek tap me mit ti hai; analytics placeholder claim text kabhi nahi bhejta.
- **Accessibility/SEO:** skip link, aria-live verdict, focus outline, reduced-motion, dark mode, OG/Twitter meta, canonical, JSON-LD, favicon, PWA manifest, robots + sitemap.

## Screenshots

| Screen | Kya dikhna chahiye | File |
|---|---|---|
| Home / hero | "Viral kahani sach hai kya? Source hai kya?" + trust badges + invariant | `docs/screenshots/home.png` (deploy ke baad lo) |
| Confirm verdict | Yunus misal — SOURCE MILA, Quran 37:139-148, live ayat button | `docs/screenshots/confirm.png` |
| Abstain verdict | Cheen misal — CONFIRM NAHI, Zaeef grade, "ab kya karo" | `docs/screenshots/abstain.png` |
| Creator HOLD | Forward misal — HOLD + blockers list | `docs/screenshots/creator-hold.png` |
| Mobile | 390px width, chips + check button bina scroll ke | `docs/screenshots/mobile.png` |

Screenshot lene ka tareeka: live site kholo, misal chip dabao, phir screenshot lo. Koi key/secret screen par kabhi nahi aana chahiye.

## Omega agent (Future AGI — Track 01: Best agent for a real job)

SANAD engine Omega tool hai (`omega/workflow.mjs`): input → `sanad_check` tool (deterministic checker, LLM faisla nahi karta) → reporter agent → output.

```bash
npm install
node omega/run.mjs "Ek aadmi ne sau qatl kiye the..."   # free, echo model, no API key
node omega/run.mjs --resume                              # interrupt ke baad wahi task pura
node --test omega/workflow.test.mjs                      # 2 tests: PUBLISH + HOLD/abstain
```

- Judge beech me roke to checkpoint (`omega/.checkpoint.json`) se `--resume` wahi task deterministic receipt ke saath pura karta hai.
- Real model: `SANAD_MODEL=openai:gpt-4o-mini` + provider key env me (key kabhi repo/chat me nahi). Default echo model bilkul free hai.
- Anti-hallucination: confirm sirf invariant se hota hai (score ≥ 0.5 AND grade ∈ {Quran, Sahih} AND citationHash); source na mile to agent abstain karta hai, kahani nahi banata. Eval 143/143, false-confirmation 0.
