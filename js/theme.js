const PAPER = { light: "#FAF9F6", dark: "#17181a" };

function syncThemeColor(theme = document.documentElement.dataset.theme) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = PAPER[theme === "dark" ? "dark" : "light"];
}

export function setupThemeToggle() {
  syncThemeColor();
  window.addEventListener("themechange", (event) => {
    syncThemeColor(event.detail?.resolved);
  });
}
