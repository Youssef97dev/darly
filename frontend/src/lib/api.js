const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "https://darly-api.onrender.com";

export const getAuthToken = () => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("saas_token");
  }
  return null;
};

export const setAuthToken = (token) => {
  if (typeof window !== "undefined") {
    if (token) {
      localStorage.setItem("saas_token", token);
    } else {
      localStorage.removeItem("saas_token");
      localStorage.removeItem("saas_user");
    }
  }
};

export const getAuthUser = () => {
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem("saas_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }
  return null;
};

export const setAuthUser = (user) => {
  if (typeof window !== "undefined") {
    if (user) {
      localStorage.setItem("saas_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("saas_user");
    }
  }
};

export const apiFetch = async (endpoint, options = {}) => {
  const token = getAuthToken();
  const headers = {
    ...(!options.isFormData && { "Content-Type": "application/json" }),
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  if (options.body && !options.isFormData && typeof options.body === "object") {
    config.body = JSON.stringify(options.body);
  }

  const res = await fetch(`${API_BASE}${endpoint}`, config);

  if (
    res.status === 401 &&
    typeof window !== "undefined" &&
    !endpoint.includes("/auth/login") &&
    !endpoint.includes("/auth/register")
  ) {
    setAuthToken(null);
    setAuthUser(null);
    window.location.href = "/login";
    throw new Error("Session expired. Please log in again.");
  }

  if (options.responseType === "blob") {
    if (!res.ok) throw new Error("File download failed");
    return await res.blob();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }

  return data;
};
