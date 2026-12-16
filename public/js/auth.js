// Session in the browser: we keep only the JWT, its expiry time and a copy of the user profile.
// All club data always comes from the API.
const TOKEN_KEY = "clubhub.token";
const USER_KEY = "clubhub.user";
const EXPIRES_KEY = "clubhub.expires"; // milliseconds since epoch

export function saveSession({ access_token, expires_in, user }) {
  localStorage.setItem(TOKEN_KEY, access_token);
  localStorage.setItem(EXPIRES_KEY, String(Date.now() + expires_in * 1000));
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(EXPIRES_KEY);
}

/** Returns the token, or null if there is none or it has already expired. */
export function getToken() {
  const token = localStorage.getItem(TOKEN_KEY);
  const expires = Number(localStorage.getItem(EXPIRES_KEY) || 0);
  if (!token) return null;
  if (Date.now() >= expires) {
    clearSession();
    return null;
  }
  return token;
}

export function getUser() {
  if (!getToken()) return null;
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

export function updateCachedUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function isLoggedIn() {
  return getToken() !== null;
}

/** Login page URL that brings the user back here afterwards. */
export function loginUrl(next = location.pathname + location.search) {
  return `/login.html?next=${encodeURIComponent(next)}`;
}

/**
 * Only allow our own pages as a redirect target, e.g. "/my.html?tab=pending".
 * Blocks open redirects such as ?next=https://evil.example or ?next=//evil.example.
 */
export function safeNext(value) {
  if (!value || !/^\/[A-Za-z0-9_-]*(\.html)?(\?[\w=&%.-]*)?$/.test(value)) return "/";
  return value;
}
