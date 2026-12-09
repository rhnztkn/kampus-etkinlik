import "dotenv/config"; // .env dosyasını process.env'e yükler (ilk satırda olmalı)
import app from "./app.js";
import { connectDatabase } from "./config/database.js";

const PORT = process.env.PORT || 3000;

// Gerekli ayarlardan biri yoksa sunucu hiç açılmasın: unutulursa hemen fark edilir.
// Secret'ın kodda yedek değeri YOK; her zaman process.env'den okunur.
// CORS_ORIGIN de zorunlu: boş kalırsa cors() her siteye izin verirdi.
const GEREKLI = ["MONGODB_URI", "JWT_SECRET", "JWT_EXPIRES_IN", "CORS_ORIGIN"];
const eksik = GEREKLI.filter((key) => !process.env[key]);
if (eksik.length > 0) {
  console.error(`.env içinde tanımlı değil: ${eksik.join(", ")} (.env.example'a bakın)`);
  process.exit(1);
}

// Önce veritabanı, sonra sunucu
try {
  await connectDatabase();
  app.listen(PORT, () => {
    console.log(`API: http://localhost:${PORT}`);
  });
} catch (err) {
  console.error(`Bağlanılamadı: ${err.message}`);
  process.exit(1);
}
