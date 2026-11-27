const crypto = require("crypto");
// 접속 코드(APP_PASSWORD)가 맞는 요청만 통과시킨다. 설정이 없으면 막는다(키 도용 방지).
module.exports = function auth(req, res) {
  const pw = process.env.APP_PASSWORD;
  if (!pw) { res.status(500).json({ code: "config", message: "Vercel 환경변수 APP_PASSWORD가 설정되지 않았습니다." }); return false; }
  const got = String(req.headers["x-access-code"] || "");
  const a = crypto.createHash("sha256").update(got).digest();
  const b = crypto.createHash("sha256").update(pw).digest();
  if (!crypto.timingSafeEqual(a, b)) { res.status(401).json({ code: "auth", message: "접속 코드가 맞지 않습니다." }); return false; }
  return true;
};
