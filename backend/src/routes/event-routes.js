import { Router } from "express";
import {
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  getUpcomingEvents,
  updateEvent,
} from "../controllers/event-controller.js";
import { requireAuth } from "../middleware/auth.js";

// app.js'te "/events" öneki verildi; buradaki yollar onun devamı.
// Sabit adres (/upcoming) /:id'den ÖNCE yazılır; yoksa "upcoming" bir id sanılır → 404.
const router = Router();

// Okuma serbest: GET'ler token istemez
router.get("/", getEvents);
router.get("/upcoming", getUpcomingEvents); // önce
router.get("/:id", getEventById);

// Yazma korumalı: önce requireAuth (token yoksa 401), sonra controller
router.post("/", requireAuth, createEvent);
router.patch("/:id", requireAuth, updateEvent);
router.delete("/:id", requireAuth, deleteEvent);

export default router;
