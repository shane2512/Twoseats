const assert = require("node:assert/strict");
const { openDatabase } = require("../.test-build/server/database.js");
const { Keypair } = require("@stellar/stellar-sdk");
const { WalletSessions } = require("../.test-build/server/auth.js");
const { checkedChallenge } = require("../.test-build/stellar/challenge.js");
(async () => {
  const db = await openDatabase({path:":memory:"});
  const auth = new WalletSessions(db, "https://example.test");
  const key = Keypair.random();
  const other = Keypair.random();
  const first = await auth.issue(key.publicKey(), 100);
  const check = (challenge, now=100) => checkedChallenge(challenge,"https://example.test",key.publicKey(),now);
  assert.equal(check(first).message,first.message);
  for(const message of [first.message+"\nextra",first.message.replace("example.test","other.test"),
    first.message.replace(key.publicKey(),other.publicKey()),first.message.replace("Test SDF","Other")]){
    assert.throws(()=>check({...first,message}),/Invalid/);
  }
  assert.throws(()=>check({...first,nonce:"invalid"}),/Invalid/);
  assert.throws(()=>check(first,first.expiry),/expired/);
  assert.throws(()=>check(first,first.expiry-331),/Invalid/);
  const signature = key.signMessage(first.message);
  await assert.rejects(() => auth.verify(other.publicKey(), first.nonce, signature, 101));
  const token = await auth.verify(key.publicKey(), first.nonce, signature, 101);
  const otherSite = new WalletSessions(db, "https://other-site.test");
  assert.equal(await otherSite.resolve(token,102),undefined);
  await otherSite.revoke(token);
  assert.equal(await auth.resolve(token, 102), key.publicKey());
  await assert.rejects(() => auth.verify(key.publicKey(), first.nonce, signature, 102));
  assert.equal(await auth.resolve(token, 3701), undefined);
  const second = await auth.issue(key.publicKey(), 100);
  await assert.rejects(() => auth.verify(key.publicKey(), second.nonce, key.signMessage(second.message), 400));
  const third = await auth.issue(key.publicKey(), 100);
  const attackerSignature = other.signMessage(third.message);
  await assert.rejects(() => auth.verify(key.publicKey(), third.nonce, attackerSignature, 101));
  await auth.revoke(token);
  assert.equal(await auth.resolve(token, 102), undefined);
  assert.throws(() => new WalletSessions(db, "http://example.test"));
  const limited = new WalletSessions(await openDatabase({path:":memory:"}), "https://example.test");
  for (let i = 0; i < 5; i++) await limited.issue(key.publicKey(), 100);
  await assert.rejects(() => limited.issue(key.publicKey(), 100), /Too many/);
  await assert.doesNotReject(() => limited.issue(key.publicKey(), 161));
  const challenge = await auth.issue(key.publicKey(), 500);
  const use = () => auth.verify(key.publicKey(), challenge.nonce, key.signMessage(challenge.message), 501);
  const attempts = await Promise.allSettled([use(), use()]);
  assert.equal(attempts.filter(a => a.status === "fulfilled").length, 1);
  await db.close();
})().catch(error=>{console.error(error);process.exitCode=1});
