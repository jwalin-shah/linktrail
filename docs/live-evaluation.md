# Live research workflow evaluation

Use an isolated test workspace with public sources and synthetic practice
inputs. Keep test identities, conversation links, credentials, raw receipts,
and user research outside this repository.

1. **Discover.** Import a public research source. Review the proposed URL and
   reason, confirm the import, and reopen the workspace to verify the source.
2. **Understand.** Compare evidence from two sources. Preview a finding with
   versioned passage anchors, approve it, and reopen it to verify provenance.
3. **Experiment.** Use Studio with a clearly labeled synthetic example. Predict
   the outcome before revealing it. Save only after reviewing the preview and
   keep synthetic assumptions separate from published evidence.
4. **Continue.** Start a fresh conversation and retrieve the saved objective,
   source links, finding, and practice result without copying prior chat text.
   Test PDF position and passage selection separately.

## Record results

Report local tests, browser harness checks, native-host runs, and hosted tests
as separate evidence. For each case, record the build, environment, action,
observed result, and approval state in a private test log. Do not turn a
user-reported result into a verified claim without reproducing it. A single
local test does not establish native-host behavior or production readiness.

## Interview preparation

Use public sources to prepare a source-backed brief. Review source URLs and
reasons before import. Reopen the workspace, rehearse an answer independently,
then request feedback as a separate step. Save only reviewed answers or
questions, and confirm they remain linked to the source passages after
reopening.
