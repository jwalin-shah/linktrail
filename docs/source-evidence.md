# Source notes for the LinkTrail demo

Public pages checked December 10, 2026. Recheck the passages against the publisher when presenting a later snapshot.

## Start at the job posting

Open [Member of Technical Staff, Frontier Robotics Evals](https://robocurve.org/careers/mts-frontier-robotics-evals/). In **Day to day**, the role mentions building benchmarks, developing evaluation infrastructure, and measuring physical AI capabilities and safety.

| Link label in the posting | Section | Original destination | Resolved destination |
| --- | --- | --- | --- |
| safety and alignment | Day to day | [roboharm.ai](https://roboharm.ai/) | [RoboHarm](https://robocurve.org/roboharm/) |
| open-source evaluation harness | Day to day | [inspectrobots.org](https://inspectrobots.org/) | [Inspect Robots repository](https://github.com/robocurve/inspect-robots) |
| recursive self-improvement | Day to day | [When AI builds itself](https://www.anthropic.com/institute/recursive-self-improvement) | Same |
| METR | Day to day | [Task-Completion Time Horizons](https://metr.org/time-horizons/) | Same |
| plot | Day to day | [Crashing Waves vs. Rising Tides](https://arxiv.org/abs/2604.01363) | Same |
| Inspect AI | Great to have | [Inspect AI documentation](https://inspect.aisi.org.uk/) | Same |

[The Bitter Lesson Comes to Robotics](https://arxiv.org/abs/2610.25287) is separate related research. It evaluates physical manipulation across a shared benchmark suite. Use the actual job-post `plot` destination when demonstrating provenance.

## Connect two evaluations

- **Robocurve evidence.** The **Scoring** section says that human reviewers evaluated run video and transcripts to assign outcome labels. Use that methodological passage for the demo. The study measures refusals and completion in a safety evaluation. [RoboHarm, Scoring](https://robocurve.org/roboharm/#scoring)
- **XDOF evidence.** In **Results**, XDOF reports that actual task completion followed 57% of `done` declarations in its Ember-0 setup. The denominator is declarations of `done`. In **Stations and scoring**, XDOF describes observable subtasks and final criteria. Treat the figure as conditional on this benchmark and its evaluated models and setup. [XDOF Ember-0 article](https://www.xdof.ai/blog/evaluating-llms)
- **Additional XDOF evidence.** The leaderboard presents success and self-reported completion as separate measures. Its published view may reflect a different coverage date from the article. [XDOF Robotics Leaderboard](https://benchmarks.xdof.ai/)

**Hypothesis for the demo.** Independent task-state verification and one bounded recovery opportunity may reduce incorrect `done` declarations and improve verified completion on benign tabletop tasks. This is a proposed comparison motivated by the two sources. For a controlled experiment, randomize matched starting scenes between the self-report baseline, independent verification, and verification with one bounded retry. Use blinded final labels and compare false completion, verified success, additional decisions, and wall time.

**Interview practice prompt.** Design a blinded evaluation to test whether an independent completion check and one bounded retry improve verified success on a benign tabletop task with partial occlusion. How would you measure false completion while controlling for scene difficulty and extra action budget?

## Additional public reading

- Robocurve describes its independent physical evaluation role and the design of its benign manipulation benchmark. [Robocurve](https://robocurve.org/), [Seed announcement](https://robocurve.org/blog/seed-raise/), [Six Easy Tasks](https://robocurve.org/blog/six-easy-tasks/)
- VLA and world-action model references can be imported from their public project or repository pages. [OpenVLA](https://openvla.github.io/), [DreamZero](https://dreamzero0.github.io/), [openpi](https://github.com/Physical-Intelligence/openpi)
- alphaXiv documents separately authorized research tools. LinkTrail's retrieval works independently via the source URLs. [alphaXiv MCP documentation](https://www.alphaxiv.org/docs/mcp)
