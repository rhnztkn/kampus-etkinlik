# Kampüs Etkinlikleri · Sprint 11 (full-stack)

Orhan Öztekin · 2416501017

Aynı repoda yan yana iki uygulama var: `frontend/` (React + TypeScript + Vite) ve `backend/` (Node + Express + Mongoose). **Sprint 11 ile arayüz kendi API'mizle konuşuyor:** sahte veri (`frontend/src/data`) silindi; liste, detay, kayıt, giriş, ekleme, düzenleme ve silme backend'e Axios ile gidiyor. Sprint 8 ile etkinlikler bellekteki diziden **MongoDB Atlas**'a taşındı: sunucu kapanıp açılınca POST ile eklenen kayıtlar kaybolmaz. Sprint 9 ile tam CRUD tamamlandı: etkinlik güncellenir (PATCH), silinir (DELETE), başlıkta aranır (`?search`) ve yaklaşan etkinlikler ayrı listelenir (`/events/upcoming`). Sprint 10 ile **kayıt, giriş ve JWT** geldi: kullanıcı kaydolur, giriş yapıp token alır; etkinlik oluşturmak, değiştirmek ve silmek token ister; bir etkinliği yalnızca sahibi (`owner`) değiştirebilir. Okuma (GET) eskisi gibi serbesttir.

## Çalıştırma komutları

İki ayrı sunucu, iki terminal; ikisi de açık olmalı. Önce iki klasörde de `.env.example`'ı `.env` olarak kopyalayıp doldurun (aşağıda).

```bash
# 1. terminal: backend (http://localhost:3000)
cd backend
npm install
npm run seed
npm run dev

# 2. terminal: frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

Frontend komutları: `npm run dev` (Vite, 5173) · `npm run build` (tsc + vite build) · `npm run lint` (oxlint).

Backend komutları:

| Komut | Ne yapar |
|---|---|
| `npm install` | Paketleri yükler (express, dotenv, cors, mongoose, bcryptjs, jsonwebtoken) |
| `npm run seed` | `events` ve `users` collection'larını temizler, bir seed kullanıcısı (parolası rastgele, veritabanında hash) ve sahibi o olan 6 örnek etkinlik ekler (2'si geçmiş tarihli); kaç kez çalışırsa çalışsın 1 kullanıcı + 6 etkinlik kalır |
| `npm run dev` | `node --watch src/server.js`: `.env` ayarlarını kontrol eder, önce MongoDB'ye bağlanır, sonra sunucuyu açar; dosya değişince yeniden başlatır |
| `npm start` | `node src/server.js` |

Sunucu `http://localhost:3000` adresinde açılır. Kontrol: `http://localhost:3000/health`. Bağlantı başarılıysa terminalde `MongoDB bağlandı (Atlas): .../kampus` yazar.

## Ortam değişkenleri

