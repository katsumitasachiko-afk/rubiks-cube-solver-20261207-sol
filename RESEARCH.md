# Axis Orchard rebuild: research and design

Written on 7 December 2026 before writing the rebuilt solver.

## Contract, prior work and benchmark

Read the current public requirements as JSON, the old 90-line RESEARCH.md and complete main.ts, and all six old measurement/test scripts. Reuse the existing kit outside the repository. Read the kit's unchanged checker and scorer. Runtime is Node 22, one CPU, 512 MiB, 60 seconds for ten cubes, no network or installation. The input is `/input/i001/cube.txt` through i010, 54 URFDLB facelets; output is `/output/<id>/solution.txt`, regular UTF-8 files of at most 1,024 bytes, tokens such as U, R2, F', separated by whitespace. Local paths use MAKEFUN_INPUT_DIR and MAKEFUN_OUTPUT_DIR. All source must ship in the entry tree, capped at 1,048,576 bytes.

The score is the mean of `200 + 800 * min(1, par/length)^2` for solved answers, times 1,000, rounded half up. The checker establishes correctness by replay. Par is scramble length minus two. All ten must be answered. The house baseline scores 585,405 on practice. The old entry scored 739,670 with lengths 19,20,19,19,19,16,19,18,19,16 (mean 18.4). The previous 6 December smoke sets scored 747,606 and 827,861; those are different inputs from the full-generator extra A/B sets used for this rebuild's direct comparison below.

The live leaderboard was read. The leading score remains 838,982, with lengths 18,16,17,16,18,15,18,17,17,16. This is our target. The scoring formula itself permits up to 1,000,000; a repeated leaderboard maximum does not prove that 838,982 is mathematically impossible to exceed. New leading titles prominently mention joining through a middle G1 subgroup, several axes, inverse views and deterministic work limits. Several titles explicitly advertise practice lookups; those do not establish generalization and will not be followed. No rival implementation or existing solver library source was read or copied.

Old-score reproduction is running through an adapted copy of the old test procedure, with the unmodified scorer. The shared host is heavily loaded: an initial 60-second sanity test reached only one output file. CPU time will be recorded separately from wall time, and a longer external timeout is used only to diagnose the old entry. Final acceptance still requires an actual run below 60 seconds.

## Diagnosis

The old solver spends about 18–19 seconds on the original host. Its phase-one pruning table has 139,991,040 bytes but is generated only through depth eight; all farther states have the bound nine. Every main view gets one million candidate moves and every one-move pre-move gets 200,000. Longer searches repeatedly explore the same early prefixes. Initial phase one caps at 12; improvement caps at 15, but budgets often run out before useful deeper paths. Moving the cap alone cannot fix that. Most work is phase-one exploration; a stronger phase-two table previously provided little benefit.

The early stop at length 14 is correct for scoring, since every possible par is at least 14. It explains none of the current 16–20-move results. Initial solutions should remain available while improvement searches run. A clock abort that preserves the current best is still potentially nondeterministic: the current best can differ at the cutoff. Use only counted-work cutoffs; measure wall time externally and choose conservative limits.

## Improvement plan, before implementation

1. Reuse my original geometric cube model, generated transition tables, symmetry handling and verified two-phase engine. First measure a larger deterministic budget (roughly three times the old improvement work), and allow phase-one depth through 18 under the current best-length bound. Expected gain: typically one move; the four- and three-move practice gaps are harder targets, not promised outcomes.
2. Profile candidate counts, phase-two counts and reached depths. Avoid repeated prefixes by continuing search state or partitioning work into distinct views/depths. Test a depth-nine pruning table only if stronger pruning repays its generation cost. Keep all tables generated from the cube model during the run.
3. If budget scaling stalls, implement an original bidirectional join through the middle subgroup. For outer sequences A and B, seek `A * C * B` in G1, then solve the middle with subgroup moves. Short left-coset representatives can be generated independently of the input and transformed by C; matching orientation/slice coordinates identifies middle-subgroup candidates. This can expose short solutions that an end-only two-phase split finds late. Any such join must check full cubie permutations and replay its answer.
4. Use the same algorithm and work limits for all inputs, without instance IDs, fingerprints, known scrambles or answers. Compare every retained approach on practice and two independently drawn extra sets, using the kit's unmodified generator and scorer. Prefer measured mean performance and correctness over a practice-only gain.

The desired per-instance reductions relative to the old entry are 1,4,2,3,1,1,1,1,2,0 moves. These numbers are evaluation targets in documentation only and will not be used by the solver. All solver files will be written with edit tools; main.ts will be tested, substantively revised and tested again.

## Experiments and final verification

