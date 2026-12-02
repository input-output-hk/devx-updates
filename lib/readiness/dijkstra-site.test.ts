import { test } from "node:test";
import assert from "node:assert/strict";
import { citationUrl, dependencyTarget, devnetResults, dijkstraSite, toolLeads, toolState, toolStates, waitingLinks } from "./dijkstra-site";
import { hardforkStateLabel } from "./hardfork-states";

test("a channel's via names the catalog tool it reaches", () => {
  assert.equal(dependencyTarget("service:blockfrost"), "blockfrost");
  assert.equal(dependencyTarget("pallas@1.4.0"), "pallas");
  for (const via of ["service:node-socket", "service:submit-api", "dependency:cardano-ledger", "dependency:ouroboros-consensus", "cardano-api@11.8.0.0"])
    assert.equal(dependencyTarget(via), "cardano-node", via);
  assert.equal(dependencyTarget("ouroboros-network-js"), "ouroboros-network-js", "a catalog tool with a node-like name stays itself");
});

test("the site view loads every committed Dijkstra register and links to pinned lines", () => {
  const site = dijkstraSite();
  assert.equal(site.classification.tools.size, 268);
  const confirmed = new Set(site.leads.leads.filter((l) => l.decision === "confirmed").map((l) => l.tool));
  for (const tool of confirmed) assert.ok(site.classification.tools.has(tool), `${tool} is a classified tool`);
  for (const c of site.unlocks.components) for (const u of c.unlocks) assert.ok(site.classification.tools.has(u.tool), `${u.tool} links to a tool page`);
  const lace = toolLeads(site, "lace").map((l) => l.decision);
  assert.ok(lace.includes("confirmed") && lace.lastIndexOf("confirmed") < lace.indexOf("not-reached"), "confirmed decisions come first");
  assert.match(citationUrl(site.changes.changes[0].citations[0]), /^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[0-9a-f]{40}\/.+#L\d+$/);
  assert.deepEqual([...new Set(devnetResults(site, "txtop").map((r) => r.result.kind))], ["tool"], "tool pages show their devnet results");
  assert.ok(devnetResults(site, "gouroboros").some((r) => r.result.outcome === "fail"), "components show failing devnet results too");
});

test("each tool touching a changed surface gets one hardfork state, most reached first", () => {
  const site = dijkstraSite();
  const states = toolStates(site);
  const by = new Map(states.map((s) => [s.tool, s]));
  assert.equal(states[0].tool, "cardano-node", "tools on the node socket, submit API or node libraries depend on the node");
  assert.ok(by.get("cardano-node")!.dependents.length > by.get("blockfrost")!.dependents.length);
  for (let i = 1; i < states.length; i++) assert.ok(states[i - 1].reachedBy.length >= states[i].reachedBy.length, "ranked by everything that reaches it");
  for (const s of states) {
    assert.ok(s.dependents.every((d) => s.reachedBy.includes(d)), `${s.tool}: direct dependents are reached`);
    assert.ok(!s.reachedBy.includes(s.tool), `${s.tool} does not reach itself`);
  }
  const node = by.get("cardano-node")!;
  assert.ok(node.reachedBy.includes("meshjs-mesh-sdk") && !node.dependents.includes("meshjs-mesh-sdk"), "reached through the tools it uses");
  assert.equal(by.get("cardano-serialization-lib-csl")?.state, "breaks", "a confirmed own gap breaks");
  assert.equal(by.get("blockfrost")?.state, "dismissed", "Blockfrost is winding down");
  assert.deepEqual(states.filter((s) => s.state === "target-component").map((s) => s.tool).sort(),
    ["cardano-cli", "cardano-node", "cardano-submit-api", "cardano-testnet"], "only the four reference components receive the target label");
  assert.equal(by.get("plutus-plutus-core")?.state, "ready", "released support with nothing open is ready");
  assert.match(by.get("whisky")!.reason, /must move off blockfrost, maestro/, "a deprecated provider is moved off, not waited on");
  assert.doesNotMatch(by.get("whisky")!.reason, /blocked by [^;]*maestro/);
  const whisky = by.get("whisky")!;
  assert.ok(whisky.tags.some((t) => t.label === "Move off maestro") && !whisky.blockedBy.some((b) => b.id.includes("maestro")), "a deprecated provider is a tag, not a blocker");
  assert.ok(whisky.tags.some((t) => t.label === "Move off blockfrost") && !whisky.blockedBy.some((b) => b.id.includes("blockfrost")), "so is a provider that is winding down");
  for (const s of states.filter((s) => s.state === "breaks")) assert.ok(s.blockedBy.length || s.tags.length, `${s.tool}: a break says why in chips`);
  assert.ok(by.get("oura")!.blockedBy.some((b) => b.id === "pallas" && b.href === "/map/readiness/pallas"), "blockers link to their page");
  for (const s of states.filter((s) => s.state === "unverified")) assert.ok(!site.unlocks.blockers.find((b) => b.tool === s.tool)?.blockers.length, `${s.tool} has no confirmed blocker`);
  const pick = (list: typeof states, ids: string[]) => list.map((s) => s.tool).filter((t) => ids.includes(t));
  assert.deepEqual(pick(states, ["amaru", "mithril", "pallas"]), ["pallas", "mithril", "amaru"], "equal reach falls back to direct dependents");
  assert.deepEqual(pick(states, ["blaze", "plutarch"]), ["blaze", "plutarch"], "equal counts fall back to the id");
  assert.deepEqual(pick(toolStates(site, (id) => (id === "plutarch" ? 1 : 0)), ["blaze", "plutarch"]), ["plutarch", "blaze"], "the weight breaks ties");
});

test("a confirmed reach into a component without a verdict waits on it; only not-reached clears the wait", () => {
  const site = dijkstraSite();
  // iris reads Ogmios chain sync (confirmed); Ogmios's transaction encoding is in progress in the IntersectMBO fork.
  const iris = toolState(site, site.classification.tools.get("iris")!);
  assert.equal(iris.state, "unverified");
  assert.match(iris.reason, /Waits on a verdict for ogmios/, "confirmed but not yet a gap: waiting, not cleared");
  const ogmios = waitingLinks(site).find((w) => w.via === "ogmios" && !w.unread)!;
  assert.ok(ogmios.tools.some((t) => t.tool === "iris" && t.surfaces.includes("transaction-encoding")));
  // A not-reached decision on the same kind of channel clears it.
  const cleared = structuredClone(site);
  for (const l of cleared.leads.leads) if (l.tool === "iris" && l.via === "ogmios") l.decision = "not-reached";
  assert.ok(!waitingLinks(cleared, "iris").some((w) => w.via === "ogmios"));
});

test("target membership does not assert a capability pass or hide a failure", () => {
  const site = structuredClone(dijkstraSite());
  const node = site.classification.tools.get("cardano-node")!;
  site.devnet.checks = [];
  assert.equal(toolState(site, node).state, "target-component", "membership does not require or imply a test pass");
  assert.deepEqual(devnetResults(site, node.id), [], "membership does not fabricate results");
  site.devnet.checks.push({
    id: "node-capability", title: "Node capability", summary: "A failing capability remains visible", observed: [], recipe: [],
    results: [{ kind: "tool", id: node.id, version: "11.2.0", outcome: "fail" }],
  });
  const failed = toolState(site, node);
  assert.equal(failed.state, "target-component");
  assert.ok(failed.tags.some((t) => t.label === "Failed on devnet"));
  assert.equal(devnetResults(site, node.id)[0].result.outcome, "fail");
  assert.ok(failed.tags.some((t) => t.label === "Prerelease"));
  site.changes.target.release = { prerelease: false };
  assert.ok(!toolState(site, node).tags.some((t) => t.label === "Prerelease"), "prerelease is read from release metadata");
  assert.equal(hardforkStateLabel("target-component", "11.2.0"), "Target component · 11.2.0");
  assert.equal(hardforkStateLabel("target-component", "11.3.0"), "Target component · 11.3.0", "the release label is not hardcoded");
  assert.equal(hardforkStateLabel("ready", "11.2.0"), "Ready for HF");
});
