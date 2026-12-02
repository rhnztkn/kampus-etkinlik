import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User } from "../models/user-model.js";

const SALT_ROUNDS = 10; // bcrypt "maliyeti": büyüdükçe hash yavaşlar, tahmin zorlaşır
const MIN_PASSWORD_LENGTH = 6;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Kullanıcı yok ve parola yanlış AYNI kod ve AYNI mesaj: kimin kayıtlı olduğu öğrenilemesin
const LOGIN_ERROR = "Invalid email or password";

// Kullanıcı bulunamasa da bir karşılaştırma yapılır; böylece yanıt süresi de
// e-postanın kayıtlı olup olmadığını ele vermez.
const DUMMY_HASH = bcrypt.hashSync("kampus-etkinlik-dummy", SALT_ROUNDS);

function sendError(res, status, message) {
  return res.status(status).json({ error: { message } });
}

// Boş olmayan metin mi? (" " de eksik sayılır)
function isFilled(value) {
  return typeof value === "string" && value.trim() !== "";
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

// "1h", "30m" olduğu gibi kullanılır; sadece rakamsa saniye sayısıdır ("3600" → 1 saat)
function tokenLifetime() {
  const value = process.env.JWT_EXPIRES_IN;
  return /^\d+$/.test(value) ? Number(value) : value;
}

// POST /auth/register — { name, email, password } → 201 { _id, name, email }
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body ?? {};
    if (!isFilled(name) || !isFilled(email) || !isFilled(password)) {
      return sendError(res, 400, "name, email and password are required");
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return sendError(res, 400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }
    const normalizedEmail = normalizeEmail(email);
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      return sendError(res, 400, "Email is not valid");
    }
    if (await User.findOne({ email: normalizedEmail })) {
      return sendError(res, 409, "Email is already registered"); // 409 Conflict, 400 değil
    }

    // await şart: yoksa veritabanına hash değil Promise yazılır
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({ name, email: normalizedEmail, passwordHash });
    res.status(201).json(user); // toJSON passwordHash'i siler
  } catch (err) {
    // Aynı anda gelen iki kayıt findOne'ı geçse bile unique index yakalar
    if (err.code === 11000) return sendError(res, 409, "Email is already registered");
    if (err.name === "ValidationError") return sendError(res, 400, err.message);
    next(err);
  }
}

// POST /auth/login — { email, password } → 200 { token, user }
export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};
    if (!isFilled(email) || !isFilled(password)) {
      return sendError(res, 400, "email and password are required");
    }

    const user = await User.findOne({ email: normalizeEmail(email) });
    // Hash'ler === ile karşılaştırılamaz (salt yüzünden her seferinde farklı): compare kullanılır
    const passwordMatches = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !passwordMatches) {
      return sendError(res, 401, LOGIN_ERROR);
    }

    // Payload herkesçe okunabilir: içinde sadece kullanıcının _id'si (sub) var, parola yok
    const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
      expiresIn: tokenLifetime(),
    });
    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

// GET /auth/me — auth middleware'inden sonra çalışır, req.user.id doludur
export async function me(req, res, next) {
  try {
    const user = mongoose.isValidObjectId(req.user.id)
      ? await User.findById(req.user.id)
      : null;
    if (!user) {
      return sendError(res, 401, "User not found"); // token geçerli ama kullanıcı silinmiş
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
}
