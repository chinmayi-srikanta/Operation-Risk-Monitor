import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:3000/api",
});

export const getEvents = async () => {
  const token = localStorage.getItem("token");

  const response = await api.get("/events", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};
export const createEvent = async (eventData) => {
  const token = localStorage.getItem("token");

  const response = await api.post("/events", eventData, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};
export const getAlerts = async () => {
  const token = localStorage.getItem("token");

  const response = await api.get("/alerts", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};
export const updateEvent = async (id, eventData) => {
  const token = localStorage.getItem("token");

  const response = await api.put(`/events/${id}`, eventData, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};
export const getAuditLogs = async () => {
  const token = localStorage.getItem("token");

  const response = await api.get("/audit-logs", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};
export const resolveAlert = async (id) => {
  const token = localStorage.getItem("token");

  const response = await api.patch(
    `/alerts/${id}/resolve`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return response.data;
};
export const getProfile = async () =>
  (await api.get("/profile", { headers: authHeaders() })).data.user;
export const getIncidents = async () =>
  (await api.get("/incidents", { headers: authHeaders() })).data;
export const getIncident = async (id) =>
  (await api.get(`/incidents/${id}`, { headers: authHeaders() })).data;
export const updateIncidentStatus = async (id, status) =>
  (
    await api.patch(
      `/incidents/${id}/status`,
      { status },
      { headers: authHeaders() },
    )
  ).data;
export const addIncidentNote = async (id, note) =>
  (
    await api.post(
      `/incidents/${id}/notes`,
      { note },
      { headers: authHeaders() },
    )
  ).data;
export const assignIncident = async (id, user_id) =>
  (
    await api.post(
      `/incidents/${id}/assignments`,
      { user_id },
      { headers: authHeaders() },
    )
  ).data;
export const getUsers = async () =>
  (await api.get("/users", { headers: authHeaders() })).data;
function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem("token")}` };
}
export default api;
