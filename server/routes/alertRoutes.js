import express from "express";
import {
    getAlerts,
    resolveAlert
} from "../controllers/alertController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorize, ROLES } from "../middleware/authorizationMiddleware.js";

const router = express.Router();

router.get("/", authenticate, getAlerts);

router.patch("/:id/resolve", authenticate, authorize(ROLES.ADMIN, ROLES.RESPONDER), resolveAlert);

export default router;
