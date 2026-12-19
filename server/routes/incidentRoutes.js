import express from "express";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorize, ROLES } from "../middleware/authorizationMiddleware.js";
import { addIncidentNote, assignIncident, createIncident, getIncident, listIncidents, updateIncidentStatus } from "../controllers/incidentController.js";

const router = express.Router();

router.use(authenticate);
router.post("/", authorize(ROLES.ADMIN, ROLES.RESPONDER), createIncident);
router.get("/", listIncidents);
router.get("/:id", getIncident);
router.patch("/:id/status", authorize(ROLES.ADMIN, ROLES.RESPONDER), updateIncidentStatus);
router.post("/:id/assignments", authorize(ROLES.ADMIN, ROLES.RESPONDER), assignIncident);
router.post("/:id/notes", authorize(ROLES.ADMIN, ROLES.RESPONDER), addIncidentNote);

export default router;
