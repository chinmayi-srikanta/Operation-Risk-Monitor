import pool from "../config/db.js";
import {
  INCIDENT_TREND,
  RECURRING_RISKS,
  RESOLUTION_TIMES,
  SOURCE_EXPOSURE,
  SLA_INCIDENTS,
} from "../services/analyticsQueries.js";
import { calculateSla } from "../utils/sla.js";

function requestError(message) {
  const error = new Error(message);
  error.status = 400;
  error.publicCode = "VALIDATION_ERROR";
  return error;
}

function parseDays(value) {
  if (value === undefined) return 30;
  if (typeof value !== "string" || !/^\d+$/.test(value)) throw requestError("days must be an integer between 1 and 365");
  const days = Number(value);
  if (days < 1 || days > 365) throw requestError("days must be an integer between 1 and 365");
  return days;
}

function queryAnalytics(sql) {
  return async (req, res, next) => {
    try {
      const days = parseDays(req.query.days);
      const result = await pool.query(sql, [days]);
      return res.json({ days, data: result.rows });
    } catch (error) { return next(error); }
  };
}

function isBreached(sla) {
  return sla.breached === true;
}

function responseBreached(sla) {
  return sla.response?.status === "BREACHED";
}

function resolutionBreached(sla) {
  return sla.resolution?.status === "BREACHED";
}

export const getIncidentTrend = queryAnalytics(INCIDENT_TREND);
export const getRecurringRisks = queryAnalytics(RECURRING_RISKS);
export const getResolutionTimes = queryAnalytics(RESOLUTION_TIMES);
export const getSourceExposure = queryAnalytics(SOURCE_EXPOSURE);

export const getSlaAnalytics = async (req, res, next) => {
  try {
    const days = parseDays(req.query.days);
    const result = await pool.query(SLA_INCIDENTS, [days]);
    const incidents = result.rows
      .map((incident) => ({
        incident,
        sla: calculateSla({
          severity: incident.severity,
          createdAt: incident.created_at,
          respondedAt: incident.responded_at,
          resolvedAt: incident.resolved_at,
        }),
      }))
      .filter(({ sla }) => sla !== null);

    const bySeverity = {};
    for (const { incident, sla } of incidents) {
      const summary = bySeverity[incident.severity] ?? { total: 0, breached: 0 };
      summary.total += 1;
      if (isBreached(sla)) summary.breached += 1;
      bySeverity[incident.severity] = summary;
    }

    const breached = incidents.filter(({ sla }) => isBreached(sla));
    return res.json({
      days,
      total: incidents.length,
      breached: breached.length,
      bySeverity,
      recentBreaches: breached.slice(0, 10).map(({ incident, sla }) => ({
        id: incident.id,
        title: incident.title,
        severity: incident.severity,
        status: incident.status,
        responseBreached: responseBreached(sla),
        resolutionBreached: resolutionBreached(sla),
      })),
    });
  } catch (error) { return next(error); }
};
