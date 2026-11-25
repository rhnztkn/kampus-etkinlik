# Kampüs Etkinlikleri API

Orhan Öztekin · 2416501017

## Çalıştırma komutları

```bash
cd backend
npm install
npm run seed
npm run dev
```

| Komut | Ne yapar |
|---|---|
| `npm install` | Paketleri yükler (express, dotenv, cors, mongoose) |
| `npm run seed` | Veritabanını 6 örnek etkinlikle doldurur (önce siler, sonra ekler; 2'si geçmiş tarihli) |
| `npm run dev` | `node --watch src/server.js` — dosya değişince sunucuyu yeniden başlatır |
| `npm start` | `node src/server.js` |

Sunucu `http://localhost:3000` adresinde açılır. Kontrol: `http://localhost:3000/health`

## Ortam değişkenleri

| Dosya | İçerik | GitHub |
|---|---|---|
| `.env` | `PORT=3000`, `MONGODB_URI=<gerçek Atlas adresi>` | Gitmez (`.gitignore`'da) |
| `.env.example` | `PORT=3000`, `MONGODB_URI=mongodb://127.0.0.1:27017/kampus` (yer tutucu) | Gider |

`server.js`'in ilk satırı `import "dotenv/config"`. Bağlantı `src/config/database.js`'te `process.env.MONGODB_URI` ile kurulur; önce veritabanı, sonra sunucu açılır.

## Veri katmanı (Sprint 8)

Etkinlikler MongoDB'de `kampus` veritabanının `events` collection'ında durur; sunucu kapanıp açılınca kayıtlar kaybolmaz.

| Dosya | Görev |
|---|---|
| `src/config/database.js` | Mongoose bağlantısı |
| `src/utils/date.js` | `parseDate` / `formatDate` / `todayStart`: API'de `"GG-AA-YYYY"`, veritabanında `Date` |
| `src/models/event-model.js` | Schema (required, trim, minlength/maxlength, enum, min/default, timestamps, tarih için set/get) ve `Event` modeli |
| `src/data/seed-events.js` | 6 örnek etkinlik (id alanı yok, MongoDB `_id` verir; 2'si geçmiş tarihli) |
| `src/seed.js` | `deleteMany` + `insertMany` |

`id` artık MongoDB'nin `_id`'si (ör. `6af57a00...`). Geçersiz biçimli id de `404` döner.

## REST sözleşmesi

| Method | Endpoint | Amaç | Başarılı | Hata | Durum |
|---|---|---|---|---|---|
| GET | `/health` | Sunucu ayakta mı | 200 | — | çalışıyor |
| GET | `/events` | Listeyi getir, tarihe göre sıralı | 200 | — | çalışıyor |
| GET | `/events?search=atölye&category=Atölye` | Başlıkta ara (büyük/küçük harf fark etmez) ve/veya kategoriye göre süz | 200 | — | çalışıyor |
| GET | `/events/upcoming` | Bugün ve sonrası, en yakın önce | 200 · tarihe göre sıralı | — | çalışıyor |
| GET | `/events/:id` | Tek etkinlik | 200 | 404 | çalışıyor |
| POST | `/events` | Yeni etkinlik | 201 | 400 | çalışıyor |
| PATCH | `/events/:id` | Sadece gönderilen alanları güncelle | 200 · güncel kayıt | 400, 404 | çalışıyor |
| DELETE | `/events/:id` | Sil | 204 · gövde yok | 404 | çalışıyor |

Tarih her yerde `"GG-AA-YYYY"` biçimindedir (ör. `"15-10-2026"`); veritabanında gerçek `Date` olarak tutulur, bu yüzden doğru sıralanır ve `$gte` ile karşılaştırılır. Başka biçim (`"2026-12-20"`) ya da olmayan tarih (`"31-02-2026"`) 400 döner.

PATCH kuralları: boş body → 400 · `_id`, `createdAt`, `updatedAt`, `__v` değiştirilemez → 400 · schema kuralları güncellemede de çalışır (`runValidators`) → 400 · geçersiz ya da olmayan id → 404.

**Status code'lar:** 200 tamam · 201 oluşturuldu · 204 içerik yok · 400 eksik/yanlış veri (schema doğrulaması) · 404 bulunamadı (biçimi geçersiz id dahil) · 500 beklenmeyen sunucu hatası

Bütün hatalar aynı biçimde döner:

```json
{ "error": { "message": "Event not found" } }
```

Beklenmeyen hatalar `app.js` sonundaki hata middleware'ine gider; kullanıcıya sadece `"Server error"` döner, sunucu çökmez.

## Test

Sprint 9 · Collection Runner: Postman › Import → `https://webdersi.vercel.app/test.json` → Run collection (18 istek, 45 test). Sonuç: `requests/run-results.json`. Masada: `newman run https://webdersi.vercel.app/test.json`

Sprint 8 collection'ı: `requests/kampus-api.json` (3. istekteki `_id` GET /events listesinden kopyalandı; seed tekrar çalışınca yeni listeden bir `_id` yazılır).

Kalıcılık testi: `npm run seed` → `npm run dev` → POST /events (201) → Ctrl+C → `npm run dev` → GET /events: yeni kayıt hâlâ listede.
