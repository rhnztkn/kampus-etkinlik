import { Router } from "express";
import {
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  getUpcomingEvents,
  updateEvent,
} from "../controllers/event-controller.js";

// app.js'te "/events" öneki verildi; buradaki yollar onun devamı.
// Sabit adres (/upcoming) /:id'den ÖNCE yazılır; yoksa "upcoming" bir id sanılır → 404.
const router = Router();

router.get("/", getEvents);
router.get("/upcoming", getUpcomingEvents); // önce
router.get("/:id", getEventById);
router.post("/", createEvent);
router.patch("/:id", updateEvent);
router.delete("/:id", deleteEvent);

export default router;
