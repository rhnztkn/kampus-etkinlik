import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth-routes.js";
import eventRoutes from "./routes/event-routes.js";

const app = express();

// Middleware: her istek route'a gelmeden önce buradan geçer
// CORS: tarayıcı yalnızca .env'deki CORS_ORIGIN adresinden (frontend, 5173) gelen isteklere izin verir.
// Ayarsız cors() internetteki her siteye izin verirdi.
app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json()); // JSON gövdeyi req.body'ye çevirir

// Sağlık kontrolü: sunucu ayakta mı?
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    time: new Date().toISOString(),
    student: "2416501017",
  });
});

// /auth ile başlayan istekler auth-routes.js'e gider (register, login, me)
app.use("/auth", authRoutes);

// /events ile başlayan bütün istekler event-routes.js'e gider
app.use("/events", eventRoutes);

// Hiçbir route eşleşmezse
app.use((req, res) => {
  res.status(404).json({ error: { message: "Route not found" } });
});

// Hata yakalayıcı: 4 parametre görünce Express bunu hata middleware'i sayar.
// Kullanıcıya sadece "Server error" gider; ayrıntı terminalde kalır.
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ error: { message: "Server error" } });
});

export default app;
