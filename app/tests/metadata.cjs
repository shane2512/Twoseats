const assert = require("node:assert/strict");
const { eventMetadata, communityMetadata, metadataHash } = require("../.test-build/metadata.js");
(async () => {
  const event = eventMetadata({ title: "  Cafe\u0301 ", description: "Meet", opensAt: "100", expiresAt: "200" });
  assert.equal(event.title, "Caf\u00e9");
  assert.equal(Buffer.from(await metadataHash(event)).length, 32);
  assert.deepEqual(await metadataHash(event), await metadataHash(eventMetadata({ title: "Caf\u00e9", description: "Meet", opensAt: "100", expiresAt: "200" })));
  assert.throws(() => eventMetadata({ title: "x", description: "y", opensAt: "200", expiresAt: "100" }));
  assert.throws(() => eventMetadata({ title: "x", description: "y", opensAt: "01", expiresAt: "100" }));
  assert.throws(() => communityMetadata({ name: "x\0y", description: "z" }));
  assert.throws(() => communityMetadata({ name: "a".repeat(81), description: "z" }));
  const community = communityMetadata({ name: "AlphaCoders", description: "" });
  assert.deepEqual(community, {version:1, kind:"community", name:"AlphaCoders", description:""});
  assert.equal((await metadataHash(community)).length,32);
  assert.throws(() => communityMetadata({ name: " ", description: "" }));
  assert.throws(() => communityMetadata({ name: "A", description: "a\0b" }));
  assert.throws(() => communityMetadata({ name: "A", description: "x".repeat(501) }));
  assert.throws(() => eventMetadata({ ...event, description: "" }));
})().catch(error => { console.error(error); process.exitCode = 1; });
