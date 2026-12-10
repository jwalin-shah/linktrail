# Live evaluation for the robotics research workflow

Use an isolated demo with public material. Start from the Robocurve objective and ask how to verify whether a robot completed a task. Use ChatGPT to compare what the sources actually measure and LinkTrail to retain the evidence and next question.

1. **Discover.** Import the [AutoEval publisher page](https://proceedings.mlr.press/v305/zhou25a.html), or open it if it is already present. Confirm the import in the LinkTrail card and reopen the workspace to verify it appears.
2. **Understand.** Compare a passage from AutoEval with [XDOF’s Ember-0 evaluation](https://www.xdof.ai/blog/evaluating-llms). Preview a finding containing both versioned passage anchors. Confirm once in the app and open the saved finding to verify both source links.
3. **Experiment.** Open Studio and adjust the verifier threshold on the synthetic grasp trace. Predict whether the policy intervenes, then reveal the illustrative outcome. Save the prediction through the preview. Treat it as a practice attempt, with synthetic assumptions kept separate from published evidence.
4. **Continue.** In a fresh chat, reopen the objective and verify the original sources, comparison, and saved practice answer. Test saved PDF reading position and selection separately on a PDF that fits the reader limits.

## Evidence and boundaries

The supplied live evaluation reports successful ChatGPT workspace listing, cross-workspace search and passage retrieval, plus model-generated import and finding previews. Approval and fresh readback were missing in that run. Treat those as user-reported results until a native reproduction provides a chat ID and observations.

A separate local run on December 10 retrieved AutoEval (publisher HTML, four indexed sections), Ember-0 (12 sections) and arXiv 1706.03762 (15 PDF pages and stored reader bytes). The publisher-linked AutoEval PDF exceeded the current 6 MB limit and returned its original-source fallback. The local run used the real store preview and commit path in a fresh database, then independently reopened it and verified three sources, a finding with two versioned passage anchors, a practice answer, and denial for a different principal. This was a backend smoke check. It did not exercise a ChatGPT approval widget or the native PDF sandbox.

For the one-minute recording, use a saved source and show the comparison, a prediction and confirmation, then the saved result on reopening. Record the actual native chat ID separately. A complete synchronized knowledge bank, reusable artifact persistence, opt-in automatic saving, connector handoff, voice, and native events are separate acceptance gates.

## Interview prep workflow

Ask ChatGPT to find and verify public sources about a company and role. It can call `research_preview_write` with `import_sources`, supplying up to five links and a short reason for each. Choose an existing workspace ID or supply a new title and objective. One review shows every link and reason before retrieval. The receipt distinguishes indexed sources, original-link fallbacks and failures.

Open a saved workspace with `research_open_workspace` and `view: "interview"`, or select **Interview Prep**. Ask for a source-backed brief, rehearse one answer before asking for feedback, then choose the questions to take into the interview. Confirm any answer or finding you want to retain and verify it under **Saved prep** after reopening. ChatGPT supplies discovery and synthesis, while LinkTrail supplies source retrieval, provenance and approved persistence.
