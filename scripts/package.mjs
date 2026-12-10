import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { isIP } from "node:net";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const project = fileURLToPath(new URL("../", import.meta.url));
const manifestPath = ".codex-plugin/plugin.json";
const connectionPath = ".mcp.json";
const iconPath = "assets/linktrail-icon.png";
const archiveFiles = [manifestPath, connectionPath, iconPath];

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

async function readJson(path) {
  return JSON.parse(await readFile(path, "utf8"));
}

async function writeJson(path, value) {
  await writeFile(path, JSON.stringify(value, null, 2) + "\n");
}

function httpsAddress(value, label) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(label + " must be an HTTPS URL.");
  }
  const hostname = url.hostname.toLowerCase();
  requireValue(
    url.protocol === "https:" && !url.username && !url.password && !url.hash && !url.search,
    label + " must use HTTPS without embedded credentials, fragments, or query parameters.",
  );
  requireValue(
    hostname.includes(".") && !isIP(hostname) &&
      !/^(?:[^.]+\.)*(?:localhost|internal|local|test|invalid|example|onion)\.?$/.test(hostname) &&
      !/^(?:[^.]+\.)*example\.(?:com|net|org)\.?$/.test(hostname),
    label + " must identify a real hosted DNS endpoint.",
  );
  return url.toString();
}

function validateManifest(manifest, icon) {
  requireValue(manifest.name === "linktrail", "Expected the LinkTrail manifest.");
  requireValue(/^\d+\.\d+\.\d+$/.test(manifest.version), "Version must be x.y.z.");
  requireValue(manifest.description && manifest.author?.name, "Missing plugin identity.");
  requireValue(manifest.mcpServers === "./.mcp.json" && !manifest.apps && !manifest.hooks,
    "Draft config must use the included .mcp.json for one server.");
  const listing = manifest.interface;
  for (const [field, max] of Object.entries({
    displayName: 30, shortDescription: 30, longDescription: 4000, developerName: 80, category: 120,
  })) {
    requireValue(typeof listing[field] === "string" && listing[field].length > 0 &&
      listing[field].length <= max, "Invalid listing field " + field + ".");
  }
  requireValue(Array.isArray(listing.capabilities) && listing.capabilities.length <= 20 &&
    listing.capabilities.every((label) => typeof label === "string" && label.length <= 120),
  "Invalid listing capabilities.");
  const prompts = listing.defaultPrompt;
  requireValue(Array.isArray(prompts) && prompts.length > 0 && prompts.length <= 3 &&
    new Set(prompts).size === prompts.length &&
    prompts.every((prompt) => typeof prompt === "string" && prompt.length <= 128 && !prompt.includes("@")),
  "Expected one to three unique starter prompts of at most 128 characters.");
  requireValue(listing.composerIcon === "./" + iconPath && listing.logo === "./" + iconPath,
    "Required listing and composer icons must reference the included image.");
  const width = icon.readUInt32BE(16);
  requireValue(icon.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
    width === icon.readUInt32BE(20) && width >= 48 && width <= 4096 && icon.length <= 5 * 1024 ** 2,
  "Expected a square PNG between 48 and 4096 pixels and at most 5 MiB.");
}

function validateAuth(auth) {
  requireValue(auth && typeof auth === "object" && !Array.isArray(auth), "Missing MCP authentication settings.");
  if (auth.type === "none") {
    requireValue(Object.keys(auth).length === 1, "Remove extra fields from none authentication.");
    return auth;
  }
  requireValue(auth.type === "oauth", "Draft packaging supports none or OAuth authentication.");
  for (const key of Object.keys(auth)) {
    requireValue(["type", "authorizationUrl", "tokenUrl", "registrationUrl", "scopes", "client"].includes(key),
      "Unexpected OAuth configuration key " + key + ".");
  }
  httpsAddress(auth.authorizationUrl, "OAuth authorization URL");
  httpsAddress(auth.tokenUrl, "OAuth token URL");
  if (auth.registrationUrl !== undefined) httpsAddress(auth.registrationUrl, "OAuth registration URL");
  requireValue(!auth.scopes || (Array.isArray(auth.scopes) &&
    auth.scopes.every((scope) => typeof scope === "string")), "OAuth scopes must be strings.");
  const client = auth.client;
  requireValue(client && typeof client === "object" && !Array.isArray(client), "Missing OAuth client configuration.");
  requireValue(Object.keys(client).every((key) => ["mode", "clientId", "tokenEndpointAuthMethod"].includes(key)),
    "OAuth client configuration must contain public settings only.");
  requireValue(["dcr", "provided"].includes(client.mode), "Use dcr or provided for the OAuth client mode.");
  if (client.mode === "dcr") requireValue(auth.registrationUrl, "Dynamic OAuth registration needs a registration URL.");
  if (client.mode === "provided") {
    requireValue(typeof client.clientId === "string" && client.clientId.trim(), "Provided OAuth client needs a client ID.");
  }
  return auth;
}

