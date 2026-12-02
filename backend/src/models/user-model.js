import mongoose from "mongoose";

// Parola veritabanına hiçbir zaman düz yazılmaz: alanın adı da içinde ne olduğunu söyler.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // unique: aynı e-postayla ikinci hesap yok · lowercase + trim: "Ayse@X.com " = "ayse@x.com"
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  {
    timestamps: true, // createdAt ve updatedAt kendiliğinden
    toJSON: {
      // res.json(user) JSON'a çevirirken hash ve __v silinir:
      // register, login, /me... hepsinde kendiliğinden gizlenir.
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Model adı "User" → MongoDB'de collection adı "users"
export const User = mongoose.model("User", userSchema);
