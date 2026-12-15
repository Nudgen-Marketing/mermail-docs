import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const readProjectFile = (path) =>
  readFile(new URL(path, `file://${projectRoot}`), "utf8");

const docs = JSON.parse(await readProjectFile("docs.json"));
const documentationTab = docs.navigation.tabs.find(
  ({ tab }) => tab === "Documentation",
);

assert.ok(documentationTab, "Documentation tab must exist");

const groupNames = documentationTab.groups.map(({ group }) => group);
const legalIndex = groupNames.indexOf("Legal");
const resourcesIndex = groupNames.indexOf("Resources");

assert.notEqual(legalIndex, -1, "Documentation must include a Legal group");
assert.notEqual(resourcesIndex, -1, "Documentation must include a Resources group");
assert.equal(
  legalIndex + 1,
  resourcesIndex,
  "Legal must appear immediately before Resources",
);

const legal = documentationTab.groups[legalIndex];
assert.deepEqual(
  legal.pages,
  ["legal/terms-of-service", "legal/privacy-policy"],
  "Legal pages must match the requested order",
);

const pageContracts = [
  {
    path: "legal/terms-of-service.mdx",
    sectionCount: 21,
    expected: [
      'title: "Terms of Service"',
      'description: "',
      'icon: "file-check"',
      "noindex: true",
      "**Last updated:** December 16, 2026",
      "**Contracting party:** Nudgen LLC",
      "## 1. Agreement to these Terms",
      "## 21. Contact information",
      "even if the service accepts x402",
      "bridge or swap funds for a purpose unrelated to an x402 service payment",
      "[Privacy Policy](/legal/privacy-policy)",
      "[controlling Terms of Service](https://mermail.app/terms)",
    ],
  },
  {
    path: "legal/privacy-policy.mdx",
    sectionCount: 19,
    expected: [
      'title: "Privacy Policy"',
      'description: "',
      'icon: "shield-check"',
      "noindex: true",
      "**Last updated:** December 16, 2026",
      "**Company:** Nudgen LLC",
      "## 1. Scope",
      "## 19. Contact us",
      "wallet addresses",
      "wallet provider",
      "bridge and swap providers",
      "quotes and transaction details",
      "public blockchain",
      "[Terms of Service](/legal/terms-of-service)",
      "[controlling Privacy Policy](https://mermail.app/privacy)",
    ],
  },
];

for (const { path, sectionCount, expected } of pageContracts) {
  const page = await readProjectFile(path);

  for (const value of [
    ...expected,
    "Agent Wallet",
    "Only AI agents you authorize",
    "only to pay for services through the x402 protocol",
    "bridge your own funds",
    "swap them for the required asset",
    "solely to prepare for an x402 service payment",
    "trading or investment",
    "unrelated transfers",
  ]) {
    assert.ok(page.includes(value), `${path} must include ${value}`);
  }

  assert.ok(
    !page.includes("Mermail LLC"),
    `${path} must use the current legal entity`,
  );
  assert.equal(
    page.match(/^## \d+\./gm)?.length,
    sectionCount,
    `${path} must include every policy section`,
  );
}

const wallet = (await readProjectFile("agent-wallet/overview.mdx")).replace(/\s+/g, " ");
assert.match(wallet, /bridge your own funds/i);
assert.match(wallet, /swap them for the asset/i);
assert.match(wallet, /only to prepare for an x402 service payment/i);
assert.match(wallet, /trading, investing, and unrelated transfers are prohibited/i);
assert.doesNotMatch(wallet, /token swaps, bridging, and standalone transfers are prohibited/i);


for (const { path } of pageContracts) {
  const body = (await readProjectFile(path)).replaceAll("&#36;", "$");
  assert.ok(body.includes("$MER") && body.includes("separate"), path);
}
assert.ok(documentationTab.groups.some(group => group.pages.includes("resources/whitepaper")));
assert.ok(!docs.redirects.some(({ source }) => source === "/resources/mer"),
  "The former whitepaper URL must stay retired");
assert.ok(!documentationTab.groups.some(group => group.pages.includes("resources/mer")));
const mer = (await readProjectFile("resources/whitepaper.mdx")).replaceAll("&#36;", "$");
assert.match(mer, /^title: "Whitepaper"$/m);
assert.ok(!mer.includes("No $MER program is open"));
assert.ok(!mer.includes("allocation checker or claim process"));
assert.ok(!mer.includes("raw.githubusercontent.com"));
const pdf = mer.match(/<iframe\s+[^>]*src="(https:\/\/cdn\.jsdelivr\.net\/gh\/Nudgen-Marketing\/mermail-docs@[a-f0-9]{40}\/mer\/MER-whitepaper\.pdf)#/);
assert.ok(pdf, "Embed the published PDF from a specific docs revision");
assert.ok(mer.includes('title="Mermail $MER whitepaper"'));
assert.ok(mer.includes('](' + pdf[1] + ')'), "Provide a direct link to the same PDF");
assert.ok((await readProjectFile("mer/MER-whitepaper.pdf")).startsWith("%PDF-"));

for (const page of [mer, (await readProjectFile("legal/terms-of-service.mdx")).replaceAll("&#36;", "$")]) {
  assert.ok(page.includes("Holding $MER alone does not qualify you"));
  for (const rule of [
    "In Canada, the United States and its territories, $MER airdrops, cashback and grants are unavailable.",
    "$MER checkout and holder-only features remain closed. Each feature requires separate approval in each market before launch.",
    "In Vietnam, mainland China, the United Kingdom and the European Economic Area, all five programs are unavailable.",
    "The exclusion from airdrops, cashback and grants applies worldwide",
    "tax and permanent residents",
    "in the U.S., Canada or mainland China. It also applies to entities formed or based there.",
    "A location outside the restricted list is not automatically approved.",
  ]) {
    assert.ok(page.includes(rule), rule);
  }
}

const privacy = (await readProjectFile("legal/privacy-policy.mdx")).replaceAll("&#36;", "$");
for (const page of [privacy, mer]) {
  assert.ok(page.includes("Before checking eligibility"));
  assert.ok(page.includes("does not authorize $MER enrollment"));
}
assert.ok(privacy.includes("where you live and participate"));
assert.ok(privacy.includes("citizenship, nationality, tax or permanent residence"));
for (const { path } of pageContracts) {
  const source = await readProjectFile(path);
  assert.ok(source.includes("### &#36;MER"));
  assert.ok(source.includes("](/resources/whitepaper#who-could-participate)"));
  assert.ok(!source.includes("$MER"), "Escape the dollar sign in MDX body text");
}

console.log("Legal pages contract passed.");
