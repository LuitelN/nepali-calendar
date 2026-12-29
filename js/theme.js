const PAPER = { light: "#FAF9F6", dark: "#17181a" };
const root = document.documentElement;

// The inline script in index.html sets data-theme before first paint.
function applyTheme(theme) {
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = PAPER[theme];
  document.getElementById("theme-toggle").setAttribute("aria-pressed", String(theme === "dark"));
}

export function setupThemeToggle() {
  applyTheme(root.dataset.theme === "dark" ? "dark" : "light");
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(theme);
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Storage can be blocked; the toggle still works for this visit.
    }
  });
}