The checkpoint already contains the old-score reproduction: **739,670**, mean 18.4, all ten replay correctly, output hash `f08b583a9112abff41e0b30d1d35f950cb0ed03b5adee4356484c9bfc242788a`. On the heavily shared host that diagnostic took 157.328 s wall / 23.714 s CPU. This is a completed sanity check, not a passing runtime result for the rebuilt entry.

The first join prototype scored **680,488**, mean 19.5, all ten correct; 49.365 s wall / 9.493 s CPU, 160,856 KiB RSS. It replaces the old six-view search and strong phase-one projection, so it loses too much ordinary search quality. Its depth-six coset dictionary also retains just one representative per coset; those representatives need not give a short middle permutation. It will not be retained as the final solver in this form.

### Continuation decision, before revisions

In the fresh continuation session, first restore the original symmetry-reduced projection and permutation-stack search inside `cube.ts`. Start with three times the old per-view and pre-move budgets, allow improvement phase-one depth 18, and preserve deterministic counted work. This tests the highest-priority budget lever before investing further in joins. Measure the actual gain and both CPU and wall time. Then improve work allocation or pruning if scaling is insufficient; never substitute recorded practice answers. The two extra sets already on disk were drawn through the kit's unchanged full `draw.ts` with independent SHA-256 fixed seeds and will be used for direct old/new comparisons.

The first restored search with triple budgets scores **758,571**, lengths 19,20,19,19,18,16,19,18,17,16; mean 18.1. All ten correct, 45.478 s wall / 37.795 s CPU on one pinned logical CPU, 269,512 KiB RSS. This beats the old entry by 18,901 but shows diminishing returns. Next test: extend the same symmetry projection through depth nine (undiscovered bound ten) so more of the budget reaches useful endpoints. This costs a larger startup frontier but stays within 512 MiB; compare at the same counted search budget before deciding whether it pays off.

Depth-nine projection produced exactly the same solution bytes and score, but needed 54.119 s CPU (141.425 s wall under renewed host contention), 300,788 KiB RSS. Revert it to depth eight. The next experiment diversifies deterministic traversal order: retain the entire old-budget forward sweep, then run a reverse-order sweep on the same axes and pre-moves. This explores different portions of the partially visited phase-one layers at a lower total budget than the triple-budget experiment. The rule is identical for every cube and cannot worsen the retained initial answer.

A focused diagnostic of one hard cube reached phase-one depth 13 at triple budget, with roughly 40,000–47,000 subgroup endpoints per main view. Most have no phase-two solution within the total bound; phase-two work is only a small fraction of candidate work. The phase-one heuristic deliberately ignores permutation until the endpoint. Next design: add an admissible full-corner (permutation plus orientation) projection under all 18 moves. Its 40,320 × 2,187 byte table will be generated only through depth seven; all unvisited states get bound eight. Use it against the remaining TOTAL length during phase one, so branches with hopeless corner permutations are cut before reaching G1. This is a generic projection of the cube group, not data from any test cube. Expected benefit is deeper useful phase-one exploration at the same deterministic budget; startup and memory must be measured.

The complementary traversal experiment scores **762,021**, mean 18.0. The raw corner ball through seven yields exactly the same answer bytes, costs 46.638 s CPU versus 39.054 s without it, and uses 358,672 KiB RSS. A stronger table must be much cheaper to be worthwhile. Derivation before implementation: the same 16 axis-preserving symmetries act on corner permutation by conjugation and on twist by the already verified signed position permutation. Reduce the 40,320 permutations into symmetry classes, carry twist in the representative frame, and expand stabilizers exactly as in the phase-one table. This reduces the full corner projection to a few million entries, permitting a complete BFS instead of a weak truncated raw ball. No corner orientation offset is needed for symmetries preserving the U/D axis. Verify exact shallow distances, admissibility and one-move consistency before trusting it.

The complete corner quotient has 6,053,616 entries and maximum distance 11. Independent invariants pass: 9,000 transitions and heuristic consistency checks, 95,039 phase-one states through depth five, 31,136 independently replayed corner states through depth four, and six correctness fixtures. The raw 88 MB ball is replaced by this complete 6 MB table.

### Search execution plan

The shared host now gives a CPU-bound process roughly a quarter of a CPU for long intervals; diagnostic wall times cannot be treated as passing 60-second tests. To make better search budgets practical, implement the same DFS in an original WebAssembly emitter written in JavaScript source. Ship only `.ts` source; build the module in memory using Node's built-in WebAssembly, without a compiler, binary file, library or installation. Preserve exact traversal, counted-work stops and selected solutions; compare the JavaScript and native searches on actual cube states before changing budgets. Memory copying must also remain under 512 MiB. If useful, native BFS kernels may reduce startup cost too. This is an execution-speed improvement, not a source import from another solver.

Native DFS matches the JavaScript result object exactly on four search configurations (both traversal orders, initial solving and bounded improvement), including work, phase-two work, endpoints, depth and solution. Both large BFS frontiers now use the same original emitter. A runtime restart interrupted the larger-budget full-set test; its partial outputs are not a verified result. The retained verified practice best remains 762,021.

