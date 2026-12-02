import jwt from "jsonwebtoken";

function unauthorized(res, message) {
  return res.status(401).json({ error: { message } });
}

// Korumalı rotalardan önce çalışır: "Bu isteği gönderen kim?"
// Başlık biçimi: Authorization: Bearer <token>
export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return unauthorized(res, "Authentication required");
  }
  const token = header.slice("Bearer ".length).trim();

  let payload;
  try {
    // decode DEĞİL verify: imzayı kontrol eder. Bozuk, başka secret'la imzalanmış
    // ya da süresi dolmuş token'da hata fırlatır → 401.
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return unauthorized(res, "Invalid or expired token");
  }
  if (typeof payload.sub !== "string") {
    return unauthorized(res, "Invalid or expired token");
  }

  req.user = { id: payload.sub }; // controller'lar sahibi buradan okur
  next();
}
