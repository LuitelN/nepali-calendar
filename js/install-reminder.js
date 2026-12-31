import { LANGUAGES } from "./data/translations.js";
import { getLanguage } from "./language.js";

const SEEN_KEY = "install-reminder-seen";
const STANDALONE_QUERY = "(display-mode: standalone)";
const IN_APP_BROWSER =
  /FBAN|FBAV|Instagram|Line\/|Twitter|TikTok|Snapchat|LinkedInApp|MicroMessenger/i;

function isIOS(userAgent, platform, maxTouchPoints) {
  return (
    /iPad|iPhone|iPod/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) &&
      platform === "MacIntel" &&
      maxTouchPoints > 1)
  );
}

function isInstalled(windowRef, navigatorRef) {
  if (navigatorRef.standalone === true) return true;
  try {
    return windowRef.matchMedia?.(STANDALONE_QUERY).matches === true;
  } catch {
    return false;
  }
}

export function setupInstallReminder({
  windowRef = globalThis.window,
  navigatorRef = globalThis.navigator,
  documentRef = globalThis.document,
} = {}) {
  const userAgent = navigatorRef.userAgent || "";
  const android = /Android/i.test(userAgent);
  const ios = isIOS(
    userAgent,
    navigatorRef.platform || "",
    navigatorRef.maxTouchPoints || 0,
  );
  if ((!android && !ios) || isInstalled(windowRef, navigatorRef)) return;

  const banner = documentRef.getElementById("install-reminder");
  const title = documentRef.getElementById("install-reminder-title");
  const message = documentRef.getElementById("install-reminder-message");
  const installButton = documentRef.getElementById("install-action");
  const dismissButton = documentRef.getElementById("install-dismiss");
  if (!banner || !title || !message || !installButton || !dismissButton) return;

  try {
    if (windowRef.localStorage.getItem(SEEN_KEY) === "true") return;
  } catch {
    // Storage may be unavailable in private or restricted browsing modes.
  }

  let deferredPrompt = null;
  const markSeen = () => {
    try {
      windowRef.localStorage.setItem(SEEN_KEY, "true");
    } catch {
      // The reminder still works for this page view when storage is blocked.
    }
  };
  const hide = () => {
    banner.hidden = true;
    deferredPrompt = null;
  };
  let lastInAppBrowser = false;
  const show = (isInAppBrowser = false) => {
    if (isInstalled(windowRef, navigatorRef)) return;
    lastInAppBrowser = isInAppBrowser;
    const text = LANGUAGES[getLanguage()];
    title.textContent = text.reminderTitle;
    installButton.textContent = text.reminderInstall;
    dismissButton.textContent = text.reminderDismiss;
    if (android) {
      message.textContent = text.reminderAndroid;
      installButton.hidden = false;
    } else {
      message.textContent = isInAppBrowser
        ? text.reminderInApp
        : text.reminderIOS;
      installButton.hidden = true;
    }
    banner.hidden = false;
    markSeen();
  };

  dismissButton.addEventListener("click", hide);
  installButton.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    const promptEvent = deferredPrompt;
    hide();
    try {
      await promptEvent.prompt();
      await promptEvent.userChoice;
    } catch (error) {
      console.error("The install prompt could not be opened:", error);
    }
  });

  if (ios) {
    show(IN_APP_BROWSER.test(userAgent));
    return;
  }

  windowRef.addEventListener("beforeinstallprompt", (event) => {
    if (isInstalled(windowRef, navigatorRef)) return;
    event.preventDefault();
    deferredPrompt = event;
    show();
  });

  windowRef.addEventListener?.("languagechange", () => {
    if (!banner.hidden) show(lastInAppBrowser);
  });
}