The next limited experiment uses direct IDA* with the maximum of all three axis-subgroup distance bounds and the exact corner bound. It searches a single total length instead of forcing an early G1 split, carrying actual edge permutations to establish solved leaves. Ten million candidate moves per cube is the diagnostic cap. This can address 16–17-move generator scrambles whose useful two-phase split lies too deep; it will be retained only if measured improvements justify its runtime. All three-axis moves are derived from the same geometric rotations, with no input-specific data.

At ten million candidates, direct IDA* found no improvement on three diagnostic cubes. A last diagnostic uses the depth-nine phase-one table and 100 million candidates, with the reached total depth recorded; this is outside the final budget until proved useful. The native complementary solver itself is now fully measured at **762,021**, mean 18.0, **48.005 s wall / 31.497 s CPU**, peak **463,328 KiB**. Its answers are byte-identical to the earlier JavaScript experiment. Native BFS now skips stabilizer loops for classes whose stabilizer is only the identity; this preserves the BFS traversal and reduces startup work.

A separate generic local-shortening experiment will replace contiguous 12–16-move windows of the current answer by shorter two-phase solutions for those subproducts. It operates on the answer computed at runtime, never on stored practice data, using three axes, inverse views and small fixed budgets. Retain it only if its small additional search produces actual shorter complete answers within the runtime limit.

Local shortening produced no improvements on the ten practice answers (roughly 1–2.3 million candidates per cube). The large direct-IDA* diagnostic with a depth-nine table used 100,000,001 candidates without a solution on one hard cube (reached depth 16); it found a 16-move solution in 66,172,592 candidates on another and a 15-move one in 15,261,360 candidates on a third. Total diagnostic CPU was 64.733 s for startup and just three cubes. This establishes that the search is genuine and useful with enough work, but it cannot be applied uniformly within this contest's full-set wall budget. Remove the corner/optimal machinery from the final candidate and retain its measurements here.

Last inexpensive diversification experiment: preserve the two complementary sweeps and add a third sweep with cyclic face order and reversed powers, at half their budgets. The phase-two traversal also uses a distinct cyclic order. The same fixed rule applies to all cubes. Removing the unhelpful corner projection repays some of this extra search cost and reduces memory. Choose the final version by the unchanged scorer and the three-set comparison.

## Retained final implementation — finishing session 3

The third traversal ties the complementary, raw-corner and exact-corner experiments on practice at **762,021**, mean **18.0**. Retain the current `main.ts`, `cube.ts` and `native.ts` without another search redesign. This is Axis Orchard II: three subgroup axes and inverse views; an initial solution with a three-million-candidate budget and a thirty-million fallback; forward and reverse improvement traversals plus a third half-budget order; eight quarter-turn pre-moves per view; and a maximum improvement phase-one depth of 18. Every budget is a count of candidate moves, applied identically to every cube. Improvements only replace the incumbent with a shorter answer, followed by a full replay.

The retained solver generates the depth-eight symmetry-reduced phase-one table and the ordinary two-phase projections at startup. It uses the original runtime WebAssembly emitter for the phase-one BFS and integer DFS. The exact-corner projection, direct optimal search, join prototype and local-shortening experiment are absent from the final entry. No extra-set answers, practice answers, scrambles, cube fingerprints or instance-specific tuning are embedded in executable source.

### Generalization on the full kit generator

Reuse the two sets already drawn by `draw-extra.mjs` through the unchanged kit `program/generator/draw.ts`; do not regenerate or select them after seeing the scores. Their seeds are SHA-256 of the following independent labels:

| Set | Seed label | Seed |
| --- | --- | --- |
| A | `axis-orchard-rebuild-a-20261207` | `828ecad96d441ea90cbb049eb1d0b4007a446fc3d9f210a819dec46fb47ce821` |
| B | `axis-orchard-rebuild-b-20261207` | `ae4ea9ef8172cdda7e041db1012f3d4e7ee0011796e065659db522151b089adc` |

The unchanged kit scorer/checker and independent cube replay verify all ten answers in every run. Direct old/new results on exactly the same inputs are:

| Set | Old score | Final score | Delta | Old mean length | Final mean length |
| --- | ---: | ---: | ---: | ---: | ---: |
| Practice | 739,670 | 762,021 | +22,351 | 18.4 | 18.0 |
| Extra A | 759,953 | 787,975 | +28,022 | 17.4 | 17.0 |
| Extra B | 818,907 | 824,601 | +5,694 | 16.9 | 16.8 |

