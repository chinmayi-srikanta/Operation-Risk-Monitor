import express from "express";
import { ingestEvent } from "../controllers/ingestController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorize, ROLES } from "../middleware/authorizationMiddleware.js";

const router = express.Router();

router.post("/events", authenticate, authorize(ROLES.ADMIN, ROLES.RESPONDER), ingestEvent);

export default router;
