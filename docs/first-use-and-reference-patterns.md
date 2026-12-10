# LinkTrail first use and reference patterns

## A first session someone else can repeat

Install and connect LinkTrail for the intended workspace. Use the discovery starter with a research objective and public sources. Approve the shortlist once, open a source and select a passage. Ask for one teaching step at a time. At the pause, use the teaching starter or **Briefs → Summarize this chat** to request a short brief. Confirm it, then use the reopen starter in a fresh chat. See [the connection guide](plugin-surfaces.md) and [native checklist](native-evaluation.md).

The packaged starter prompt asks the model to offer a brief at the pause. That is a request to the model, not an automatic chat observer or a new write permission. In the installed custom connection, the same text can be used as a prompt today. The new packaged prompts appear only after installing an updated package in a host that exposes them.

## A concrete example from ACT

**Learned:** Action prediction horizon and feedback cadence are separate. A policy can predict 50 actions ahead and still observe more often than once per 50 actions. In ACT, temporal ensembling combines overlapping predictions for the same timestep. [Original ACT paper, Section IV-A](https://arxiv.org/html/2304.13705#S4.SS1)

**Illustrative check:** At 50 Hz, 35 remaining actions span 0.70 seconds. Under the stated execute-all assumption, that part of the sequence still reflects the old observation. This calculation is an example, not a result from the paper.

**Next question:** What observation would tell you the cup is gone, and what should the controller do with the queued actions before it resumes?

For the XDOF demo, use the public ACT paper as a source anchor. Draft the brief at the lesson pause, leave the question unanswered until the learner responds, and keep their own answer distinct from model feedback.

## What to borrow from public examples

| Public example | LinkTrail adaptation | Acceptance evidence |
| --- | --- | --- |
| Bits & Bolts uses a visible picker to turn a human selection into a structured input. | Show the selected source or candidate workspace and the exact brief in one review. Return the selected ID to the tool. | The right brief lands in the right workspace with one deliberate confirmation. Canceling creates no entry. |
| Bits & Bolts adapts the viewer and controls to narrow screens and host safe areas. | Keep the selected passage, next action and approval controls reachable at narrow desktop panel widths. | A real host test at narrow width has no clipping; fullscreen retains the same source and version. |
| OpenAI's UI quickstart separates data and render tools and recommends checking advertised host capabilities. | Keep asset fetching app-only and widget-free. Use a targeted render action for Read, Briefs or Interview Prep. When an optional host interaction is unavailable, preserve direct navigation and source links. | Data calls do not replace an open reader. There is a usable path on each verified host. |

Sources: [OpenAI extensions and Bits & Bolts](https://developers.openai.com/plugins/build/extensions), [extension implementation patterns](https://github.com/openai/mcp-extensions/blob/main/docs/patterns.md), [UI and tool separation](https://developers.openai.com/plugins/build/chatgpt-ui).

## Next implementation and tests

1. Make the normal teaching pause offer a recap of the new understanding, its source and one next question. Propose a write only for a workspace the user chose or confirmed. Verify the review card and independent readback in the native client.
2. Add optional user preferences for when to offer a brief and which workspace to suggest. Under the current write model, neither preference authorizes unattended saves. Reading position remains separately opt-in.
3. Validate native sidebar, mentions and deep links using the current hosted capability matrix. Verify the user can reopen the same saved brief without knowing tool names.
4. Before expanding onboarding and distribution, test one clean install on a second authorized account with isolated data. Measure steps and time to the first successful reopen. The isolated tunnel is for the public demo; hosted authentication and the Platform draft are separate release checks.
