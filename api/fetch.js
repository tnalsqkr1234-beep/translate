// 상세페이지 HTML/이미지를 서버에서 대신 가져온다 (브라우저는 다른 사이트를 직접 못 가져옴).
const dns = require("dns").promises;
const net = require("net");
const auth = require("./_auth");
const MAX = 4 * 1024 * 1024; // Vercel 응답 한도 4.5MB
function privateIp(ip) {
  if (net.isIPv6(ip)) { const l = ip.toLowerCase(); return l === "::1" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe80") || l.startsWith("::ffff:127.") || l.startsWith("::ffff:10.") || l.startsWith("::ffff:192.168."); }
  const p = ip.split(".").map(Number);
  return p[0] === 10 || p[0] === 127 || p[0] === 0 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127);
}
async function safeUrl(u) {
  const url = new URL(u);
  if (!/^https?:$/.test(url.protocol)) throw new Error("http(s) 주소만 가능합니다");
  const addrs = await dns.lookup(url.hostname, { all: true });
  if (!addrs.length || addrs.some((a) => privateIp(a.address))) throw new Error("내부 주소는 가져올 수 없습니다");
  return url;
}
module.exports = async (req, res) => {
  if (!auth(req, res)) return;
  try {
    let url = await safeUrl(String(req.query.url || ""));
    let r;
    for (let i = 0; i < 4; i++) {
      r = await fetch(url, { redirect: "manual", headers: { "user-agent": "Mozilla/5.0 (compatible; PetslandTranslate/1.0)", accept: "*/*" } });
      if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { url = await safeUrl(new URL(r.headers.get("location"), url).href); continue; }
      break;
    }
    if (!r.ok) return res.status(502).json({ code: "upstream", message: "원본 사이트 응답 " + r.status });
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX) return res.status(413).json({ code: "too_large", message: "파일이 4MB를 넘습니다" });
    res.setHeader("content-type", r.headers.get("content-type") || "application/octet-stream");
    res.setHeader("cache-control", "no-store");
    return res.status(200).send(buf);
  } catch (e) {
    return res.status(400).json({ code: "bad_url", message: String(e && e.message || e) });
  }
};
