
import axios from "axios";

export const MAINTENANCE_EVENT = "resultboard:maintenance-status";

const api = axios.create({
  baseURL:
    process.env.REACT_APP_API_URL?.trim() ||
    "https://result-poartel.onrender.com/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  function (config) {
    const token = localStorage.getItem("adminToken");

    if (token && token !== "demo-admin-session") {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  function (error) {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data;
    const url = error.config?.url || "";
    const isPublicRequest =
      url.startsWith("/results/current") ||
      url.startsWith("/results/history") ||
      url.startsWith("/locations");

    if (isPublicRequest && status === 503 && data?.maintenance) {
      window.dispatchEvent(
        new CustomEvent(MAINTENANCE_EVENT, {
          detail: {
            active: true,
            reason: "maintenance",
            message: data.message,
            estimatedMinutes: data.estimatedMinutes,
            expiresAt: data.expiresAt,
            scope: data.scope,
            affectedPaths: data.affectedPaths,
          },
        })
      );
    } else if (
      isPublicRequest &&
      (status === 502 || status === 503 || status === 504)
    ) {
      window.dispatchEvent(
        new CustomEvent(MAINTENANCE_EVENT, {
          detail: {
            active: true,
            reason: "gateway",
            statusCode: status,
            message:
              "We're temporarily unable to reach the server. Please try again in 1–2 minutes.",
            estimatedMinutes: 2,
            expiresAt: null,
            scope: "all",
            affectedPaths: ["/", "/results", "/monthly"],
          },
        })
      );
    }

    return Promise.reject(error);
  }
);

export default api;
