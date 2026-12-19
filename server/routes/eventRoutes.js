import express from "express";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorize, ROLES } from "../middleware/authorizationMiddleware.js";
import {
  createEvent,
  getEvents,updateEvent
} from "../controllers/eventController.js";
const router = express.Router();

router.post("/", authenticate, authorize(ROLES.ADMIN, ROLES.RESPONDER), createEvent);
router.get("/", authenticate, getEvents);
router.put("/:id", authenticate, authorize(ROLES.ADMIN, ROLES.RESPONDER), updateEvent);
export default router;
