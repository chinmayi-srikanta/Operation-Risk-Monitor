import express from "express";
import { authenticate } from "../middleware/authMiddleware.js";
import { getIncidentTrend, getRecurringRisks, getResolutionTimes, getSlaAnalytics, getSourceExposure } from "../controllers/analyticsController.js";

const router = express.Router();

router.use(authenticate);
router.get("/incident-trend", getIncidentTrend);
router.get("/recurring-risks", getRecurringRisks);
router.get("/resolution-times", getResolutionTimes);
router.get("/source-exposure", getSourceExposure);
router.get("/sla", getSlaAnalytics);

export default router;
