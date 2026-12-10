import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { makeServer } from "./register.js";
import { databasePath, demoOwner } from "./runtime.js";
import { Store } from "./store.js";

const store = new Store(databasePath());
serveStdio(() => makeServer(store, demoOwner));
