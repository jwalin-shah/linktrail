# LinkTrail hackathon submission

The Cerebral Valley deadline is **4 p.m. Pacific on December 10, 2026**. The entry includes a successful private Platform plugin draft upload and a one-minute screen recording at most 200 MB. Upload the draft in the intended Platform organization and project. Leave Directory review and the final hackathon submission for the owner's review. [Hackathon developer guide](https://built-for-chatgpt-dec-2026.openai.chatgpt.site/guide.md) · [Cerebral Valley form](https://cerebralvalley.ai/e/openai-built-for-chatgpt-sf-hackathon/hackathon/submit)

## Form details

| Field | Entry |
| --- | --- |
| Team name | LinkTrail, proposed |
| Registered team member shown in the form | Jwalin Shah. Confirm the complete roster before submission. |
| Project name | LinkTrail |
| Codex chat ID | `01a2613f-5021-7b31-8e8b-3777aef2e7e7` |
| Planning ChatGPT chat ID | `6b1ae13c-ce5c-83e8-9b4a-3476b90ad17b` |
| Live demo ChatGPT chat ID | Add the actual ID after the demo. |
| Specialty selections | Best Plugin Extension once the native panel is verified. Best Use of MCP Spec is a secondary fit if the demo shows a specific call and safe retry behavior. |
| Upload and recording evidence | Record the verified Platform draft identity and the actual 60-second recording after completing those steps. |

## Private ChatGPT connection

Use the signed-in Business workspace's plugin menu. The official flow is **Plugins → + → Add custom MCP server → Tunnel → Create as a plugin**. Configure the connection's real authentication, install it from **Personal**, and run the prompt to open LinkTrail in a new conversation. For a tunnel, connect only a dedicated LinkTrail instance with isolated demo data. Associate the tunnel with both the intended Platform organization and ChatGPT workspace. Creating a tunnel requires Tunnels Read and Manage. Running or selecting it requires Read and Use. The local admin credential reference was present, but its backing environment variable was absent during the first check. Enter a restricted credential securely on the local host if required and share only the non-secret tunnel ID. [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) · [Connect to ChatGPT](https://developers.openai.com/plugins/deploy/connect-chatgpt)

The official desktop authoring path can wrap a registered `plugin_asdk_app_…` connection in `.app.json` for local marketplace testing. The Platform upload uses the hosted HTTPS package below. [Local testing](https://developers.openai.com/plugins/build/plugins#create-and-test-a-plugin-locally-with-an-mcp-server) · [Portable draft constraints](https://developers.openai.com/plugins/deploy/submission#automatically-provide-submission-and-review-information)

## Build the private draft ZIP

From the LinkTrail project root, run the local template check and supply the verified deployment URL to package. The sample command uses a shell variable for the actual endpoint.

```sh
node scripts/package.mjs --check
node scripts/package.mjs --endpoint "${LINKTRAIL_MCP_URL}"
```

Only use the default anonymous MCP setting for an intentionally anonymous, isolated demo deployment. If the deployment uses OAuth, add `--auth-config PATH` with the public OpenAI MCP auth object. Keep credentials, user research, databases, the application source, and the recording out of the package. The script creates `../LinkTrail-Plugin-Draft.zip` with the root-level Codex manifest, one remote MCP connection, and the listing image. It checks the ZIP member list and integrity before writing the final file. Private development via Secure MCP Tunnel can verify ChatGPT interaction while the hosted HTTPS connection is still being prepared. [Official ZIP upload and authentication](https://developers.openai.com/plugins/deploy/submission)

At [Platform Plugins](https://platform.openai.com/plugins), select the intended organization and project, choose **Upload new or existing plugin**, select the verified **Developer identity**, and upload the ZIP. Confirm the plugin detail page shows a new draft with the intended package version. Check the server URL and connection state in **MCPs**. The initial browser check in the Business organization and `pluginhackathon` project showed the upload flow blocked by unverified developer identity. Finish verification from the intended account. Organization owners can submit, and other members need Apps Management Write. [Official upload flow](https://developers.openai.com/plugins/deploy/submission#1-upload-your-plugin-zip)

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

## One-minute recording cues

Record the actual native interaction after the app connects and the evidence is verified. Use the installed app and the native conversation side by side. Have the verified Robocurve and XDOF workspaces ready before recording.

| Time | On screen | Voiceover cue |
| --- | --- | --- |
| 0–8 s | Open LinkTrail in a ChatGPT thread. | “I was preparing for a robotics research interview and kept losing the thread between articles, papers and chats.” |
| 8–18 s | Import the Robocurve job page and show the links extracted from its text. | “I start with the job posting and follow a link from the original passage.” |
| 18–28 s | Open a verified linked source. Highlight a short original passage. | “I can ask about this passage while the source stays open beside the conversation.” |
| 28–40 s | Use a contextual action and ask ChatGPT to retrieve related XDOF evidence. | “LinkTrail brings back relevant evidence from an earlier XDOF investigation.” |
| 40–50 s | Show a source-backed research question or independent interview prompt. | “How would I verify that a robot finished the task, and how would I test its recovery when it didn’t?” |
| 50–60 s | Save the investigated question or reviewed research note and reopen it. | “The next time I open this workspace, I can pick up where I left off. Follow ideas, not tabs.” |

Use plain screen capture with voiceover and export as MP4. The actual recording should be one minute or less and under 200 MB. A recorded browser prototype or scripted host does not establish a native ChatGPT run.
