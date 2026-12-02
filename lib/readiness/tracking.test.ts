import { test } from "node:test";
import assert from "node:assert/strict";
import { dijkstraSite, toolState } from "./dijkstra-site";
import { forkRef, githubRef, linkLabel, loadTracking, parseTrackingState, syncTracking } from "./tracking";

const known = new Set(["nami", "ogmios"]);
const yaml = (source: string) => loadTracking(source, known);

test("tracking accepts full and shorthand entries and rejects typos", () => {
  const register = yaml(`
tools:
  nami:
    dismissed: { reason: Archived, date: 2026-10-22 }
  ogmios:
    dismissed: Too little use
    links:
      - https://github.com/CardanoSolutions/ogmios/issues/1
      - url: https://github.com/CardanoSolutions/ogmios/pull/2
        note: Dijkstra support
`);
  assert.deepEqual(register.get("nami"), { dismissed: { reason: "Archived", date: "2026-10-22" }, links: [] }, "an unquoted YAML date is read as a date string");
  assert.deepEqual(register.get("ogmios")?.links, [
    { url: "https://github.com/CardanoSolutions/ogmios/issues/1" },
    { url: "https://github.com/CardanoSolutions/ogmios/pull/2", note: "Dijkstra support" },
  ]);
  assert.equal(yaml("tools: {}").size, 0);
  assert.equal(yaml("").size, 0, "an empty file is an empty register");
  assert.equal(yaml("# only comments\n#  tools:\n").size, 0, "so is a file of only comments");
  assert.throws(() => yaml("tools:\n  namii: { dismissed: x }"), /unknown tool namii/);
  assert.throws(() => yaml("tools:\n  nami: { dismised: x }"), /unknown field dismised/);
  assert.throws(() => yaml("tools:\n  nami: { dismissed: { date: 2026-10-22 } }"), /reason must be a nonempty string/);
  assert.throws(() => yaml("tools:\n  nami: { unreleased: { date: 2026-11-24 } }"), /note must be a nonempty string/);
  assert.throws(() => yaml("tools:\n  nami: { unreleased: { note: x, date: soon } }"), /YYYY-MM-DD/);
  assert.throws(() => yaml("tools:\n  nami: { links: [http://example.com] }"), /https URL/);
  assert.throws(() => yaml("tools:\n  nami: { links: [https://a.io/x, https://a.io/x] }"), /listed twice/);
});

test("unreleased work is read in full or shorthand form and kept beside the state", () => {
  const register = yaml(`
tools:
  nami:
    unreleased: { note: Release candidate, date: 2026-11-24 }
  ogmios:
    unreleased: Fork branch
`);
  assert.deepEqual(register.get("nami"), { unreleased: { note: "Release candidate", date: "2026-11-24" }, links: [] });
  assert.deepEqual(register.get("ogmios"), { unreleased: { note: "Fork branch" }, links: [] });
  const site = dijkstraSite();
  const ogmios = site.classification.tools.get("ogmios")!;
  const state = toolState({ ...site, tracking: register }, ogmios);
  assert.deepEqual(state.unreleased, { note: "Fork branch" });
  assert.equal(state.state, toolState({ ...site, tracking: new Map() }, ogmios).state, "it does not change the state");
  assert.equal(toolState({ ...site, tracking: new Map() }, ogmios).unreleased, undefined);
});

test("a ready mark is read in full or shorthand form and needs a note", () => {
  const register = yaml(`
tools:
  nami:
    ready: { note: Trusted fork, date: 2026-12-01 }
  ogmios:
    ready: Fork release
`);
  assert.deepEqual(register.get("nami"), { ready: { note: "Trusted fork", date: "2026-12-01" }, links: [] });
  assert.deepEqual(register.get("ogmios"), { ready: { note: "Fork release" }, links: [] });
  assert.throws(() => yaml("tools:\n  nami: { ready: { date: 2026-12-01 } }"), /note must be a nonempty string/);
});

test("GitHub links get a short label; other links keep their address", () => {
  assert.deepEqual(githubRef("https://github.com/o/r/pull/12"), { repo: "o/r", kind: "pull", number: 12 });
  assert.equal(linkLabel("https://github.com/o/r/issues/3"), "o/r#3");
  assert.equal(linkLabel("https://forum.cardano.org/t/x"), "forum.cardano.org/t/x");
});