async function packagePlugin() {
  const { values } = parseArgs({
    options: {
      check: { type: "boolean" },
      endpoint: { type: "string" },
      output: { type: "string" },
      "auth-config": { type: "string" },
    },
  });
  const source = resolve(project, "plugin");
  const manifest = await readJson(resolve(source, manifestPath));
  const connection = await readJson(resolve(source, connectionPath));
  const icon = await readFile(resolve(source, iconPath));
  validateManifest(manifest, icon);
  const server = connection.mcpServers?.linktrail;
  requireValue(server && Object.keys(connection.mcpServers).length === 1 &&
    Object.keys(server).every((key) => key === "extensions"),
  "Template must declare exactly one MCP server and no credentials.");

  for (const [field, env] of Object.entries({
    websiteURL: "LINKTRAIL_WEBSITE_URL",
    supportURL: "LINKTRAIL_SUPPORT_URL",
    privacyPolicyURL: "LINKTRAIL_PRIVACY_URL",
    termsOfServiceURL: "LINKTRAIL_TERMS_URL",
  })) {
    if (process.env[env]) manifest.interface[field] = httpsAddress(process.env[env], field);
  }
  if (process.env.LINKTRAIL_DEVELOPER_NAME) {
    manifest.interface.developerName = process.env.LINKTRAIL_DEVELOPER_NAME;
    manifest.author.name = process.env.LINKTRAIL_DEVELOPER_NAME;
  }
  validateManifest(manifest, icon);
  const auth = values["auth-config"]
    ? await readJson(resolve(values["auth-config"]))
    : server.extensions["com.openai"].auth;
  server.extensions["com.openai"].auth = validateAuth(auth);

  if (values.endpoint) server.url = httpsAddress(values.endpoint, "MCP endpoint");
  if (values.check) {
    console.log("PASS manifest metadata, PNG, one MCP server, authentication shape, and packaging allowlist.");
    console.log(server.url ? "PASS HTTPS endpoint syntax. Reachability requires a connection test."
      : "Endpoint remains unconfigured. No draft ZIP was written.");
    return;
  }
  requireValue(server.url, "Pass --endpoint with the real HTTPS MCP endpoint before making the draft ZIP.");

  const destination = resolve(values.output || resolve(project, "../LinkTrail-Plugin-Draft.zip"));
  requireValue(destination.endsWith(".zip"), "Output must end in .zip.");
  const outputDir = dirname(destination);
  await mkdir(outputDir, { recursive: true });
  const stage = await mkdtemp(resolve(outputDir, ".linktrail-package-"));
  try {
    const packageRoot = resolve(stage, "linktrail");
    for (const item of archiveFiles) await mkdir(dirname(resolve(packageRoot, item)), { recursive: true });
    await writeJson(resolve(packageRoot, manifestPath), manifest);
    await writeJson(resolve(packageRoot, connectionPath), connection);
    await writeFile(resolve(packageRoot, iconPath), icon);

    const zipPath = resolve(stage, "plugin.zip");
    execFileSync("zip", ["-qX", zipPath, ...archiveFiles], { cwd: packageRoot });
    execFileSync("unzip", ["-tqq", zipPath]);
    const archived = execFileSync("unzip", ["-Z1", zipPath], { encoding: "utf8" }).trim().split("\n");
    requireValue(JSON.stringify(archived.sort()) === JSON.stringify([...archiveFiles].sort()),
      "Draft ZIP contents did not match the package allowlist.");
    await rename(zipPath, destination);
    console.log("Wrote " + relative(process.cwd(), destination));
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

packagePlugin().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