Final extra A lengths are 18,17,16,16,18,17,19,17,15,17. Final extra B lengths are 17,18,16,16,15,18,18,17,16,17. All 30 distinct cubes are solved; none is at or under par. The three-set mean improves from **772,843.33** to **791,532.33**. The two-extra mean improves from **789,430** to **806,288**. Thus this retained version improves on both extra sets, rather than gaining only on practice. Thirty cubes remain a limited sample, and the final competition draw is unseen.

### Final repeatability, format and resource measurements

Run the current entry twice in fresh Node **22.23.4** processes, once from the repository and once from `/tmp/opencode` using the absolute script path. Both produce identical answer bytes and the same practice score. The combined instance-ID/answer SHA-256 is `5de9b3cc2d49ee955927a514ba28de1464ad9b9700a422ec94b3eba4d2fee404`. Every answer is a regular UTF-8 file with a trailing newline and valid move syntax, at most 1,024 bytes, file mode 0644 and containing directory mode 0755. All ten answers are checked by the kit scorer and independently replayed.

| Final run | Wall seconds | CPU seconds | Peak RSS, KiB |
| --- | ---: | ---: | ---: |
| Practice 1 | 155.017479 | 34.344749 | 422,844 |
| Practice 2, different cwd | 226.691168 | 35.927704 | 387,096 |
| Extra A | 114.489903 | 31.263456 | 387,544 |
| Extra B | 94.830327 | 28.095482 | 423,336 |

All tests use affinity to one logical CPU: CPU 0 for practice, CPU 3 for extras. Process measurements showed roughly 15–30% CPU utilization during these shared-host runs. Peak RSS across the final runs is **413.414 MiB**, below 512 MiB. **The final local wall-time check fails:** the slowest run is **226.691168 seconds**, exceeding 60 seconds by **166.691168 seconds**. An extended external timeout of 600 seconds allowed diagnostic scoring and repeatability checks to complete; it is not an allowed competition budget. CPU times below 60 seconds do not establish a wall-time pass.

The earlier 48.005-second `native-complementary` result belongs to different source hashes from this final three-order version. It is historical evidence, not a passing runtime measurement for the current source. The production container was not tested. No claim of final runtime eligibility is made.

The finishing script `finalize.mjs` in the work directory verifies source hashes against every final run, all kit file hashes, README badges, license, owner claim and repository byte counts, then writes `verification.json`. It checks both the submitted files including relative path bytes and the whole directory's file bytes including `.git` against 1,048,576. Measurements and complete per-instance solutions, lengths, par and points are in `final-practice-verification.json`, `final-extra-a-verification.json`, `final-extra-b-verification.json` and the consolidated `verification.json`, all outside the entry repository. The historical coordinate/pruning invariants also pass, but their full-corner results describe an experiment removed from the final solver.

### Why 838,982 was not reached

The final practice lengths are **19,19,18,19,19,16,19,18,17,16**, compared with the leaderboard target **18,16,17,16,18,15,18,17,17,16**. The remaining gap is twelve moves across the set, or **76,961 score units**. Bounded phase-one search spends most of its work on branches whose subgroup endpoint has no sufficiently short phase-two completion. Allowing depth 18 does not guarantee the counted budget reaches useful deep branches; the phase-one orientation/slice heuristic ignores much permutation information until the endpoint.

The experiments already recorded above explain the plateau: tripled budgets yield diminishing returns; depth-nine startup costs more without improving the retained answer; corner projections and a third order tie practice; and generic local shortening finds no shorter answers. Direct IDA* can find useful shorter solutions, but its diagnostic used 64.733 CPU seconds for startup and only three cubes, beyond an affordable uniform full-set search. The final session performs verification and documentation only. Retain the measured 762,021 solver and stop, without pursuing another approach or claiming the target was achieved.

### Source-only distribution and runtime WebAssembly

`native.ts` is original JavaScript source in a `.ts` file. Its helpers encode integer instructions, functions and module sections from the solver's written control flow; move and pruning tables are generated from cube geometry at runtime. It constructs `Uint8Array` module bytes in memory and invokes Node's built-in `WebAssembly.Module` and `WebAssembly.Instance`. There is no bundled `.wasm`, native executable, precompiled module blob, third-party solver, external compiler, package installation, downloaded code or network operation. No binary file is written to disk.

Accordingly, the repository is **JS/TS source only as a distribution format**, but the runtime executes generated WebAssembly for its hot loops. Calling it execution entirely in JavaScript/TypeScript would be inaccurate. The public source-only packaging requirement does not by itself prove that every possible interpretation permits runtime WebAssembly; no production rule adjudication is claimed. This disclosure is also in the README and final verification JSON so the coordinator can review the actual implementation.

Finishing opencode session ID: **`ses_db0e46001ffeDJbkA5ecg5tcm4`**. The preceding build session is `ses_db1181a14ffe5PeFJJ3zIcMRsv`. All final executable source is preserved. No commit, push or submission is performed in this finishing session.