| Dosya | İçerik | GitHub |
|---|---|---|
| `backend/.env` | `PORT=3000`, `MONGODB_URI=<gerçek Atlas adresi>/kampus`, `JWT_SECRET=<128 karakter rastgele>`, `JWT_EXPIRES_IN=1h` | Gitmez (`.gitignore`'da, git geçmişinde de yok) |
| `backend/.env` | + `CORS_ORIGIN=http://localhost:5173` (izin verilen tek frontend adresi) | Gitmez |
| `backend/.env.example` | Aynı anahtarlar, sahte değerlerle (`JWT_SECRET=buraya-uzun-rastgele-bir-deger-yazin`, `CORS_ORIGIN=http://localhost:5173`) | Gider |
| `frontend/.env` | `VITE_API_BASE_URL=http://localhost:3000` | Gitmez (`frontend/.gitignore`'da) |
| `frontend/.env.example` | `VITE_API_BASE_URL=http://localhost:3000` | Gider |

Temiz klonda: `backend/.env.example`'ı `backend/.env` olarak kopyalayın, gerçek `MONGODB_URI`'yi ve yeni bir `JWT_SECRET` yazın; `frontend/.env.example`'ı da `frontend/.env` olarak kopyalayın. `.env` değişince Vite'ı durdurup yeniden başlatın (Vite yalnızca `VITE_` ile başlayan değişkenleri tarayıcıya verir). Secret üretmek için:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Bağlantı adresi ve secret yalnızca `process.env` ile okunur; kodda yedek değer (`|| "..."`) yoktur. `server.js` açılırken `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` ya da `CORS_ORIGIN` eksikse hata yazıp durur. API adresi frontend'de yalnızca `import.meta.env.VITE_API_BASE_URL`'den okunur; kodda `http://localhost:3000` ya da yedek adres yoktur. Kodda, README'de veya Postman collection'ında gerçek adres, şifre ya da secret yoktur.

## Frontend · API bağlantısı (Sprint 11)

```
frontend/src/
  api/client.ts           Tek ortak Axios istemcisi: baseURL = VITE_API_BASE_URL, request interceptor
                          (localStorage'daki token'ı Authorization: Bearer … olarak ekler), getErrorMessage
  api/event-service.ts    getEvents(filtre), getUpcomingEvents, getEventById, createEvent, updateEvent, deleteEvent
  api/auth-service.ts     register, login, getCurrentUser (GET /auth/me)
  context/AuthContext     user, loading, login (token → localStorage), logout (token silinir)
  context/EventsContext   events + loading + error; açılışta GET /events; add/update/delete önce API, sonra state
  components/auth/ProtectedRoute   loading → "Yükleniyor…", user yoksa /login'e, varsa sayfa
  components/common/StatusMessage  "Yükleniyor…" ve role="alert" hata kutusu
  types/                  CampusEvent (_id, owner, tarih GG-AA-YYYY), EventInput, User
  utils/format-date.ts    apiDateToInput ("15-10-2026" → "2026-10-15"), inputDateToApi (tersi), formatDate
  data/                   SİLİNDİ (sahte liste yok)
```

Kurallar: bütün istekler Axios ile ve tek istemciden (`fetch` yok); component'ler Axios'u doğrudan çağırmaz, servis fonksiyonlarını çağırır. Hata mesajları: yanıt yok → "Sunucuya ulaşılamadı." · 401 → "Giriş yapmalısınız." · 403 → "Bu etkinlik size ait değil." · 404 → "Kayıt bulunamadı." · diğerleri → backend'in `error.message`'ı.

| Sayfa | Veri | Durumlar |
|---|---|---|
| Ana sayfa `/` | `GET /events/upcoming` (yaklaşan ilk 2) | Yükleniyor · hata · "Şu an yaklaşan bir etkinlik yok." |
| Liste `/events` | EventsContext (`GET /events`); arama/kategori değişince `GET /events?search=…&category=…` (süzmeyi backend yapar, 300 ms bekleyip) | Yükleniyor · hata · "Henüz etkinlik yok." · "Aramanıza uygun etkinlik bulunamadı." |
| Detay `/events/:id` | Sayfa kendi isteğini atar: `GET /events/:id` | Yükleniyor · hata · olmayan etkinlikte "Kayıt bulunamadı." · "Bu etkinliği güncelle" yalnızca sahibine |
| Giriş `/login` | `POST /auth/login` → token localStorage'a, kullanıcı AuthContext'e → `/admin` | 401 → "E-posta ya da şifre hatalı." (form temizlenmez) · istek sürerken düğme kilitli "Giriş yapılıyor…" |
| Kayıt `/register` | `POST /auth/register` → aynı bilgilerle giriş → `/admin` | 409 → "Bu e-posta zaten kayıtlı." · düğme kilidi |
| Yönetim `/admin` (giriş ister) | EventsContext | Düzenle/Sil yalnızca `owner === user._id` olan satırda; diğerlerinde "Başkasına ait" · Sil önce onay ister, sonra API, sonra listeden çıkar |
| Ekle `/admin/new` (giriş ister) | `POST /events` (owner gönderilmez; kontenjan sayı, tarih GG-AA-YYYY) → backend'in yanıtı listeye eklenir | "Gönderiliyor…" ile kilitli düğme: çift tıklama tek kayıt · hata formun üstünde, yazılanlar silinmez |
| Düzenle `/admin/:id/edit` (giriş ister) | `GET /events/:id` ile dolar (tarih kutuya YYYY-AA-GG), `PATCH /events/:id` → listede eskisi yenisiyle değişir | Sahibi değilse form yerine "Bu etkinlik size ait değil." |

Oturum: menü giriş yapılmamışken Ana Sayfa · Etkinlikler · Giriş · Kayıt; giriş yapılmışken Ana Sayfa · Etkinlikler · Yönetim · kullanıcının adı · Çıkış. Sayfa yenilenince token localStorage'da durduğu için `GET /auth/me` ile kullanıcı geri yüklenir; 401 dönerse (süresi dolmuş) token silinir. Çıkış token'ı siler, adı kaldırır ve ana sayfaya döner. Form alanlarının id'leri: `title, category, date, time, location, capacity, description` ve `name, email, password`.

**CORS:** backend `app.js`'te `cors({ origin: process.env.CORS_ORIGIN })`: tarayıcı yalnızca `http://localhost:5173`'ten gelen isteklere izin verir; başka bir origin'den (ör. `http://127.0.0.1:5173`) istek konsolda "blocked by CORS policy" ile engellenir. Postman tarayıcı olmadığı için CORS'a takılmaz.

**Test (Sprint 11):** gerçek Chrome ile uçtan uca 62 kontrol geçti: liste/detay API'den · yükleniyor, boş liste, hata (backend kapalı) ve "bulunamadı" · arama ve kategori parametreli `/events` isteği · kayıt, aynı e-posta, yanlış şifre · menüde ad, yenilemede kalıyor, çıkış token'ı siliyor · giriş yapmadan `/admin/new` → `/login` · ekleme (Kaydet'e art arda basınca tek POST, owner token'dan) · düzenleme ve silme listeyi yenilemeden güncelliyor · başka kullanıcıda Düzenle/Sil yok, düzenleme adresini elle açınca mesaj · farklı origin CORS ile engelleniyor.

## Veri katmanı

| Kavram | Bu projede |
|---|---|
| Database | `kampus` |
| Collection | `events`, `users` |
| Model | `Event` (`backend/src/models/event-model.js`), `User` (`backend/src/models/user-model.js`) |
| Kimlik | MongoDB'nin `_id`'si (ör. `6afd4822bc7055a2409a88ad`); `event-2` gibi eski id'ler artık yok |

Schema kuralları: `title` zorunlu, 3–100 karakter, trim · `category` zorunlu, sadece `Seminer`, `Atölye`, `Söyleşi`, `Yarışma` · `date` zorunlu, `"GG-AA-YYYY"` biçiminde (veritabanında `Date`) · `capacity` en az 0 (varsayılan 0) · `description` en fazla 500 karakter · `owner` zorunlu, `User`'a referans (ObjectId) · `timestamps` ile `createdAt` ve `updatedAt` kendiliğinden eklenir.

User kuralları: `name` zorunlu, trim · `email` zorunlu, benzersiz (`unique`), `lowercase`, `trim` · `passwordHash` zorunlu (bcrypt hash'i; düz parola hiç saklanmaz) · `timestamps`. Şemadaki `toJSON` ayarı `passwordHash` ve `__v`'yi siler: register, login ve `/auth/me` dahil hiçbir yanıtta hash görünmez.

```
backend/src/
  config/database.js      Mongoose bağlantısı
  middleware/auth.js      Bearer token'ı jwt.verify ile doğrular → req.user = { id }
  models/event-model.js   Schema + Event modeli (+ owner)
  models/user-model.js    User modeli (toJSON passwordHash'i gizler)
  utils/date.js           parseDate / formatDate / todayStart ("GG-AA-YYYY" ↔ Date)
  data/seed-events.js     6 örnek etkinlik (id alanı yok, 2'si geçmiş tarihli)
  seed.js                 events + users temizlenir, seed kullanıcısı, owner'lı etkinlikler
  controllers/            auth-controller (register, login, me) · event-controller (sahiplik kontrolü)
  routes/                 auth-routes (/auth) · event-routes (/upcoming /:id'den önce; yazma rotalarında requireAuth)
  app.js                  /auth ve /events router'ları
  server.js               .env kontrolü (secret yoksa dur) → veritabanı → sunucu
```

## REST sözleşmesi

| Method | Endpoint | Token | Amaç | Başarılı | Hata |
|---|---|---|---|---|---|
| GET | `/health` | — | Sunucu ayakta mı | 200 | — |
| POST | `/auth/register` | — | Yeni kullanıcı (parola hash'lenir) | 201 · `{ _id, name, email }` | 400, 409 |
| POST | `/auth/login` | — | Giriş, JWT al | 200 · `{ token, user }` | 400, 401 |
| GET | `/auth/me` | Gerekli | Token'ın sahibi | 200 · `{ _id, name, email }` | 401 |
| GET | `/events` | — | Listeyi getir, tarihe göre sıralı | 200 | — |
| GET | `/events?search=atölye&category=Atölye` | — | Başlıkta ara (büyük/küçük harf fark etmez) ve/veya kategoriye göre süz | 200 | — |
| GET | `/events/upcoming` | — | Bugün ve sonrası, en yakın önce | 200 · tarihe göre sıralı | — |
| GET | `/events/:id` | — | Tek etkinlik | 200 | 404 |
| POST | `/events` | Gerekli | Yeni etkinlik; `owner` token'dan | 201 | 400, 401 |
| PATCH | `/events/:id` | Gerekli, sahibi | Sadece gönderilen alanları güncelle | 200 · güncel kayıt | 400, 401, 403, 404 |
| DELETE | `/events/:id` | Gerekli, sahibi | Sil | 204 · gövde yok | 401, 403, 404 |

Hepsi çalışıyor. Hiçbir yanıtta `passwordHash` yoktur.

Tarih her yerde `"GG-AA-YYYY"` biçimindedir (ör. `"15-10-2026"`); veritabanında gerçek `Date` olarak tutulur, bu yüzden doğru sıralanır ve `$gte` ile karşılaştırılır. Başka biçim (`"2026-12-20"`) ya da olmayan tarih (`"31-02-2026"`) 400 döner.

PATCH kuralları: boş body → 400 · `_id`, `owner`, `createdAt`, `updatedAt`, `__v` (ve `$set` gibi `$` ile başlayan operatörler) değiştirilemez → 400 · schema kuralları güncellemede de çalışır (`save` doğrulaması) → 400 · geçersiz ya da olmayan id → 404.

## Kimlik ve yetki (Sprint 10)

**Kayıt** `POST /auth/register` — `{ "name": "Ayşe", "email": "ayse@ornek.com", "password": "gizli123" }` → `201 { "_id", "name", "email" }`. Sıra: eksik alan → 400 · parola 6 karakterden kısa → 400 · e-posta biçimi yanlış → 400 · e-posta zaten kayıtlı → **409** · parola `bcrypt.hash(parola, 10)` ile hash'lenir, `User` `name, email, passwordHash` ile oluşturulur. E-posta küçük harfe çevrilip boşlukları silinir: `Ayse@Ornek.com` ile `ayse@ornek.com` aynı hesaptır.

**Giriş** `POST /auth/login` — `{ "email", "password" }` → `200 { "token": "eyJ…", "user": { "_id", "name", "email" } }`. Parola `bcrypt.compare` ile kontrol edilir (iki hash `===` ile karşılaştırılamaz: salt yüzünden her hash farklıdır). Kullanıcı yok ve parola yanlış **aynı kod ve aynı mesajı** verir: `401 { "error": { "message": "Invalid email or password" } }`; böylece kimin kayıtlı olduğu öğrenilemez. Token `jwt.sign({ sub: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN })` ile imzalanır; payload'da sadece `sub` (+ `iat`, `exp`) vardır, parola yoktur.

**Middleware** `src/middleware/auth.js` — korumalı rotalardan önce çalışır: `Authorization: Bearer <token>` başlığını okur, token'ı `jwt.verify` ile doğrular (`decode` değil: imza kontrol edilir) ve `req.user = { id: payload.sub }` yazar. Başlık yok, `Bearer ` öneki yok, token bozuk, başka secret'la imzalanmış ya da süresi dolmuş → **401**.

**Sahiplik** — POST'ta `owner` body'den değil token'dan gelir: `{ ...req.body, owner: req.user.id }` (önce body, sonra owner; body'ye yazılan sahte owner ezilir). PATCH ve DELETE'te sıra: id ile bul → yoksa **404** → `owner.toString() !== req.user.id` ise **403** → değilse güncelle (200) / sil (204). `owner` bir ObjectId, `req.user.id` bir metin olduğu için karşılaştırmadan önce ikisi de metne çevrilir.

**401 mi, 403 mü?** 401 "seni tanımıyorum" (token yok/bozuk/süresi dolmuş) · 403 "seni tanıyorum ama bu senin değil" (B, A'nın etkinliğini değiştirmeye çalışıyor).

**Status code'lar:** 200 tamam · 201 oluşturuldu · 204 içerik yok · 400 eksik/yanlış veri (schema doğrulaması) · 401 kimlik yok/geçersiz (token, giriş) · 403 başkasının etkinliği · 404 bulunamadı (biçimi geçersiz id dahil) · 409 e-posta zaten kayıtlı · 500 beklenmeyen sunucu hatası

Bütün hatalar aynı biçimde döner:

```json
{ "error": { "message": "Event not found" } }
```

Beklenmeyen hatalar hata middleware'ine gider; kullanıcıya sadece `"Server error"` döner, ayrıntı terminalde kalır ve sunucu çökmez.

## Test

**Sprint 10 · kendi koleksiyonum:** `backend/requests/sprint10-auth.json` (29 istek, 86 test). Kontrol listesindeki her madde bir istek: A ve B kaydı, aynı e-posta 409, eksik alan / kısa parola 400, yanlış parola ve kayıtsız e-posta aynı mesajla 401, login `{ token, user }`, `/auth/me` token'la 200 · token'sız / bozuk / Bearer'sız / başka secret / süresi dolmuş 401, token'sız POST/PATCH/DELETE 401, body'deki sahte owner yok sayılır, B → 403, owner değiştirilemez 400, A PATCH 200 · DELETE 204. Her istekten sonra ortak test: hiçbir yanıtta `passwordHash` yok, her hata `{ error: { message } }`. Login yanıtındaki token `pm.collectionVariables.set` ile `tokenA` / `tokenB`'ye kaydedilir; diğer istekler Authorization › Bearer Token ile kullanır. Her çalıştırmada yeni e-posta üretildiği için seed'siz tekrar çalıştırılabilir.

```bash
cd backend
npm run seed
npm run dev
# ikinci terminalde, backend klasöründe (newman global kurulu olmalı):
npm run test:auth
```

`npm run test:auth` koleksiyonu çalıştırır ve sonucu `backend/requests/sprint10-results.json`'a yazar (son çalıştırma: 29 istek, 86 test, 0 hata; dosyadaki token'lar gizlendi). Aynı şey repo kökünden: `newman run backend/requests/sprint10-auth.json`. PowerShell'de reporter listesi tırnakla yazılır: `-r "cli,json"`.

"Süresi dolmuş token" testi için gerçek secret gerekir; verilmezse o tek test atlanır (isteğe bağlı): `newman run backend/requests/sprint10-auth.json --env-var "jwtSecret=<.env'deki JWT_SECRET>"`.

Elle deneme (Postman): A ve B kaydol → ikisiyle giriş yap → A'nın token'ıyla etkinlik oluştur → B'nin token'ıyla PATCH/DELETE → 403 → A'nın token'ıyla PATCH 200, DELETE 204 → token'ın bir harfini değiştirip `/auth/me` → 401.

**Sprint 9 · Collection Runner:** Postman › Import → `https://webdersi.vercel.app/test.json` → `npm run seed` → `npm run dev` → Run collection. Sprint 9'da hedef: 18 istek, 45 test, hepsi yeşil (sonuç: `backend/requests/run-results.json`). Sprint 10'dan sonra bu koleksiyonun GET istekleri aynen çalışır; POST/PATCH/DELETE istekleri token göndermediği için artık bilerek **401** alır.

Masada kontrol (backend açıkken):

```bash
newman run https://webdersi.vercel.app/test.json
```

**Sprint 8 collection'ı:** `backend/requests/kampus-api.json` (6 istek). 3. istekteki `_id` GET /events listesinden kopyalandı; seed tekrar çalışınca yeni listeden bir `_id` yazılır.

**Kalıcılık testi:** `npm run seed` → `npm run dev` → POST /events (token'la, 201) → Ctrl+C → `npm run dev` → GET /events: yeni kayıt hâlâ listede.
