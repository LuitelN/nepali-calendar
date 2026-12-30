import test from "node:test";
import assert from "node:assert/strict";
import { countUrl, trackReads } from "../js/analytics.js";

function setup(t) {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const list = new EventTarget();
  const page = new EventTarget();
  let onLink = true;
  let reads = 0;
  list.closest = () => (onLink ? list : null);
  trackReads(list, () => { reads += 1; }, page);

  const show = state => {
    page.visibilityState = state;
    page.dispatchEvent(new Event("visibilitychange"));
  };
  return {
    click(type = "click", { button = 0, link = true } = {}) {
      onLink = link;
      list.dispatchEvent(Object.assign(new Event(type), { button }));
    },
    leave: () => show("hidden"),
    comeBack: () => show("visible"),
    wait: ms => t.mock.timers.tick(ms),
    // Moves the clock without running timers, as when a phone suspends the tab.
    suspend: ms => t.mock.timers.setTime(Date.now() + ms),
    reads: () => reads
  };
}

test("five seconds on a source counts as one read", t => {
  const visitor = setup(t);
  visitor.click();
  visitor.leave();
  visitor.wait(4999);
  assert.equal(visitor.reads(), 0);
  visitor.wait(1);
  assert.equal(visitor.reads(), 1);
  visitor.wait(60000);
  visitor.comeBack();
  assert.equal(visitor.reads(), 1);
});

test("returning early is not a read, and later tab switches do not count", t => {
  const visitor = setup(t);
  visitor.click();
  visitor.leave();
  visitor.wait(3000);
  visitor.comeBack();
  visitor.wait(10000);
  visitor.leave();
  visitor.wait(10000);
  assert.equal(visitor.reads(), 0);
});

test("leaving the page without opening a source is not a read", t => {
  const visitor = setup(t);
  visitor.click("click", { link: false });
  visitor.click("auxclick", { button: 2 });
  visitor.leave();
  visitor.wait(10000);
  assert.equal(visitor.reads(), 0);
});

test("a middle-clicked source counts once its tab is read", t => {
  const visitor = setup(t);
  visitor.click("auxclick", { button: 1 });
  visitor.wait(10000);
  assert.equal(visitor.reads(), 0);
  visitor.leave();
  visitor.wait(5000);
  assert.equal(visitor.reads(), 1);
});

test("time spent while the browser suspended the tab counts on return", t => {
  const visitor = setup(t);
  visitor.click();
  visitor.leave();
  visitor.suspend(20000);
  assert.equal(visitor.reads(), 0);
  visitor.comeBack();
  assert.equal(visitor.reads(), 1);
});

test("count addresses change every hour and always start before the launch", () => {
  const launch = Date.UTC(2026, 11, 30);
  const hour = 3600000;
  const seen = new Set();
  for (let index = 0; index < 30; index += 1) {
    const url = new URL(countUrl("https://x.goatcounter.com", "/", launch + index * hour));
    assert.equal(url.pathname, "/counter/%2F.json");
    assert.ok(Date.parse(url.searchParams.get("start")) < launch);
    seen.add(url.href);
  }
  assert.equal(seen.size, 30);
  assert.equal(countUrl("", "/", launch), countUrl("", "/", launch + hour - 1));
});
