import express from "express";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorize, ROLES } from "../middleware/authorizationMiddleware.js";
import { getAuditLogs } from "../controllers/auditController.js";

const router = express.Router();

router.get("/", authenticate, authorize(ROLES.ADMIN), getAuditLogs);

export default router;
