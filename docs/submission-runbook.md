# LinkTrail hackathon submission

The Cerebral Valley deadline is **4 p.m. Pacific on December 10, 2026**. The live Cerebral Valley form requires a successful Platform draft ZIP upload and a one-minute screen recording up to 200 MB. It describes a simple recording with voiceover as ideal. Upload the draft in the intended Platform organization and project. Leave Directory review and the final hackathon submission for the owner's review. [Hackathon developer guide](https://built-for-chatgpt-dec-2026.openai.chatgpt.site/guide.md) · [Cerebral Valley form](https://cerebralvalley.ai/e/openai-built-for-chatgpt-sf-hackathon/hackathon/submit)

## Form details

| Field | Entry |
| --- | --- |
| Team name | LinkTrail, proposed |
| Registered team member shown in the form | Jwalin Shah. Confirm the complete roster before submission. |
| Project name | LinkTrail |
| Codex/ChatGPT thread IDs | [Copy-ready verified IDs](THREAD-IDS.md), including both conversations used for the final demo. |
| Specialty selections | Best Plugin Extension matches the visible passage action, editable workspace and Studio change. Best Use of MCP Spec is optional if the presenter explains a specific tool call and its safety check. |
| Upload and recording evidence | Attach `LinkTrail-Demo-For-Submission.mp4`, the 56.8-second narrated cut. The [Platform dashboard](https://platform.openai.com/plugins/manage/plugins_6b1b3481ef188191847bead64e2a7a64) verifies the owner's ZIP upload as version 1.0.0 · Draft. Directory review and hosted connection remain pending. |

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
| Draft upload | PASS. Platform shows the owner's local-reference ZIP as version 1.0.0 · Draft. It has no MCP connection and still has blocking directory-review findings. |
| Sites as a host for this server | NOT TESTED. Official Sites hosting requires the Site owner to publish the Site to create its plugin. Compatibility with this SQLite volume and custom MCP extensions has not been validated. [Sites hosting Help Center](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites) |

## Demo and judging copy

**LinkTrail** is an interactive research workspace inside ChatGPT. **Pick up where your research left off.**

**Project description.** LinkTrail helps students, researchers, and interview candidates keep a useful thread through papers and ChatGPT conversations. Start with a question in an empty workspace. ChatGPT can find and add a public source. Read its original PDF beside the conversation, ask about an exact passage, and save the question or experiment you want to continue in your next chat.

**Specific plugin features.** The public-source import tool adds an authorized original PDF to the active workspace. The native reader supplies versioned passage context to ChatGPT without leaving the page. Studio lets the user change a grasp check and see the result in a labeled teaching example. The saved brief keeps the next experiment and original page. LinkTrail checks the quoted passage before saving, and a separate chat can recover the entry through its normal read tools.

### Voiceover for the final cut

**LinkTrail-After-the-Cup-Slips-Recut.mp4** is 56.75 seconds and 2,013,078 bytes. It uses real native Brave captures from the [seed, reading, and save chat](https://chatgpt.com/c/6b1b2c96-38d4-83e8-9e0a-36de23c2d2cf) and [independent recovery chat](https://chatgpt.com/c/6b1b2f4f-1740-83e8-89b1-7c95aa8de19d). The first workspace started at zero sources. ChatGPT imported the original PDF from its public publisher without a pasted URL. Waits are shortened in the edit. The capture shows side-by-side reading and the fullscreen layout with ChatGPT floating over Studio. The export has captions and uses longer shots with short fades between scenes.

| Time | On screen | Read aloud |
| --- | --- | --- |
| 0–7 s | Empty workspace and the source request. | LinkTrail turns a ChatGPT research conversation into a workspace you can come back to. |
| 7–21 s | The imported ACT paper, original Figure 4, selection, and Explain this. | I’m preparing for a robotics interview. One question brings in the original ACT paper. When I highlight a passage, ChatGPT gets the exact text and page while the figures stay in view. |
| 21–34 s | Fullscreen Studio with the optional chat overlay and verifier switch. | The teaching example lets me try a grasp check and see its effect immediately. That gives me something I could test on a real robot. How early could it detect a failed grasp? |
| 34–44 s | The brief appears in LinkTrail with its source and next experiment. | I save that as an open question. LinkTrail keeps it with the supporting evidence and the exact page of the paper. |
| 44–57 s | A separate chat recovers the question and follows its citation to Figure 4. | In a fresh chat, I recover the question and jump back to Figure Four. I can explain what I learned, show the evidence, and keep investigating. |

The owner’s recorded narration is synchronized in **LinkTrail-Demo-For-Submission.mp4**. The file has the same footage and captions, plus AAC audio. It decodes successfully at 1920×1080 and is 56.8 seconds and 2,829,352 bytes.

| Rubric | Visible proof |
| --- | --- |
| User value | One interview question grows from an empty workspace into a specific experiment the user can continue. |
| Use of plugins | ChatGPT finds and imports a real source. A native selection sends the exact paper passage while the original stays open. |
| Technical execution | The app rejects mismatched evidence and validates the cited revision before saving. Fresh-chat readback returns the exact next question and original page. Codex helped implement and verify the integration. |
| Live demo and originality | One question drives the same paper, labeled synthetic simulation, and saved next experiment through two conversations. |

The broader Robocurve/XDOF evidence and Rhoda workspace are supporting examples for judge questions. Complete the roster and owner review. Use the accepted draft as the upload receipt and the native video as the working demo. [Deployment and live checks](deployment-release-checklist.md)
