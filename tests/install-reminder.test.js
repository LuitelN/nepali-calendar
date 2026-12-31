import test from "node:test";
import assert from "node:assert/strict";
import { setupInstallReminder } from "../js/install-reminder.js";

function element() {
  const listeners = new Map();
  return {
    hidden: true,
    textContent: "",
    addEventListener(type, callback) {
      listeners.set(type, callback);
    },
    click() {
      return listeners.get("click")?.();
    },
  };
}

function setup({
  userAgent = "",
  platform = "",
  maxTouchPoints = 0,
  storage = new Map(),
  standalone = false,
  displayModeStandalone = false,
} = {}) {
  const nodes = new Map([
    ["install-reminder", element()],
    ["install-reminder-title", element()],
    ["install-reminder-message", element()],
    ["install-action", element()],
    ["install-dismiss", element()],
  ]);
  const windowRef = new EventTarget();
  windowRef.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  windowRef.matchMedia = (query) => ({
    matches: query === "(display-mode: standalone)" && displayModeStandalone,
  });
  const navigatorRef = { userAgent, platform, maxTouchPoints, standalone };
  const documentRef = { getElementById: (id) => nodes.get(id) };
  setupInstallReminder({ windowRef, navigatorRef, documentRef });
  return { windowRef, nodes, storage };
}

function installEvent(prompt = async () => {}) {
  const event = new Event("beforeinstallprompt", { cancelable: true });
  event.prompt = prompt;
  event.userChoice = Promise.resolve({ outcome: "accepted" });
  return event;
}

test("iOS Safari shows a one-time Share reminder", () => {
  const { nodes, storage } = setup({
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
  });
  assert.equal(nodes.get("install-reminder").hidden, false);
  assert.match(
    nodes.get("install-reminder-message").textContent,
    /Share > Add to Home Screen/,
  );
  assert.equal(nodes.get("install-action").hidden, true);
  assert.equal(storage.get("install-reminder-seen"), "true");

  nodes.get("install-dismiss").click();
  assert.equal(nodes.get("install-reminder").hidden, true);
  const nextVisit = setup({
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
    storage,
  });
  assert.equal(nextVisit.nodes.get("install-reminder").hidden, true);
});

test("iPadOS desktop-mode Safari is recognized as iOS", () => {
  const { nodes } = setup({
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)",
    platform: "MacIntel",
    maxTouchPoints: 5,
  });
  assert.equal(nodes.get("install-reminder").hidden, false);
});

test("iOS in-app browsers instruct users to open Safari", () => {
  const { nodes } = setup({
    userAgent: "Mozilla/5.0 (iPhone) Instagram 350.0",
  });
  assert.match(
    nodes.get("install-reminder-message").textContent,
    /Open this page in Safari/,
  );
});

test("installed apps do not show the reminder", () => {
  for (const options of [
    { userAgent: "Mozilla/5.0 (iPhone)", standalone: true },
    { userAgent: "Mozilla/5.0 (Android 15)", displayModeStandalone: true },
  ]) {
    const { nodes } = setup(options);
    assert.equal(nodes.get("install-reminder").hidden, true);
  }
});

test("Android shows nothing until beforeinstallprompt fires, then calls prompt", async () => {
  const { windowRef, nodes, storage } = setup({
    userAgent: "Mozilla/5.0 (Linux; Android 15)",
  });
  assert.equal(nodes.get("install-reminder").hidden, true);
  assert.equal(storage.has("install-reminder-seen"), false);

  let prompts = 0;
  const event = installEvent(async () => {
    prompts += 1;
  });
  windowRef.dispatchEvent(event);
  assert.equal(event.defaultPrevented, true);
  assert.equal(nodes.get("install-reminder").hidden, false);
  assert.equal(nodes.get("install-action").hidden, false);
  assert.equal(storage.get("install-reminder-seen"), "true");

  await nodes.get("install-action").click();
  assert.equal(prompts, 1);
  assert.equal(nodes.get("install-reminder").hidden, true);
});

test("other platforms are ignored", () => {
  const { nodes } = setup({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
  });
  assert.equal(nodes.get("install-reminder").hidden, true);
});

test("storage failures do not prevent displaying the reminder", () => {
  const windowRef = new EventTarget();
  windowRef.localStorage = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
  };
  windowRef.matchMedia = () => ({ matches: false });
  const nodes = new Map([
    ["install-reminder", element()],
    ["install-reminder-title", element()],
    ["install-reminder-message", element()],
    ["install-action", element()],
    ["install-dismiss", element()],
  ]);
  setupInstallReminder({
    windowRef,
    navigatorRef: {
      userAgent: "Mozilla/5.0 (iPhone)",
      platform: "iPhone",
      maxTouchPoints: 1,
    },
    documentRef: { getElementById: (id) => nodes.get(id) },
  });
  assert.equal(nodes.get("install-reminder").hidden, false);
});
