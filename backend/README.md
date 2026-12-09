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
| `npm install` | Paketleri yükler (express, dotenv, cors, mongoose, bcryptjs, jsonwebtoken) |
| `npm run seed` | Etkinlikleri ve kullanıcıları siler; bir seed kullanıcısı (rastgele parola, hash'li) ve sahibi o olan 6 örnek etkinlik ekler (2'si geçmiş tarihli) |
| `npm run dev` | `node --watch src/server.js` — dosya değişince sunucuyu yeniden başlatır |
| `npm start` | `node src/server.js` |

Sunucu `http://localhost:3000` adresinde açılır. Kontrol: `http://localhost:3000/health`

## Ortam değişkenleri

| Dosya | İçerik | GitHub |
|---|---|---|
| `.env` | `PORT=3000`, `MONGODB_URI=<gerçek Atlas adresi>`, `JWT_SECRET=<uzun rastgele>`, `JWT_EXPIRES_IN=1h` | Gitmez (`.gitignore`'da) |
| `.env` | + `CORS_ORIGIN=http://localhost:5173` (Sprint 11: izin verilen tek frontend adresi) | Gitmez |
| `.env.example` | Aynı anahtarlar, sahte değerlerle | Gider |

`server.js`'in ilk satırı `import "dotenv/config"`. Ardından `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN` kontrol edilir; biri eksikse sunucu hata yazıp durur (kodda yedek secret yok). Bağlantı `src/config/database.js`'te `process.env.MONGODB_URI` ile kurulur; önce veritabanı, sonra sunucu açılır.

Secret üretmek için: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`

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
| POST | `/auth/register` | Kayıt (parola bcrypt ile hash'lenir) | 201 · `{ _id, name, email }` | 400, 409 | çalışıyor |
| POST | `/auth/login` | Giriş | 200 · `{ token, user }` | 400, 401 | çalışıyor |
| GET | `/auth/me` | Token'ın sahibi (token gerekli) | 200 | 401 | çalışıyor |
| GET | `/events` | Listeyi getir, tarihe göre sıralı | 200 | — | çalışıyor |
| GET | `/events?search=atölye&category=Atölye` | Başlıkta ara (büyük/küçük harf fark etmez) ve/veya kategoriye göre süz | 200 | — | çalışıyor |
| GET | `/events/upcoming` | Bugün ve sonrası, en yakın önce | 200 · tarihe göre sıralı | — | çalışıyor |
| GET | `/events/:id` | Tek etkinlik | 200 | 404 | çalışıyor |
| POST | `/events` | Yeni etkinlik (token gerekli, `owner` token'dan) | 201 | 400, 401 | çalışıyor |
| PATCH | `/events/:id` | Sadece gönderilen alanları güncelle (token + sahibi) | 200 · güncel kayıt | 400, 401, 403, 404 | çalışıyor |
| DELETE | `/events/:id` | Sil (token + sahibi) | 204 · gövde yok | 401, 403, 404 | çalışıyor |

Tarih her yerde `"GG-AA-YYYY"` biçimindedir (ör. `"15-10-2026"`); veritabanında gerçek `Date` olarak tutulur, bu yüzden doğru sıralanır ve `$gte` ile karşılaştırılır. Başka biçim (`"2026-12-20"`) ya da olmayan tarih (`"31-02-2026"`) 400 döner.

PATCH kuralları: boş body → 400 · `_id`, `owner`, `createdAt`, `updatedAt`, `__v` değiştirilemez → 400 · schema kuralları güncellemede de çalışır → 400 · geçersiz ya da olmayan id → 404.

## CORS (Sprint 11)

`app.js`: `app.use(cors({ origin: process.env.CORS_ORIGIN }))`. Ayarsız `cors()` her siteye izin verirdi; artık tarayıcı yalnızca frontend'in adresinden (`http://localhost:5173`) gelen isteklere izin verir. Adres harfi harfine eşleşmeli: sonunda `/` yok, port doğru, `localhost` ile `127.0.0.1` farklı origin'dir.

## Kimlik ve yetki (Sprint 10)

| Dosya | Görev |
|---|---|
| `src/models/user-model.js` | `name`, `email` (unique, lowercase, trim), `passwordHash`, timestamps; `toJSON` `passwordHash` ve `__v`'yi siler |
| `src/controllers/auth-controller.js` | `register` (400 / 409 / 201), `login` (aynı mesajla 401, `jwt.sign({ sub })`), `me` |
| `src/middleware/auth.js` | `Authorization: Bearer <token>` → `jwt.verify` → `req.user = { id }`; aksi halde 401 |
| `src/routes/auth-routes.js` | `/register`, `/login`, `/me` (önce middleware) — app.js'te `/auth` önekiyle |
| `src/routes/event-routes.js` | GET'ler serbest; POST, PATCH, DELETE önünde `requireAuth` |
| `src/controllers/event-controller.js` | `owner: req.user.id` (body'dekini ezer); güncelle/sil: bul → 404 → sahibi değilse 403 → 200 / 204 |

401 "seni tanımıyorum" (token yok, bozuk, Bearer'sız, başka secret, süresi dolmuş) · 403 "seni tanıyorum ama bu senin değil" · 409 e-posta zaten kayıtlı.

**Status code'lar:** 200 tamam · 201 oluşturuldu · 204 içerik yok · 400 eksik/yanlış veri · 401 kimlik yok/geçersiz · 403 başkasının etkinliği · 404 bulunamadı (biçimi geçersiz id dahil) · 409 çakışma (aynı e-posta) · 500 beklenmeyen sunucu hatası

Bütün hatalar aynı biçimde döner:

```json
{ "error": { "message": "Event not found" } }
```

Beklenmeyen hatalar `app.js` sonundaki hata middleware'ine gider; kullanıcıya sadece `"Server error"` döner, sunucu çökmez.

## Test

Sprint 10 · `requests/sprint10-auth.json` (29 istek, 86 test; kontrol listesinin tamamı): `npm run seed` → `npm run dev` → başka terminalde `npm run test:auth` (sonuç: `requests/sprint10-results.json`; son çalıştırma 29 istek, 86 test, 0 hata). Süresi dolmuş token testi için isteğe bağlı: `--env-var "jwtSecret=<.env'deki JWT_SECRET>"` (verilmezse o test atlanır).

Sprint 9 · Collection Runner (Sprint 10'dan sonra GET'ler aynen çalışır; token'sız POST/PATCH/DELETE artık bilerek 401 alır): Postman › Import → `https://webdersi.vercel.app/test.json` → Run collection (18 istek, 45 test). Sonuç: `requests/run-results.json`. Masada: `newman run https://webdersi.vercel.app/test.json`

Sprint 8 collection'ı: `requests/kampus-api.json` (3. istekteki `_id` GET /events listesinden kopyalandı; seed tekrar çalışınca yeni listeden bir `_id` yazılır).

Kalıcılık testi: `npm run seed` → `npm run dev` → POST /events (201) → Ctrl+C → `npm run dev` → GET /events: yeni kayıt hâlâ listede.
