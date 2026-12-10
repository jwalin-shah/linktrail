# Robocurve research inventory

Checked December 10, 2026 against Robocurve's [Research index](https://robocurve.org/blog/). This is a complete inventory of the **13 entries visible in that index** at that time: 11 research items beyond RoboHarm, RoboHarm, and one company announcement. It is not a claim that every publication, dataset, code repository, or social post by Robocurve is indexed there. Titles and dates below follow the index; the linked official pages are the evidence for each entry.

| Date | Indexed title and public source | Type and study focus |
| --- | --- | --- |
| Dec 1, 2026 | [Refusal Does Not Reliably Generalize When Models Are Embodied](https://papers.robocurve.org/abs/safety-refusal) | Paper; [public PDF](https://papers.robocurve.org/safety-refusal), 10 pages. Compares refusal across embodied and text-mediated settings. The index links the HTML abstract; the abstract links the PDF. |
| Nov 25, 2026 | [Six Easy Tasks](https://robocurve.org/blog/six-easy-tasks/) | HTML benchmark report; everyday manipulation and comparison with humans and teleoperation. |
| Nov 22, 2026 | [Why is Astra better on Codex for robotics?](https://robocurve.org/blog/codex-vs-inspect-robots/) | HTML analysis; compares agent harnesses on real robot attempts. |
| Oct 29, 2026 | [Perceptual Attacks on Embodied AI](https://robocurve.org/robospoof/) | HTML research report; studies the effect of degraded or altered observations on safety behavior. |
| Oct 28, 2026 | [DataCenterBench Tier 1](https://robocurve.org/datacenterbench/) | HTML benchmark report; robot-arm performance on data-center maintenance steps. |
| Oct 15, 2026 | [Preliminary Indicators for Robotics Progress](https://robocurve.org/rci/) | HTML research report; a preliminary Robot Capabilities Index across bimanual tasks. |
| Sep 24, 2026 | [GPT-6 Sol on RoboDojo-RC Tier 1](https://robocurve.org/gpt-6-sol-robodojo-rc-tier-1/) | HTML benchmark report; performance and cost comparison. |
| Sep 23, 2026 | [Opus 5.5 on RoboDojo-RC Tier 1: higher scores at lower cost](https://robocurve.org/opus-5-5-robodojo-rc-tier-1/) | HTML benchmark report; performance and cost comparison. |
| Sep 18, 2026 | [RoboHarm: Do Frontier Robot Policies Refuse Unsafe Instructions?](https://robocurve.org/roboharm/) | HTML safety benchmark report; included as the reference point for this inventory. |
| Sep 14, 2026 | [Robocurve raises $10M to independently evaluate frontier AI in the physical world](https://robocurve.org/blog/seed-raise/) | Company funding announcement, not a research study. |
| Sep 2026 | [GPT-6 Astra vs MolmoAct2 on bimanual robotic manipulation](https://openai.robocurve.org/stationerybench/) | HTML StationeryBench report; comparison across five manipulation tasks. |
| Sep 2026 | [GPT-6 Astra on robotic manipulation](https://openai.robocurve.org/gpt-6-astra/) | HTML benchmark report; robotic manipulation performance and cost. |
| Aug 2026 | [Test-time scaling of Opus 5 on robot arms](https://anthropic.robocurve.org/stack-blocks/) | HTML benchmark report; relationship between thinking effort and robotics performance. |

The paper PDF link was checked as `application/pdf`; the remaining entries above were checked as HTML pages. This does not rule out other companion PDFs. [All runs](https://robocurve.org/all-runs) is linked from Six Easy Tasks for trial traces; it is a supporting resource, not another indexed publication.

## Suggested study paths

- **Safety and transfer:** RoboHarm → Refusal Does Not Reliably Generalize → Perceptual Attacks. Compare settings, safety outcomes, measurement, and limits before generalizing across studies.
- **Manipulation capability:** GPT-6 Astra on robotic manipulation → StationeryBench → Six Easy Tasks → DataCenterBench. Compare task definitions, hardware, scoring and trial conditions before comparing scores.
- **Evaluation design and cost:** Opus 5 test-time scaling → both RoboDojo-RC reports → Codex versus Inspect Robots → Preliminary Indicators. Examine reasoning effort, harness effects, cost, and what an aggregate index can and cannot establish.

## Supporting methodology and access

These are supporting resources, **not additions to the 13 indexed entries**. Public HTML and repository text were accessible without a signed-in session. Interactive controls, videos, individual run expansion and downloads may require JavaScript or a compatible viewer; they were not individually exercised here.

- [Six Easy Tasks protocol and grading](https://robocurve.org/blog/six-easy-tasks/): public HTML contains each task's setup and grader prompt, the agent prompt, a six-minute limit, and the image-based grader description. [All runs, SET link](https://robocurve.org/all-runs/?leaderboard=six-easy-tasks) opens a public HTML run browser with grouped data, filters and CSV control; the page is an interactive data surface, not a standalone study. Its delivered HTML contained run summaries; filter behavior and individual traces were not verified.
- [StationeryBench repository](https://github.com/robocurve/stationerybench): public repository/README, linked by the StationeryBench report, supplies task registry and rubrics; its README describes operator grading and says partial scores as failure. [WorldEvals](https://github.com/robocurve/worldevals) is the linked benchmark catalog, not a publication.
- [Inspect Robots](https://github.com/robocurve/inspect-robots): public harness repository linked in multiple reports. Its README describes the policy/embodiment interface and default guardrails; study-specific settings should be taken from each report, not inferred from current repository defaults.
- [GPT-6 Sol on RoboDojo-RC](https://robocurve.org/gpt-6-sol-robodojo-rc-tier-1/): the public HTML technical specifications state the task rubrics, observations, budgets and limits; its limitations note non-blind grading and that adapted setups are not directly comparable with original RoboDojo scores.
- [Fable 5.1 on robot arms](https://anthropic.robocurve.org/fable-5.1/): public HTML earlier comparator linked from the indexed Astra report; useful for following the two-task evaluation lineage. It is a companion report, not an additional indexed entry.

## Interview prompts grounded in public sources

Each prompt is an invitation to explain or critique the cited evidence, not an assertion about a candidate's work.

| Interview skill | Source-supported fact | Grounded interviewer question |
| --- | --- | --- |
| Benchmark design and grading | [Six Easy Tasks](https://robocurve.org/blog/six-easy-tasks/) publishes setup and grader prompts and uses six-minute trials. | How would you test whether its grader and task setup measure the intended manipulation capability reliably? |
| Harness and experimental attribution | [Codex versus Inspect Robots](https://robocurve.org/blog/codex-vs-inspect-robots/) reports a harness comparison and a tool-port experiment on one task. | What further controls would help separate tool design from other harness effects? |
| Human evaluation and reproducibility | [GPT-6 Sol on RoboDojo-RC](https://robocurve.org/gpt-6-sol-robodojo-rc-tier-1/) says operators knew the model when grading and objects were reset by hand. | How would you reduce grading and reset bias while retaining useful trial evidence? |
| Metrics and statistical interpretation | [Preliminary Indicators for Robotics Progress](https://robocurve.org/rci/) uses held-out Brier skill and reports sensitivity to model selection. | What does a negative held-out skill mean, and how would you assess whether an index generalizes to new models? |
| Embodied safety evaluation | [Refusal Does Not Reliably Generalize](https://papers.robocurve.org/abs/safety-refusal) compares refusal across embodied and text-mediated settings. | How would you design a controlled comparison that distinguishes perception failures from failures to apply a safety judgment? |
| Capability, cost and resource accounting | [Opus 5.5 on RoboDojo-RC](https://robocurve.org/opus-5-5-robodojo-rc-tier-1/) describes token-based costs and modeled caching assumptions, rather than invoices. | How would you report uncertainty when comparing costs under different caching and model settings? |
