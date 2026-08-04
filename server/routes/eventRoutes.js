import express from "express";

import { authenticate } from "../middleware/authMiddleware.js";
import {
  createEvent,
  getEvents,deleteEvent,updateEvent
} from "../controllers/eventController.js";
const router = express.Router();

router.post("/", authenticate, createEvent);
router.get("/", authenticate, getEvents);
router.delete("/:id", authenticate, deleteEvent);
router.put("/:id", authenticate, updateEvent);
export default router;