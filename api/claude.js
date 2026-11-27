const auth = require("./_auth");
const MODELS = {
  default: process.env.MODEL_DEFAULT || "claude-sonnet-5-5",
  complex: process.env.MODEL_COMPLEX || "claude-opus-5-5",
  quick: process.env.MODEL_QUICK || "claude-haiku-5-5",
};
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ code: "method" });
  if (!auth(req, res)) return;
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(500).json({ code: "config", message: "Vercel 환경변수 ANTHROPIC_API_KEY가 설정되지 않았습니다." });
  const { prompt, images, tier } = req.body || {};
  if (typeof prompt !== "string" || !prompt) return res.status(400).json({ code: "bad_request" });
  const content = [];
  (Array.isArray(images) ? images : []).slice(0, 4).forEach((b64) => {
    if (typeof b64 === "string") content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64 } });
  });
  content.push({ type: "text", text: prompt });
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODELS[tier] || MODELS.default, max_tokens: 8192, messages: [{ role: "user", content }] }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const code = r.status === 429 ? "rate_limited" : r.status === 401 || r.status === 403 ? "api_key" : "upstream";
      return res.status(r.status === 429 ? 429 : 502).json({ code, message: (data.error && data.error.message) || "Claude API 오류" });
    }
    const text = (data.content || []).filter((c) => c.type === "text").map((c) => c.text).join("");
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(502).json({ code: "upstream", message: String(e && e.message || e) });
  }
};
