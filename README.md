# Kampüs Etkinlikleri API · Sprint 9

Orhan Öztekin · 2416501017

Aynı repoda iki uygulama var: `frontend/` (React + Vite, bu sprintte değişmedi) ve `backend/` (Node + Express + Mongoose). Sprint 8 ile etkinlikler bellekteki diziden **MongoDB Atlas**'a taşındı: sunucu kapanıp açılınca POST ile eklenen kayıtlar kaybolmaz. Sprint 9 ile tam CRUD tamamlandı: etkinlik güncellenir (PATCH), silinir (DELETE), başlıkta aranır (`?search`) ve yaklaşan etkinlikler ayrı listelenir (`/events/upcoming`).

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
| `npm run seed` | `events` collection'ını siler ve 6 örnek etkinlik ekler (2'si geçmiş tarihli); kaç kez çalışırsa çalışsın 6 kayıt kalır |
| `npm run dev` | `node --watch src/server.js`: önce MongoDB'ye bağlanır, sonra sunucuyu açar; dosya değişince yeniden başlatır |
| `npm start` | `node src/server.js` |

Sunucu `http://localhost:3000` adresinde açılır. Kontrol: `http://localhost:3000/health`. Bağlantı başarılıysa terminalde `MongoDB bağlandı (Atlas): .../kampus` yazar.

## Ortam değişkenleri

| Dosya | İçerik | GitHub |
|---|---|---|
| `backend/.env` | `PORT=3000`, `MONGODB_URI=<gerçek Atlas adresi>/kampus` | Gitmez (`.gitignore`'da) |
| `backend/.env.example` | `PORT=3000`, `MONGODB_URI=mongodb://127.0.0.1:27017/kampus` (yer tutucu) | Gider |

Bağlantı adresi yalnızca `process.env.MONGODB_URI` ile okunur; kodda, README'de veya Postman collection'ında gerçek adres ya da şifre yoktur.

## Veri katmanı

| Kavram | Bu projede |
|---|---|
| Database | `kampus` |
| Collection | `events` |
| Model | `Event` (`backend/src/models/event-model.js`) |
| Kimlik | MongoDB'nin `_id`'si (ör. `6afd4822bc7055a2409a88ad`); `event-2` gibi eski id'ler artık yok |

Schema kuralları: `title` zorunlu, 3–100 karakter, trim · `category` zorunlu, sadece `Seminer`, `Atölye`, `Söyleşi`, `Yarışma` · `date` zorunlu, `"GG-AA-YYYY"` biçiminde (veritabanında `Date`) · `capacity` en az 0 (varsayılan 0) · `description` en fazla 500 karakter · `timestamps` ile `createdAt` ve `updatedAt` kendiliğinden eklenir.

```
backend/src/
  config/database.js      Mongoose bağlantısı
  models/event-model.js   Schema + Event modeli
  utils/date.js           parseDate / formatDate / todayStart ("GG-AA-YYYY" ↔ Date)
  data/seed-events.js     6 örnek etkinlik (id alanı yok, 2'si geçmiş tarihli)
  seed.js                 deleteMany + insertMany
  controllers/            find / findById / create / findByIdAndUpdate / findByIdAndDelete
  routes/                 /upcoming, /:id'den önce
  app.js  server.js
```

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

Beklenmeyen hatalar hata middleware'ine gider; kullanıcıya sadece `"Server error"` döner, ayrıntı terminalde kalır ve sunucu çökmez.

## Test

**Sprint 9 · Collection Runner:** Postman › Import → `https://webdersi.vercel.app/test.json` → `npm run seed` → `npm run dev` → Run collection. Hedef: 18 istek, 45 test, hepsi yeşil. Sonuç: `backend/requests/run-results.json`.

Masada kontrol (backend açıkken):

```bash
newman run https://webdersi.vercel.app/test.json
```

**Sprint 8 collection'ı:** `backend/requests/kampus-api.json` (6 istek). 3. istekteki `_id` GET /events listesinden kopyalandı; seed tekrar çalışınca yeni listeden bir `_id` yazılır.

**Kalıcılık testi:** `npm run seed` → `npm run dev` → POST /events (201) → Ctrl+C → `npm run dev` → GET /events: yeni kayıt hâlâ listede.