test("sync reads issue and PR state, skips non-GitHub links and keeps the last state on a failed lookup", async () => {
  const register = yaml(`
tools:
  ogmios:
    links: [https://github.com/o/r/issues/1, https://github.com/o/r/pull/2, https://github.com/o/r/pull/3, https://github.com/o/r/issues/4, https://example.com/x]
`);
  const answers: Record<string, unknown> = {
    "repos/o/r": { fork: false },
    "repos/o/r/issues/1": { title: "Bug", state: "open" },
    "repos/o/r/issues/2": { title: "Fix", state: "closed", pull_request: { merged_at: "2026-10-01T00:00:00Z" } },
    "repos/o/r/issues/3": { title: "Abandoned", state: "closed", pull_request: { merged_at: null } },
  };
  const previous = parseTrackingState({ schemaVersion: 1, links: { "https://github.com/o/r/issues/4": { kind: "issue", title: "Old", state: "open", checked: "2026-10-01" } } });
  const { state, failures } = await syncTracking(register, previous, async (e) => { if (!answers[e]) throw new Error("HTTP 404"); return answers[e]; }, "2026-10-22");
  assert.deepEqual(Object.fromEntries(Object.entries(state.links).map(([u, l]) => [u.split("/r/")[1], `${l.kind} ${l.state} ${l.title}`])), {
    "issues/1": "issue open Bug", "pull/2": "pull merged Fix", "pull/3": "pull closed Abandoned", "issues/4": "issue open Old",
  });
  assert.deepEqual(failures, ["https://github.com/o/r/issues/4: HTTP 404"]);
  assert.deepEqual(parseTrackingState(state), state, "the written file parses back");
});

test("a dismissal replaces the computed state and keeps it alongside", () => {
  const site = dijkstraSite();
  const csl = site.classification.tools.get("cardano-serialization-lib-csl")!;
  const url = "https://github.com/Emurgo/cardano-serialization-lib/issues/1";
  const tracked = { ...site, tracking: new Map([["cardano-serialization-lib-csl", { dismissed: { reason: "Test" }, links: [{ url }] }]]), linkState: { [url]: { kind: "issue" as const, title: "T", state: "merged" as const, checked: "2026-10-22" } } };
  const state = toolState(tracked, csl);
  assert.equal(state.state, "dismissed");
  assert.equal(state.computed, "breaks");
  assert.equal(state.reason, "Test");
  assert.deepEqual(state.links, [{ url, label: "Emurgo/cardano-serialization-lib#1", info: tracked.linkState[url] }]);
  assert.equal(toolState(site, csl).state, "breaks", "without an entry the computed state stands");
});

test("work merged only in a fork is tracked against upstream, never as merged upstream", async () => {
  const compare = "https://github.com/up/r/compare/master...fk:r:master";
  assert.deepEqual(forkRef(compare), { upstream: "up/r", base: "master", fork: "fk/r", branch: "master" });
  assert.equal(linkLabel(compare), "fk/r@master");
  const register = yaml(`
tools:
  ogmios:
    links: [https://github.com/fk/r/pull/9, "${compare}"]
`);
  const answers = (ahead: number): Record<string, unknown> => ({
    "repos/fk/r": { fork: true, parent: { full_name: "up/r" } },
    "repos/fk/r/issues/9": { title: "Dijkstra", state: "closed", pull_request: { merged_at: "2026-11-06T00:00:00Z" } },
    "repos/up/r/compare/master...fk:r:master": { ahead_by: ahead, behind_by: 3 },
    "repos/fk/r/commits/master": { sha: "abc", commit: { committer: { date: "2026-11-06T14:41:39Z" } } },
  });
  const run = async (ahead: number) => (await syncTracking(register, { schemaVersion: 1, links: {} }, async (e) => answers(ahead)[e], "2026-11-10")).state;
  const pending = await run(29);
  assert.deepEqual(pending.links["https://github.com/fk/r/pull/9"], { kind: "pull", title: "Dijkstra", state: "merged", checked: "2026-11-10", forkOf: "up/r" });
  assert.deepEqual(pending.links[compare], { kind: "fork", title: "fk/r@master against up/r@master", state: "open", checked: "2026-11-10", forkOf: "up/r", ahead: 29, behind: 3, head: { sha: "abc", date: "2026-11-06" } });
  assert.deepEqual(parseTrackingState(pending), pending, "the written file parses back");
  assert.equal((await run(0)).links[compare].state, "merged", "nothing left to upstream");
});
