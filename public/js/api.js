// The only place where the frontend talks to the backend.
import { clearSession, getToken, loginUrl } from "./auth.js";
import { flash } from "./ui.js";

const DEFAULT_MESSAGES = {
  400: "This action is not allowed.",
  401: "Please log in to continue.",
  403: "You do not have permission to do this.",
  404: "We could not find what you were looking for.",
  409: "This conflicts with the current state. Refresh and try again.",
  422: "Please check the highlighted fields.",
  500: "Something went wrong on the server. Please try again.",
};

export class ApiError extends Error {
  constructor(status, message, fieldErrors = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors; // [{ field, message }] from a 422 response
  }
}

/** api("/clubs?page=1"), api("/clubs", { method: "POST", body: {...} }) */
export async function api(path, { method = "GET", body, auth = true, signal } = {}) {
  const headers = { Accept: "application/json" };
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
  }

  if (response.status === 204) return null;

  const isJson = (response.headers.get("content-type") || "").includes("application/json");
  const data = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    if (response.status === 401 && token) {
      clearSession();
      flash("Your session has expired. Please log in again.", "info");
      location.assign(loginUrl());
    }
    const fallback = DEFAULT_MESSAGES[response.status] || DEFAULT_MESSAGES[500];
    throw new ApiError(response.status, data?.detail || fallback, data?.errors || []);
  }
  return data;
}

let categoriesPromise = null;

/** Club categories are loaded once per page and then reused. */
export function getCategories() {
  if (!categoriesPromise) {
    categoriesPromise = api("/clubs/categories", { auth: false }).catch((error) => {
      categoriesPromise = null; // allow a retry next time
      throw error;
    });
  }
  return categoriesPromise;
}
