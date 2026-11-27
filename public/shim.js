/* Claude 사이트 안에서만 있던 claude.use("sample"/"downloads")를 Vercel API 호출로 대체 */
(function () {
  var KEY = "petsland_access_code";
  function getCode(force) {
    var c = ""; try { c = localStorage.getItem(KEY) || ""; } catch (e) {}
    if (!c || force) { c = window.prompt("접속 코드를 입력하세요") || ""; try { localStorage.setItem(KEY, c); } catch (e) {} }
    return c;
  }
  function b64(blob) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(",")[1]); }; r.onerror = rej; r.readAsDataURL(blob); }); }
  function extract(text) {
    var t = text.replace(/```(?:json)?/gi, "").trim();
    var a = t.indexOf("["), o = t.indexOf("{"), s = a >= 0 && (o < 0 || a < o) ? a : o;
    if (s < 0) throw { code: "invalid_json", message: "JSON 없음" };
    var end = t[s] === "[" ? t.lastIndexOf("]") : t.lastIndexOf("}");
    try { return JSON.parse(t.slice(s, end + 1)); } catch (e) { throw { code: "invalid_json", message: "JSON 해석 실패" }; }
  }
  async function call(prompt, opts) {
    opts = opts || {};
    var images = []; for (var i = 0; i < (opts.images || []).length; i++) images.push(await b64(opts.images[i]));
    for (var attempt = 0; attempt < 2; attempt++) {
      var r;
      try {
        r = await fetch("/api/claude", { method: "POST", signal: opts.signal, headers: { "content-type": "application/json", "x-access-code": getCode(attempt > 0) }, body: JSON.stringify({ prompt: prompt, images: images, tier: opts.modelTier }) });
      } catch (e) { if (e && e.name === "AbortError") throw { code: "cancelled" }; throw { code: "network", message: "서버에 연결하지 못했습니다" }; }
      if (r.status === 401) { if (attempt === 0) continue; throw { code: "session_expired" }; }
      var d = await r.json().catch(function () { return {}; });
      if (!r.ok) {
        if (d.code === "rate_limited") throw { code: "rate_limited", reason: "usage_limit" };
        if (d.code === "api_key" || d.code === "config") throw { code: "config", message: d.message };
        throw { code: "upstream", message: d.message };
      }
      return d.text || "";
    }
  }
  var sample = { json: async function (p, o) { return extract(await call(p, o)); }, text: call };
  var downloads = { save: async function (o) {
    var blob = o.data instanceof Blob ? o.data : new Blob([o.data], { type: "text/plain;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = o.filename; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  } };
  window.claude = { use: async function (n) { return n === "sample" ? sample : n === "downloads" ? downloads : null; } };
  window.__proxyFetch = function (url) { return fetch("/api/fetch?url=" + encodeURIComponent(url), { headers: { "x-access-code": getCode(false) } }); };
})();
