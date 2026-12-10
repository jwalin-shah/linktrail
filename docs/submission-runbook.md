# LinkTrail hackathon submission

The Cerebral Valley deadline is **4 p.m. Pacific on December 10, 2026**. The entry includes a successful private Platform plugin draft upload and a one-minute screen recording at most 200 MB. Upload the draft in the intended Platform organization and project. Leave Directory review and the final hackathon submission for the owner's review. [Hackathon developer guide](https://built-for-chatgpt-dec-2026.openai.chatgpt.site/guide.md) · [Cerebral Valley form](https://cerebralvalley.ai/e/openai-built-for-chatgpt-sf-hackathon/hackathon/submit)

## Form details

| Field | Entry |
| --- | --- |
| Team name | LinkTrail, proposed |
| Registered team member shown in the form | Jwalin Shah. Confirm the complete roster before submission. |
| Project name | LinkTrail |
| Codex/ChatGPT thread IDs | [Copy-ready verified IDs](THREAD-IDS.md). Add the live demo ID after the native run. |
| Specialty selections | Best Plugin Extension once the native panel is verified. Best Use of MCP Spec is a secondary fit if the demo shows a specific call and safe retry behavior. |
| Upload and recording evidence | Attach the 54.625-second native recording and add the Platform draft ID after successful upload. |

## Private ChatGPT connection

