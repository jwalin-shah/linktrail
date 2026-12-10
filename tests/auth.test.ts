import assert from "node:assert/strict";
import { test } from "node:test";
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { makeAuth } from "../server/auth.js";

test("ownership uses only authenticated principals", async () => {
  const alice = "a".repeat(32);
  const bob = "b".repeat(32);
  const env = { LINKTRAIL_BEARER_OWNERS: JSON.stringify({ [alice]: "alice", [bob]: "bob" }) };
  const auth = makeAuth(env);
  assert.equal(await auth.owner(`Bearer ${alice}`), "alice");
  assert.equal(await auth.owner(`Bearer ${bob}`), "bob");
  assert.equal(await auth.owner(), undefined);
  assert.equal(await auth.owner("Bearer invalid"), undefined);
});

test("OAuth JWTs are scoped to the issuer, resource, and token subject", async () => {
  const issuer = "https://identity.linktrail.example";
  const resource = "https://linktrail.example/mcp";
  const { privateKey, publicKey } = await generateKeyPair("ES256");
  const auth = makeAuth({
    LINKTRAIL_OAUTH: JSON.stringify({ issuer, resource, jwksUrl: `${issuer}/jwks`, algorithms: ["ES256"] }),
  }, createLocalJWKSet({ keys: [await exportJWK(publicKey)] }));
  const signed = (subject: string, audience = resource, scope = "linktrail", audIssuer = issuer, expiry = "10m") =>
    new SignJWT({ scope }).setProtectedHeader({ alg: "ES256" }).setIssuedAt()
      .setExpirationTime(expiry).setIssuer(audIssuer).setAudience(audience).setSubject(subject).sign(privateKey);
  const alice = await auth.owner(`Bearer ${await signed("alice")}`);
  assert.match(alice ?? "", /^oauth:[a-f0-9]{64}$/);
  assert.notEqual(await auth.owner(`Bearer ${await signed("bob")}`), alice);
  assert.equal(await auth.owner(`Bearer ${await signed("alice", `${resource}-wrong`)}`), undefined);
  assert.equal(await auth.owner(`Bearer ${await signed("alice", resource, "read-only")}`), undefined);
  assert.equal(await auth.owner(`Bearer ${await signed("alice", resource, "linktrail", "https://untrusted.example")}`), undefined);
  assert.equal(await auth.owner(`Bearer ${await signed("alice", resource, "linktrail", issuer, "-1m")}`), undefined);
  assert.equal(auth.protectedPath, "/.well-known/oauth-protected-resource/mcp");
  assert.equal(auth.protectedMetadata?.resource, resource);
});
