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

  const response = await api.put(
    `/events/${id}`,
    eventData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};
export const deleteEvent = async (id) => {
  const token = localStorage.getItem("token");

  const response = await api.delete(
    `/events/${id}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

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
    }
  );

  return response.data;
};
export default api;