Use the signed-in Business workspace's plugin menu. The official flow is **Plugins → + → Add custom MCP server → Tunnel → Create as a plugin**. Configure the connection's real authentication, install it from **Personal**, and run the prompt to open LinkTrail in a new conversation. For a tunnel, connect only a dedicated LinkTrail instance with isolated demo data. Associate the tunnel with both the intended Platform organization and ChatGPT workspace. Creating a tunnel requires Tunnels Read and Manage. Running or selecting it requires Read and Use. The local admin credential reference was present, but its backing environment variable was absent during the first check. Enter a restricted credential securely on the local host if required and share only the non-secret tunnel ID. [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) · [Connect to ChatGPT](https://developers.openai.com/plugins/deploy/connect-chatgpt)

### Start the registered LinkTrail tunnel

Confirm the LinkTrail row in [Platform Tunnels](https://platform.openai.com/settings/organization/tunnels) shows both **Business** and **Jwalin Shah’s Workspace**. Use a dedicated LinkTrail backend with seeded public demo data. The current isolated demo uses port `3484`.

Ask the owner to make a scoped credential available locally through a protected file or credential provider, and obtain only its reference. The restricted runtime key and the ChatGPT plugin operator need **Tunnels Read + Use** at the organization level. Reuse the existing tunnel. Set `LINKTRAIL_TUNNEL_KEY_REF` to the supplied reference and attach:

```sh
tunnel-client runtimes connect --alias linktrail \
  --tunnel-id tunnel_6b1af2d7362c8191b5d5db032de2b18a \
  --runtime-api-key "${LINKTRAIL_TUNNEL_KEY_REF}" \
  --mcp-server-url http://127.0.0.1:3484/mcp
tunnel-client runtimes status linktrail --json
```

Check the managed process, ready and healthy flags, and control-plane polling before creating the ChatGPT connection. In ChatGPT, select the Business workspace and create the private plugin using the matching server authentication. For the isolated demo backend, the loopback MCP service uses the seeded demo identity and relies on the restricted tunnel for access. Install via **Personal**, check the discovered tools in plugin details, and compare with a local MCP `tools/list`. Then run the native acceptance checks below.

### Native reader and tool acceptance

Start with the [native interview evaluation](native-evaluation.md) for one complete workflow and friction measurements.

| Check | Native pass evidence |
| --- | --- |
| Discover tools and open the reader | Native tool discovery shows the expected names and visibility. Open LinkTrail from a fresh thread and the global sidebar. Find a workspace and a saved source through composer mentions. |
| Read original diagrams and equations | Open an authorized public PDF inside the actual sandbox. Check original figures and equations, a long paper, zoom, text selection, and a narrow panel. Compare a sampled page against the same version at the publisher. For an HTML paper, confirm figure captions and original provenance. |
| Put a passage or figure into context | Select a passage, replace it with a second, then clear it. Attach a figure where supported. Confirm the draft is editable and explicit Send is required. Read the model response and compare its cited excerpt, page or section, figure reference, and version to the original. |
| Continue across chats | With reading progress enabled, navigate away, open a fresh chat, and return to the saved source, version, and position. Disable tracking and delete saved progress through the reader. |
| Confirm durable work | Follow the Robocurve link to RoboHarm, retrieve the previous XDOF evidence, save an explicitly untested hypothesis, and read back the same entry from a new chat. A canceled preview cannot create an entry. |
| Handle failures plainly | Test an unavailable document, an unsupported PDF or blocked worker, and an unavailable figure. Open the original fallback and verify that the reader explains what is available. |
| Capture evidence | Record the actual ChatGPT conversation ID and a screen recording under one minute and 200 MB. Record browser-harness, local MCP, hosted, and native results in their respective tracker rows. |

The official desktop authoring path can wrap a registered `plugin_asdk_app_…` connection in `.app.json` for local marketplace testing. The Platform upload uses the hosted HTTPS package below. [Local testing](https://developers.openai.com/plugins/build/plugins#create-and-test-a-plugin-locally-with-an-mcp-server) · [Portable draft constraints](https://developers.openai.com/plugins/deploy/submission#automatically-provide-submission-and-review-information)

## Build the private draft ZIP

From the LinkTrail project root, run the local template check and supply the verified deployment URL to package. The sample command uses a shell variable for the actual endpoint.

```sh
node scripts/package.mjs --check
node scripts/package.mjs --endpoint "${LINKTRAIL_MCP_URL}"
```

Only use the default anonymous MCP setting for an intentionally anonymous, isolated demo deployment. If the deployment uses OAuth, add `--auth-config PATH` with the public OpenAI MCP auth object. Keep credentials, user research, databases, the application source, and the recording out of the package. The script creates `../LinkTrail-Plugin-Draft.zip` with the root-level Codex manifest, one remote MCP connection, and the listing image. It checks the ZIP member list and integrity before writing the final file. Private development via Secure MCP Tunnel can verify ChatGPT interaction while the hosted HTTPS connection is still being prepared. [Official ZIP upload and authentication](https://developers.openai.com/plugins/deploy/submission)

At [Platform Plugins](https://platform.openai.com/plugins), select the intended organization and project and choose **Upload new or existing plugin**. The live dialog reached file selection. Complete any developer identity prompt through the owner and upload the reviewed ZIP. Confirm the plugin detail page shows a new draft with the intended package version. Check the server URL and connection state in **MCPs**. The initial browser check in the Business organization and `pluginhackathon` project showed the upload flow blocked by unverified developer identity. Finish verification from the intended account. Organization owners can submit, and other members need Apps Management Write. [Official upload flow](https://developers.openai.com/plugins/deploy/submission#1-upload-your-plugin-zip)

The package has slots for real public review metadata through `LINKTRAIL_DEVELOPER_NAME`, `LINKTRAIL_WEBSITE_URL`, `LINKTRAIL_SUPPORT_URL`, `LINKTRAIL_PRIVACY_URL`, and `LINKTRAIL_TERMS_URL`. Public Directory review would also require the domain verification and review setup shown by Platform. [Listing metadata](https://developers.openai.com/plugins/deploy/submission#listing-metadata)

## Package verification

| Check | Result |
| --- | --- |
| Codex-format template, metadata, three starter prompts, PNG and one configured server entry | PASS. `node scripts/package.mjs --check` |
| Missing, reserved-example and loopback endpoint rejection | PASS through the packaging CLI. |
| Exact ZIP structure and archive integrity | PASS with a throwaway archive in the scratch directory. The test endpoint exercised archive layout only. |
| Plugin Eval on the local manifest | FAIL. 53/100, three errors for absent website, privacy and terms URLs. One warning for the optional skills folder. Public-facing URLs were left unset pending real deployment. |
| Intended hosted HTTPS connectivity and hosted authorization | NOT TESTED. Requires the actual LinkTrail deployment. |
| Draft upload | FAIL. Platform blocked upload on developer verification during the account check. |
| Sites as a host for this server | NOT TESTED. Official Sites hosting requires the Site owner to publish the Site to create its plugin. Compatibility with this SQLite volume and custom MCP extensions has not been validated. [Sites hosting Help Center](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites) |

## Demo and judging copy

**LinkTrail** is an interactive research workspace inside ChatGPT. Read an original paper, ask about a passage without losing your place, and come back to what you learned in a new chat.

Use **Pick up where your research left off** as the tagline. Robotics interview preparation is the opening example. The core workflow can apply to other sources and research topics. The test suite also exercises unrelated wetlands research.

The exported **LinkTrail-Native-Demo.mp4** is 54.625 seconds and 2,236,835 bytes. It uses real Brave window footage from the [native research chat](https://chatgpt.com/c/6b1b22ce-39a0-83e8-98d0-0428942a9872) and [separate recovery chat](https://chatgpt.com/c/6b1b2484-eb84-83e8-ba1c-111023bfa66b), with captions and loading gaps cut. The raw window recordings were retained locally. The fullscreen Studio clip shows both result rows. The original PDF uses side-by-side so ChatGPT’s explanation stays visible.

| Time | On screen | Voiceover script |
| --- | --- | --- |
| 0–6 s | Robocurve role and research collection | “I was preparing for a robotics interview and kept losing my place across articles, papers, and chats.” |
| 6–21 s | ACT’s original figure, selected passage, and **Explain this** | “LinkTrail opens the original paper beside ChatGPT. I highlight a passage, click Explain this once, and stay on the same page.” |
| 21–26 s | Brief with ACT, RoboHarm, and Ember-0 anchors | “Saved evidence turns that explanation into a question about grasp verification.” |
| 26–38 s | Fullscreen Studio comparison | “If a robot drops the cup, what happens next? In this synthetic example, verification cuts uncorrected actions from five to zero.” |
| 38–46 s | Source-backed Interview Prep and direct save | “That gives me a real interview question. I can save my answer alongside the source.” |
| 46–55 s | Separate fresh chat and return to ACT page 3 | “A new conversation recovers the brief, my next question, and the exact page. That’s LinkTrail.” |

| Rubric | Visible proof |
| --- | --- |
| User value | One interview question grows out of real research and survives the chat that produced it. |
| Use of plugins | The native reader sends selected context to ChatGPT, and the original PDF stays visible. |
| Technical execution | A saved brief restores the exact question and three versioned source anchors. The test suite covers rejected evidence, canceled reviews, known ownership boundaries and fallbacks. Codex helped implement, test, and verify the integration. |
| Live demo and originality | An original paper becomes an interactive explanation and a reusable, evidence-linked research record. |

Show the core workflow. Use the prepared Rhoda and Robocurve inventories for judge questions about generalization. Platform draft acceptance and the form receipt are separate submission gates.
