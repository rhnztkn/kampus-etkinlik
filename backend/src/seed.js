import "dotenv/config";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "./config/database.js";
import { Event } from "./models/event-model.js";
import { User } from "./models/user-model.js";
import { seedEvents } from "./data/seed-events.js";

await connectDatabase();

// 1. Temizle: kullanıcılar da silinir, yoksa ikinci çalıştırmada aynı e-posta unique hatası verir
await Event.deleteMany({});
await User.deleteMany({});
await User.init(); // email için unique index hazır olsun

// 2. Seed kullanıcısı: parolası bilinmek zorunda değil (rastgele), veritabanına sadece hash'i yazılır
const randomPassword = crypto.randomBytes(24).toString("hex");
const owner = await User.create({
  name: "Seed Kullanıcısı",
  email: "seed@kampus-etkinlik.dev",
  passwordHash: await bcrypt.hash(randomPassword, 10),
});

// 3-4. Bütün örnek etkinliklerin sahibi bu kullanıcı (owner zorunlu)
const created = await Event.insertMany(
  seedEvents.map((event) => ({ ...event, owner: owner._id }))
);
console.log(`1 kullanıcı (${owner.email}) ve ${created.length} etkinlik eklendi`);
await mongoose.disconnect();
