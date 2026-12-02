import mongoose from "mongoose";
import { Event } from "../models/event-model.js";
import { todayStart } from "../utils/date.js";

// Aynı 404 tek yerde: getEventById, updateEvent ve deleteEvent kullanır
function notFound(res) {
  return res.status(404).json({ error: { message: "Event not found" } });
}

// 403: "Seni tanıyorum (token geçerli) ama bu etkinlik senin değil."
function forbidden(res) {
  return res.status(403).json({ error: { message: "You can only change your own events" } });
}

// owner bir ObjectId, req.user.id bir metin: === ile doğrudan karşılaştırılırsa
// hep "farklı" çıkar ve sahibi bile 403 alır. Önce ikisi de metne çevrilir.
function isOwner(event, userId) {
  return event.owner != null && event.owner.toString() === userId;
}

// update ve delete'in ortak başı: önce bul (yoksa 404), sonra sahibine bak (değilse 403).
// Sıra önemli: var olmayan şey için "yetkin yok" denmez.
// Etkinlik sahibininse döner; değilse yanıtı gönderip null döner.
async function findOwnEvent(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    notFound(res);
    return null;
  }
  const event = await Event.findById(req.params.id);
  if (!event) {
    notFound(res);
    return null;
  }
  if (!isOwner(event, req.user.id)) {
    forbidden(res);
    return null;
  }
  return event;
}

// GET /events  (?search=git & ?category=Atölye isteğe bağlı)
export async function getEvents(req, res, next) {
  try {
    const { category, search } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (search) {
      // ( * ? gibi işaretler aramayı bozmasın
      const guvenli = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.title = { $regex: guvenli, $options: "i" }; // büyük/küçük harf fark etmez
    }
    const events = await Event.find(filter).sort({ date: 1 });
    res.json(events);
  } catch (err) {
    next(err); // hata middleware'ine gider, sunucu çökmez
  }
}

// GET /events/upcoming — bugün ve sonrası, en yakın önce
export async function getUpcomingEvents(req, res, next) {
  try {
    const events = await Event
      .find({ date: { $gte: todayStart() } }) // $gte: büyük ya da eşit
      .sort({ date: 1, time: 1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
}

// GET /events/:id
export async function getEventById(req, res, next) {
  try {
    // Biçimi yanlış id (ör. "yok") için CastError/500 yerine 404
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const event = await Event.findById(req.params.id);
    if (!event) return notFound(res);
    res.json(event);
  } catch (err) {
    next(err);
  }
}

// POST /events — token zorunlu; owner token'dan gelir
export async function createEvent(req, res, next) {
  try {
    // Önce body, SONRA owner: body'ye yazılmış sahte bir "owner" varsa bizimki onu ezer.
    // Ters sırada yazılsaydı body'deki owner kazanırdı.
    const event = await Event.create({ ...req.body, owner: req.user.id });
    res.status(201).json(event);
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: { message: err.message } });
    }
    next(err);
  }
}

// PATCH /events/:id — sadece sahibi; sadece gönderilen alanlar değişir
// owner da değiştirilemez: yoksa etkinlik başkasının üstüne yazılabilirdi.
const KORUNAN_ALANLAR = ["_id", "owner", "createdAt", "updatedAt", "__v"];

export async function updateEvent(req, res, next) {
  try {
    const event = await findOwnEvent(req, res);
    if (!event) return; // 404 ya da 403 zaten gönderildi

    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length === 0) {
      return res.status(400).json({ error: { message: "Body is empty" } });
    }
    // "$set" gibi MongoDB operatörleri de kabul edilmez (owner'ı dolaylı değiştirmesin)
    const korunan = Object.keys(body)
      .filter((k) => KORUNAN_ALANLAR.includes(k) || k.startsWith("$"));
    if (korunan.length > 0) {
      return res.status(400)
        .json({ error: { message: `${korunan.join(", ")} cannot be changed` } });
    }

    event.set(body); // sadece gönderilen alanlar
    await event.save(); // schema kuralları (required, enum, min, tarih) burada da çalışır
    res.json(event); // 200 · güncel kayıt
  } catch (err) {
    // Kurala uymayan veri (ValidationError) ya da yanlış tarih/tip (CastError) → 400
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ error: { message: err.message } });
    }
    next(err);
  }
}

// DELETE /events/:id — sadece sahibi; silindi: 204, gövde yok
export async function deleteEvent(req, res, next) {
  try {
    const event = await findOwnEvent(req, res);
    if (!event) return; // 404 (ikinci silme de buraya) ya da 403

    await event.deleteOne();
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
