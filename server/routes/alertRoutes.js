import express from "express";
import {
    getAlerts,
    resolveAlert
} from "../controllers/alertController.js";

import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", authenticate, getAlerts);

router.patch("/:id/resolve", authenticate, resolveAlert);

export default router;