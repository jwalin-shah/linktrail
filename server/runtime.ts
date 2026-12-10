import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

export const demoOwner = "local-demo";
export function databasePath() {
  const path = resolve(process.env.LINKTRAIL_DB ?? "data/linktrail.sqlite");
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  return path;
}
