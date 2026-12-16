// Header, navigation, theme button and footer shared by every page.
import { clearSession, getUser, isLoggedIn, loginUrl } from "./auth.js";
import { avatar, flash, h, icon, showFlash } from "./ui.js";

const LINKS = [
  { key: "clubs", href: "/", label: "Explore clubs", icon: "grid" },
  { key: "my", href: "/my.html", label: "My clubs", icon: "users", needsLogin: true },
  { key: "dashboard", href: "/dashboard.html", label: "Leader dashboard", icon: "crown", needsLogin: true },
];

export function logout() {
  clearSession();
  flash("You have been logged out.", "info");
  location.assign("/");
}

function themeButton() {
  const dark = () => document.documentElement.dataset.theme === "dark";
  const button = h("button", {
    class: "icon-btn",
    type: "button",
    "aria-label": "Toggle dark mode",
    "aria-pressed": String(dark()),
  }, icon(dark() ? "sun" : "moon"));

  button.addEventListener("click", () => {
    const theme = dark() ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("clubhub.theme", theme);
    button.setAttribute("aria-pressed", String(theme === "dark"));
    button.replaceChildren(icon(theme === "dark" ? "sun" : "moon"));
  });
  return button;
}

function accountArea(user) {
  if (!user) {
    return h("div", { class: "account" },
      h("a", { class: "btn btn--ghost btn--sm", href: loginUrl() }, "Log in"),
      h("a", { class: "btn btn--primary btn--sm", href: "/register.html" }, "Sign up"),
    );
  }
  return h("div", { class: "account" },
    h("span", { class: "account__user" },
      avatar(user.full_name, "sm"),
      h("span", { class: "account__name", text: user.full_name }),
    ),
    h("button", { class: "btn btn--ghost btn--sm", type: "button", onclick: logout },
      icon("logout"), h("span", { text: "Log out" })),
  );
}

function renderHeader(active) {
  const user = getUser();
  const items = LINKS.filter((link) => user || !link.needsLogin).map((link) => {
    const current = link.key === active;
    return h("li", {},
      h("a", {
        href: link.href,
        class: current ? "nav__link is-active" : "nav__link",
        "aria-current": current ? "page" : null,
      }, icon(link.icon), h("span", { text: link.label })),
    );
  });

  const nav = h("nav", { class: "nav", id: "main-nav", "aria-label": "Main" },
    h("ul", { class: "nav__list" }, items),
    accountArea(user),
  );

  // Mobile: the menu button shows and hides the navigation.
  const menuButton = h("button", {
    class: "icon-btn nav-toggle",
    type: "button",
    "aria-label": "Open menu",
    "aria-expanded": "false",
    "aria-controls": "main-nav",
  }, icon("menu"));
  menuButton.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menuButton.setAttribute("aria-expanded", String(open));
  });

  const header = document.getElementById("site-header");
  header.className = "site-header";
  header.replaceChildren(
    h("div", { class: "container site-header__inner" },
      h("a", { class: "brand", href: "/", "aria-label": "ClubHub home" },
        h("img", { src: "/favicon.svg", alt: "", width: "32", height: "32" }),
        h("span", { text: "ClubHub" }),
      ),
      nav,
      h("div", { class: "site-header__tools" }, themeButton(), menuButton),
    ),
  );
}

function renderFooter() {
  const footer = document.getElementById("site-footer");
  if (!footer) return;
  footer.className = "site-footer";
  footer.replaceChildren(
    h("div", { class: "container site-footer__inner" },
      h("span", { text: `ClubHub · Student Club Membership · ${new Date().getFullYear()}` }),
      h("a", { href: "/docs", text: "API docs" }),
    ),
  );
}

/**
 * Call first in every page script. Returns false if the page redirected to login.
 * requireAuth only improves the UI; the API checks the token anyway.
 */
export function initLayout({ active, requireAuth = false } = {}) {
  if (requireAuth && !isLoggedIn()) {
    flash("Please log in to open that page.", "info");
    location.replace(loginUrl());
    return false;
  }
  renderHeader(active);
  renderFooter();
  showFlash();
  return true;
}
