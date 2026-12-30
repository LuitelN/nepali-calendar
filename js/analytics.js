import { GOATCOUNTER_CODE } from "./config.js";

const READ_MS = 5000;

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

async function showVisitCount(site) {
  try {
    const response = await fetch(
      `${site}/counter/${encodeURIComponent("/")}.json`,
    );
    if (!response.ok) return;
    const { count } = await response.json();
    const element = document.getElementById("visit-count");
    element.textContent = `${count} ${count === "1" ? "visit" : "visits"} ·`;
    element.hidden = false;
  } catch {
    // Blocked, offline, or public counts are off: leave the count hidden.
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
  script.dataset.goatcounterSettings = JSON.stringify({ path: "/" });
  document.head.append(script);
  showVisitCount(site);

  // window.goatcounter is missing when an ad blocker stops the script.
  trackReads(document.getElementById("history-list"), () =>
    window.goatcounter?.count?.({
      path: "history-read",
      title: "Read a history source",
      event: true,
    }),
  );
}
