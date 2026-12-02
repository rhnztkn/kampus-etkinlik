import { Router } from "express";
import { login, me, register } from "../controllers/auth-controller.js";
import { requireAuth } from "../middleware/auth.js";

// app.js'te "/auth" öneki verildi: /register aslında /auth/register
const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", requireAuth, me); // önce middleware, sonra me

export default router;
