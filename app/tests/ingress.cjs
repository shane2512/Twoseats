const assert=require("node:assert/strict");
const {identity,forwarded}=require("../.test-build/server/ingress.js");
const origin="https://venue.test", payload='{"a":1}';
process.env.TWOSEATS_INGRESS_SECRET=require("node:crypto").randomBytes(32).toString("hex");
const client=(ip,spoof="1.2.3.4")=>new Headers(forwarded(new Headers({origin,"x-forwarded-for":spoof,
  "x-two-client":spoof,"x-vercel-forwarded-for":ip}),"challenge",payload,10000));
const read=h=>identity(h,"challenge",payload,origin,10000);
const a=client("203.0.113.2");
assert.equal(read(a),read(client("203.0.113.2","changed")));
assert.notEqual(read(a),read(client("203.0.113.3")));
assert.equal(read(client("2001:db8::4")),read(client("2001:db8:0:0:0:0:0:6")));
assert.throws(()=>client("1.1.1.1, 2.2.2.2"));
assert.throws(()=>read(new Headers({"x-vercel-forwarded-for":"203.0.113.2"})));
assert.throws(()=>identity(a,"verify",payload,origin,10000));
assert.throws(()=>identity(a,"challenge",payload,origin,41000));
assert.throws(()=>identity(a,"challenge","{}",origin,10000));
assert.throws(()=>identity(a,"challenge",payload,"https://elsewhere.test",10000));
a.set("x-two-client","a".repeat(64));
assert.throws(()=>read(a));
assert.equal(identity(a,"challenge",payload,"http://127.0.0.1:3000"),"loopback");
console.log("Ingress origin, age, body, IP group and untrusted direct request passed");

(async()=>{
 process.env.TWOSEATS_BACKEND_URL="https://example.onrender.com";
 delete process.env.TWOSEATS_ORIGIN;
 const {default:config}=await import("../next.config.mjs");
 const {match}=require("next/dist/compiled/path-to-regexp");
 const [proxy]=(await config.rewrites()).beforeFiles;
 const forwards=match(proxy.source);
 assert(!forwards("/api/session/challenge"));
 assert(!forwards("/api/session/verify"));
 assert(forwards("/api/session"));
 assert(forwards("/api/events/abc/matches"));
 assert.equal(config.poweredByHeader,false);
 const rules=await config.headers();
 assert(rules[0].headers.some(h=>h.key==="Content-Security-Policy" && h.value.includes("frame-ancestors 'none'")));
})();
