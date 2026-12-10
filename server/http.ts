import { createServer } from "node:http";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { makeServer } from "./register.js";
import { Store } from "./store.js";
import { databasePath } from "./runtime.js";
import { makeAuth } from "./auth.js";

const port = Number(process.env.PORT ?? 3473);
const hostname = process.env.LINKTRAIL_BIND ?? "127.0.0.1";
const auth = makeAuth(process.env);
if (!auth.required && hostname !== "127.0.0.1") throw new Error("A non-loopback listener requires authentication.");

const configuredHost = auth.host ?? process.env.LINKTRAIL_PUBLIC_HOST;
if (configuredHost && !auth.required) throw new Error("A public host requires authentication.");
const acceptedHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`, ...(configuredHost ? [configuredHost] : [])]);
const store = new Store(databasePath());
const handlers = new Map<string, ReturnType<typeof toNodeHandler>>();
function bad(res: import("node:http").ServerResponse, code: number, message: string) {
  res.writeHead(code, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }).end(message);
}
const web = createServer({ requestTimeout: 25_000, headersTimeout: 10_000 }, async (req, res) => {
  try {
    if (!acceptedHosts.has(req.headers.host ?? "")) return bad(res, 403, "Unrecognized MCP host");
    if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}` &&
        (!configuredHost || req.headers.origin !== `https://${configuredHost}`)) return bad(res, 403, "Unrecognized request origin");
    if (req.url === "/healthz") return bad(res, 200, "LinkTrail ready");
    if (req.method === "GET" && auth.protectedPath && req.url === auth.protectedPath) {
      res.writeHead(200, { "content-type": "application/json", "cache-control": "public, max-age=300" }).end(JSON.stringify(auth.protectedMetadata));
      return;
    }
    if (req.url !== "/mcp") return bad(res, 404, "Not found");
    const owner = await auth.owner(req.headers.authorization);
    if (!owner) {
      res.setHeader("www-authenticate", auth.challenge);
      return bad(res, 401, "Authentication required");
    }
    let handler = handlers.get(owner);
    if (!handler) {
      handler = toNodeHandler(createMcpHandler(() => makeServer(store, owner), { maxRequestBodySize: 96_000 }), { maxRequestBodySize: 96_000 });
      if (handlers.size >= 100) handlers.delete(handlers.keys().next().value!);
      handlers.set(owner, handler);
    }
    await handler(req, res);
  } catch (error) {
    console.error("LinkTrail HTTP failure:", error instanceof Error ? error.name : "UnknownError");
    if (!res.headersSent) bad(res, 500, "Server error");
    else res.end();
  }
});
web.listen(port, hostname, () => console.log(`LinkTrail MCP listening on http://${hostname}:${port}/mcp`));
