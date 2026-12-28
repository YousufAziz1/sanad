// AlQuran Cloud — bilkul free, no key. https://alquran.cloud/api
// Network/API fail ho to offline corpus summary fallback hai: demo kabhi dead nahi.
// Translation ka credit translator ko jata hai (en.asad = Muhammad Asad).
export async function fetchAyah(ref, fetcher = globalThis.fetch) {
  if (!ref || typeof fetcher !== "function") return { ok:false, fallback:true, reason:"no-fetcher" };
  try {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
    const res = await fetcher(`https://api.alquran.cloud/v1/ayah/${encodeURIComponent(ref)}/en.asad`,
      ctrl ? { signal: ctrl.signal } : undefined);
    if (timer) clearTimeout(timer);
    if (!res || !res.ok) return { ok:false, fallback:true, reason:`http-${res ? res.status : "none"}` };
    const json = await res.json();
    const d = json && json.data;
    if (!d || !d.text) return { ok:false, fallback:true, reason:"empty" };
    return { ok:true, fallback:false, ref, text:d.text,
      surah:d.surah ? d.surah.englishName : null, numberInSurah:d.numberInSurah,
      edition:"en.asad (Muhammad Asad translation, via AlQuran Cloud)" };
  } catch (e) {
    return { ok:false, fallback:true, reason:String(e && e.name || e) };
  }
}
