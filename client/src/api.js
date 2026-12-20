
const TOKEN_KEY = "token";

// Local development mein Vite proxy use hoga.
// Vercel par Render backend URL use hoga.
const API_BASE_URL = import.meta.env.VITE_API_URL || "";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);

export const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("userName");
};

export async function api(path, { method = "GET", body, isForm = false } = {}) {
  const headers = {};
  const token = getToken();

  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  const res = await fetch(`${API_BASE_URL}/api${path}`, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && !path.startsWith("/auth/login")) {
    clearToken();
    window.location.href = "/login";
  }

  if (!res.ok) throw new Error(data.error || "Kuch galat ho gaya.");

  return data;
}

export async function downloadReport(id) {
  const res = await fetch(`${API_BASE_URL}/api/assessments/${id}/export`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });

  if (!res.ok) throw new Error("Download fail ho gaya.");

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = `report-${id}.csv`;
  a.click();

  URL.revokeObjectURL(url);
}
