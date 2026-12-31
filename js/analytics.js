import { GOATCOUNTER_CODE } from "./config.js";
import { formatDigits, getLanguage } from "./language.js";

const READ_MS = 5000;
const VISIT_PATH = "/";
const READ_PATH = "history-read";

// A source opens in another tab, which this page cannot observe. A read is inferred
// when this tab then stays hidden for READ_MS.
export function trackReads(list, onRead, page = document) {
  let awaitingRead = false;
  let hiddenAt = 0;
  let timer;

  const onClick = (event) => {
    const opensLink = event.type === "click" || event.button === 1;
    if (opensLink && event.target.closest("a")) awaitingRead = true;
  };
  const finish = (isRead) => {
    clearTimeout(timer);
    awaitingRead = false;
    if (isRead) onRead();
  };

  list.addEventListener("click", onClick);
  list.addEventListener("auxclick", onClick); // Middle click.
  page.addEventListener("visibilitychange", () => {
    if (!awaitingRead) return;
    if (page.visibilityState === "hidden") {
      hiddenAt = Date.now();
      timer = setTimeout(finish, READ_MS, true);
    } else {
      // Browsers can suspend timers in hidden tabs, so check the clock on return too.
      finish(Date.now() - hiddenAt >= READ_MS);
    }
  });
}

// GoatCounter can keep serving an old reply for a count URL, including "not found"
// from before the first visit. Any start date before the site's launch gives the same
// total, so a different one each hour asks for a fresh count.
export function countUrl(site, path, now = Date.now()) {
  const hour = Math.floor(now / 3600000);
  const start = new Date(Date.UTC(2026, 10, 1 + (hour % 30)));
  return `${site}/counter/${encodeURIComponent(path)}.json?start=${start.toISOString().slice(0, 10)}`;
}

async function fetchCount(site, path) {
  const response = await fetch(countUrl(site, path));
  // A path with no hits yet is a 404 with a count of "0".
  if (!response.ok && response.status !== 404)
    throw new Error(`GoatCounter returned ${response.status}`);
  return (await response.json()).count;
}

async function showCounts(site) {
  try {
    const [visits, reads] = await Promise.all([
      fetchCount(site, VISIT_PATH),
      fetchCount(site, READ_PATH),
    ]);
    const language = getLanguage();
    document.getElementById("visit-count").textContent = formatDigits(
      visits,
      language,
    );
    document.getElementById("read-count").textContent = formatDigits(
      reads,
      language,
    );
    document.getElementById("stats").hidden = false;
  } catch (error) {
    // Offline, blocked by an ad blocker, or public counts are turned off.
    console.warn("Visitor counts are unavailable:", error);
  }
}

export function setupAnalytics() {
  if (!GOATCOUNTER_CODE) return;
  const site = `https://${GOATCOUNTER_CODE}.goatcounter.com`;

  const script = document.createElement("script");
  script.src = new URL(
    "./vendor/goatcounter-count.v5.js",
    import.meta.url,
  ).href;
  script.integrity =
    "sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ";
  script.crossOrigin = "anonymous";
  script.dataset.goatcounter = `${site}/count`;
  // One path for every visit; otherwise shared links with ?fbclid=… are listed separately.
  script.dataset.goatcounterSettings = JSON.stringify({
    path: VISIT_PATH,
  });
  document.head.append(script);
  showCounts(site);
  window.addEventListener("languagechange", () => {
    for (const id of ["visit-count", "read-count"]) {
      const node = document.getElementById(id);
      if (!node?.textContent) continue;
      const western = String(node.textContent).replace(/[०-९]/g, (digit) =>
        String("०१२३४५६७८९".indexOf(digit)),
      );
      node.textContent = formatDigits(western, getLanguage());
    }
  });

  // window.goatcounter is missing when an ad blocker stops the script.
  trackReads(document.getElementById("history-list"), () =>
    window.goatcounter?.count?.({
      path: READ_PATH,
      title: "Read a history source",
      event: true,
    }),
  );
}
