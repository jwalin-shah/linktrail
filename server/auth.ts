import { createHash, timingSafeEqual } from "node:crypto";
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { z } from "zod";
import { demoOwner } from "./runtime.js";

const https = z.url({ protocol: /^https$/ }).refine((value) => {
  const url = new URL(value);
  return !url.username && !url.password && !url.hash && !url.search;
}, "Use a credential-free HTTPS URL.");
const oauthConfig = z.object({
  issuer: https,
  jwksUrl: https,
  resource: https,
  scope: z.string().regex(/^[a-zA-Z0-9:_-]{1,80}$/).default("linktrail"),
  algorithms: z.array(z.enum(["RS256", "RS384", "RS512", "ES256", "ES384", "EdDSA"])).min(1).default(["RS256"]),
});

export function makeAuth(env: NodeJS.ProcessEnv, resolveKeys?: JWTVerifyGetKey) {
  const keys = Object.entries(z.record(z.string().min(32), z.string().trim().min(1).max(140)).parse(
    JSON.parse(env.LINKTRAIL_BEARER_OWNERS ?? "{}"),
  ));
  const oauth = env.LINKTRAIL_OAUTH ? oauthConfig.parse(JSON.parse(env.LINKTRAIL_OAUTH)) : undefined;
  if (keys.length && oauth) throw new Error("Choose bearer-key or OAuth mode.");
  if (new Set(keys.map(([, owner]) => owner)).size !== keys.length) throw new Error("Each configured bearer key needs a distinct owner.");
  const jwks = oauth ? resolveKeys ?? createRemoteJWKSet(new URL(oauth.jwksUrl), { timeoutDuration: 3000 }) : undefined;
  const protectedPath = oauth ? `/.well-known/oauth-protected-resource${new URL(oauth.resource).pathname}` : undefined;
  return {
    required: keys.length > 0 || Boolean(oauth),
    host: oauth ? new URL(oauth.resource).host : undefined,
    protectedPath,
    protectedMetadata: oauth ? {
      resource: oauth.resource, authorization_servers: [oauth.issuer], scopes_supported: [oauth.scope], bearer_methods_supported: ["header"],
    } : undefined,
    challenge: oauth
      ? `Bearer resource_metadata="${new URL(protectedPath!, oauth.resource).href}", scope="${oauth.scope}"`
      : "Bearer",
    async owner(authorization?: string): Promise<string | undefined> {
      if (!keys.length && !oauth) return demoOwner;
      if (!authorization?.startsWith("Bearer ")) return;
      const supplied = authorization.slice(7);
      if (oauth && jwks) {
        try {
          const { payload } = await jwtVerify(supplied, jwks, {
            issuer: oauth.issuer, audience: oauth.resource, algorithms: oauth.algorithms,
            requiredClaims: ["sub", "exp", "iat"],
          });
          if (typeof payload.scope !== "string" || !payload.scope.split(/\s+/).includes(oauth.scope)) return;
          return `oauth:${createHash("sha256").update(JSON.stringify([payload.iss, payload.sub])).digest("hex")}`;
        } catch { return; }
      }
      const actual = Buffer.from(supplied);
      return keys.find(([key]) => {
        const expected = Buffer.from(key);
        return expected.length === actual.length && timingSafeEqual(expected, actual);
      })?.[1];
    },
  };
}
