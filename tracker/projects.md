# Projects

Public, committed like any other file. Edit it and push: the GitHub Action "Tracker" rebuilds `projects.json` (with last-touched dates from git) and the page at unisam.nz/tracker shows it. It also rebuilds once a day so the day counts stay fresh.

One `## Name` per project, then `- key: value` lines. Keys:
- area: `work` (Econ, BM, FMW, teaching) or `personal` (everything else); the page has a tab for each
- status: `needs-work` (not functional yet), `works` (has next steps), `check` (look at it and decide), `idea` (not started)
- folder: path in samsmasm.github.io (gives the last-touched date from git)
- note: path in ~/notes (Obsidian), for reference; the notes repo is private, so its dates are not read
- url: where it lives
- summary, last: one line each
- functional: what it needs to work at all (`nothing` if it works)
- features: next feature steps, separated by `;`
- added: date added (used for the date when there is no folder and `last` does not start with a date)

Order within a status is the order shown.

## Exhibit A
- status: works
- area: work
- folder: exhibita
- url: /exhibita
- summary: Real-world examples for IB Econ Paper 1 (b): students tick off examples and their topic coverage fills in.
- last: 2026-12-22 new case page with comics on six more cases (Singapore, Bangladesh, Japan, UK/US, Botswana and Nigeria, South Korea), so 8 of 17 done; fuller overview moved above Use it, labels renamed; India comic strip (made by Sam in Gemini, second version) added; story strip, figure graphics and exam diagrams replace text on the two trial cases; figures can be shown again at any point in the check; new case page (Know this, Check yourself, Use it, Go deeper) live on India 1991 and fishing quotas for Sam to review; 2026-12-21 launched (indexed; linked from the homepage Economics menu and panel and /find); fact-check fixes applied (Gemini run plus two Claude passes; 20 corrections incl. Berlin rent cap period, yen low, Bangladesh garment share, Fed QE3) and PR 3 merged; light live test passed (all 36 videos embeddable, one dead SkillsFuture link replaced); 2026-12-17 all 17 cases sourced (3 new gap fillers: fishing quotas, Fed after 2008, NZ supermarkets); the six anchors given short middle-band overviews (figures with links, about 6 resources each, fact-check log started); India pilot approved; 2026-12-10 provisional draft built (unlinked, noindex); 2026-12-13 added to /econ.
- functional: nothing
- features: Review the 8 redesigned cases; comics and new pages for the other 9; then the start page and progress; Full test of every page and player (Sam, or later); Recheck Bangladesh wage (final order), Turkey (after 21 Jan 2027), the Google appeal (after 28 Jan 2027) and NZ supermarkets (once a government forms)

## Exhibit B
- status: check
- area: work
- folder: exhibitb
- url: /exhibitb
- summary: Trial of the black, white and yellow Handout look on Exhibit A, to compare the two.
- last: 2026-12-24 all 17 cases moved to the new look (six anchors in two windows on laptops, the rest in one column); nine supporting cases given a story, three figures and a diagram. Noindex, not linked.
- functional: nothing
- features: Sam to review the nine new case summaries and choose between A and B; comics for the nine

## Real Economics
- status: needs-work
- area: work
- folder: realecon
- note: Projects/Academic article library.md
- url: /realecon
- summary: Library of real academic economics for IB Econ students (the academic article library): what economists actually do.
- last: 2026-12-08 trial prototype: three question layouts (Phillips curve hub, GDP timeline, Keynesian vs new classical seesaw), 12 articles, units and themes navigation; 2026-12-13 added to /econ.
- functional: Sam to approve the trial prototype (layouts and the first 12 articles).
- features: At least one article per Unit 3 subtopic, then other units; Yearly link check; Remove noindex and link it once approved

## MOA26
- status: needs-work
- area: work
- folder: moa26
- note: Projects/Entrepreneurial education/Entrepreneurial education.md
- url: /moa26
- summary: Pilot redesign of the Grade 9 FMW 1990 to 2015 inquiry as history plus design thinking: five sprints, checkpoints A, B and C, late-90s look.
- last: 2026-12-12 vertical road map rebuilt; Sprint 2 guide and Checkpoint A checklist; Sprints 3 to 5 as first drafts; ASK merged into INVESTIGATE; Today page parked.
- functional: The open assessment decisions (11 or 12 classes, what students submit at A, B and C, rubric, fieldwork and consent rules) before it can run.
- features: Finish the 90s visual layer; Sprint 4 creativity session and prototype planner; Sprint 5 audience testing and reflection; Printable resources for each sprint; Decide whether it replaces /moa

## Report comments v2
- status: needs-work
- area: work
- folder: reports2
- note: Projects/Report comment generator/Reports overview.md
- url: /reports2
- summary: Rebuild of the report comment generator for any teacher: pitch page, three steps with a colour each, a live editable comment beside the ticks, categories per class.
- last: 2026-12-22 effort/class and academic performance can swap places for any student; tick buttons can be switched off, reordered and freshened with a chatbot prompt.
- functional: Google Drive console setup (Drive API, consent screen, OAuth client) not done or tested against real Google; then use it for one real set of reports.
- features: Remove noindex and link it when Sam is happy; Then retire /reports

## Global unit lessons
- status: needs-work
- area: work
- note: Projects/Global/Global unit CLAUDE.md
- summary: IB Econ Unit 4 (global economy) lessons rebuilt the same way as the macro unit.
- last: 2026-12-04 Stage 0 intake and Stage 0.5 style profile done; resources in ~/Documents/globalclaude.
- functional: Stage 1 map, Stage 2 skeleton (37 classes, 7 HL extras), then L01 to L05 in full.
- features:

## The Long Game
- status: needs-work
- area: work
- folder: dilemma
- url: /dilemma
- summary: Repeated prisoner's dilemma tournament in years in jail; students build strategies, swap share codes, enter one strategy each in a class room, and the teacher runs a round robin then an animated top 8 knockout on the projector.
- last: 2026-12-16 Teacher page has the password and All strategies (tick any or all ever built and play them); test mode on Host a class (24 random strategies, full tournament); strategies save by themselves while building; Random button. Same day: class mode built for a trial lesson: host.html (password 0987, room, delete entries, round robin, top 8 knockout with tile animation) and play.html (My strategies, share codes, send one entry).
- functional: Paste checkin/firestore.rules into the Firebase console (newest marker dilemmaLibrary); until then rooms, share codes, sending and All strategies fail. Then open Teacher > All strategies and press "Use this account", and test host.html and play.html live with a few devices.
- features: Add to /find and an index (ask first); animation polish after the first lesson; clearer grudge readback wording; "Repeat my last move" on "When they defect"; 1% slip step; Look back more than 3 rounds in Spot a pattern

## Lineup
- status: needs-work
- area: work
- folder: lineup
- url: /lineup
- summary: Card sort for any topic: teachers make decks with an AI prompt, share them and run sessions.
- last: Built and live.
- functional: Re-paste the whole checkin/firestore.rules into the coldwar-d8109 console.
- features:

## CaseGen
- status: needs-work
- area: work
- folder: slopstudy
- url: /slopstudy
- summary: Slot-machine IB BM case study and exam question generator.
- last: Working; wordlist theory terms never checked.
- functional: Cross-check wordlist.md theory terms (3.1 to 3.9) against the IB BM syllabus.
- features:

## Henry Dods's journal
- status: needs-work
- area: personal
- folder: dods
- url: /dods
- summary: Henry Dods's 1884 to 1885 New Zealand journal: route map, the journal with page turns and margin notes, people, then and now.
- last: 2026-12-19 journey list shows each visit separately (Wellington 21 to 27 January, 21 February and 5 to 6 April); 2026-12-18 stage 6 checks done (link previews, favicon, accessibility audit clean, no sideways scroll on phones, feedback form tested, text matches master); scans live (all 81 pages); 2026-12-06 then and now in 2026 money (20 figures, no distances), outward voyage solid, no page-break bars in map quotes.
- functional: Look at the map and book on a real phone; approve; then remove noindex and confirm the folder name.
- features: Check today.json sources by hand and fix the weak rows (fares 2024, lamb for mutton, room-only hotel); Papers Past research on unidentified people

## Family tree
- status: needs-work
- area: personal
- folder: tree
- url: /tree
- summary: Read-only family tree viewer, with transcribed documents and photos; data exported from the SQLite master in ~/tools/family-tree.
- last: 2026-12-23 photo of Eva Dawes with a grandchild added to her page; before that, AI research gaps filled in generations 3 and 4 (Low, Jolly, Paton, Brook, Brewer); before that, front pages (stories) added for the four grandparents: John Graham, Phyllis Mander, Eric Paton and Eva Dawes; before that, rivers and museum fact-checked against their sources, about 20 claims and links corrected or softened; before that, front and back person pages tried on Henry Walker and Dinah Clark (front tells the story, back is the full record); before that, footnotes with sources and links in all five museum rooms; before that, numbered footnotes with sources and links added to all four family rivers, replacing the "How we know this" lists; before that, Rivers and Museum added to the tree menu (Sam approved both); before that, family museum finished: an entrance and five rooms (law, vanished, faith, crossing, land) at /tree/museum; before that, the other two "family rivers" written, Paton (Edwin Ernest "Ernie" Paton made clear) and Dawes, so all four are at /tree/rivers/; before that, museum room: William Satterthwaite's prison story corrected to 1684; before that, AI research added on generations 6 to 8, including the Satterthwaites of the Cragg and Mary "Shakespeare" of Rowington; before that, two sample "family rivers" long reads made for Sam to judge (/tree/rivers/: Mander, most stories; Graham, fewest; corrected the same day on the Shakespeare and Satterthwaite claims); before that, sample family museum room, "Trouble with the law", at /tree/museum; before that, AI research added on the next generation up (Thomas Mander, the Yorkshire and Lake District Quakers), with Michael Satterthwaite's birth corrected; before that, John Holroyd Baker's story tested, with a convict lead added; before that, people on the AI research page grouped by generation; before that, AI research added on 14 people in the seventh generation, including Benjamin Mander and Peter Dods; before that, it shows the likely parents of William Dawes and William Graham; added AI research on the next generation up (28 people), with copies of the wills of Dinah Clark and Francis Tapp, and William Dods in the Carlyle letters; earlier the same day, the 16 great-great-grandparents, with copies of four wills and the court file on Henry Walker's disappearance. Land page: added how Linburn passed from its Māori owners to Gray.
- functional: Sam to say what it needs.
- features:
- added: 2026-12-18

## Print a Map
- status: needs-work
- area: personal
- folder: printamap
- url: /printamap
- summary: Printable A4, A3 or two-A3 street maps from OpenStreetMap for Sam's mother: every road named, clear road hierarchy, black and white or colour.
- last: 2026-12-15 added Road names to show (collapsed checklist by OSM street type). Built 2026-12-13: street index, pins, walking roads, inset, label editing, real-size check, My maps in the browser (size changes make a copy), area and map tabs, scales 1:2,000 to 1:20,000, settings in the URL.
- functional: Only tested on synthetic tiles: make a real map from OpenFreeMap and print it.
- features: Print one for mum and see what she finds hard; Link it somewhere when ready

## From the track
- status: works
- area: personal
- folder: fromthetrack
- url: /fromthetrack
- summary: Things to see on the way: Vietnam by train, with the rail lines in black over pale grey roads, and New Zealand by car, starting with Auckland to Wellington.
- last: 2027-01-01 the train no longer turns round when stopped, Đà Nẵng reverses properly, and Sóng Thần and Bình Triệu added. Before that, stations are easier to tap and say how far back they are once passed. Before that, all 254 stations on the map with minutes left to each, more accurate times near Huế, and a train is forgotten once it has arrived. Before that, the guessed train no longer changes to another one when yours runs late, and is remembered over a reload. Before that, fixed the map going white after the tab had been in the background. Before that, four more ways from Auckland to Wellington (Matamata, Whanganui, New Plymouth, the coast road), and 161 places with history told along the road, including Māori history where the spot is only roughly known. Before that, New Zealand road trips: Auckland to Wellington on SH1, with 50 sights and stops, a live car, sights spoken aloud and saving for offline. Before that, renamed from Vietnam rail map (/railmap forwards here). Before that, closed railways now pale and dashed. Before that, sights for Hanoi to Da Nang and the Lào Cai, Lạng Sơn, Hải Phòng, Hạ Long and Đà Lạt lines (152 in all). Before that, clearer country borders (pale band, dashed line).
- functional: Paste checkin/firestore.rules into the coldwar-d8109 console (newest marker railmapConfirms) so confirmations are shared; until then they stay on the phone.
- features: Sam to judge the five Auckland to Wellington routes and the held-back list (fromthetrack/confirm-later.md); Filter for how far off the route to go; Confirm the likely New Zealand sights on a real drive; Confirm the unsure sides from the train; Timetables for the Lào Cai and Hải Phòng lines; Android app so the beeps work with the screen off

## Where am I
- status: check
- area: personal
- folder: whereami
- url: /whereami
- summary: One button that gives your exact coordinates, plus a compass for the sun, shade, the moon and faraway places, and a trial tide table for Phu My Hung, for use on a phone.
- last: 2026-12-29 The tide graph can be dragged and stretched. Before that, added a Tide tab for Phu My Hung (trial, fitted to 31 days of gauge readings). Before that, Shade is now a moving picture with a time slider and any height, and every arrow is a real direction. Before that, golden and blue hour, and Shade, Moon and Places tabs. Before that, the Compass and sun tab, then fixed the compass on Android (permission, then readings that never arrived) and added unblocking steps, and a Sun now arrow. Before that, 2026-12-28 built and put live, with copy-ready formats for Google Maps, AI chats, spreadsheets, GPS units, GeoJSON and GPX.
- functional: nothing
- features: Sam to try it on his phone, and to check the tide times against the river until mid January
- added: 2026-12-28

## City walks
- status: works
- area: personal
- folder: walks
- url: /walks
- summary: Maps of places where something happened, on today's streets. The front page is a list of cities: Auckland (113 sourced events and a walk maker), Ho Chi Minh City (134 dots, most not checked yet) and Huế (22). Each city opens on a map of all its dots, with its planned walks in a list: Devonport, southern Saigon by motorbike, and the Battle of Huế 1968.
- last: 2027-01-01 added the GoatCounter visit counter to every walks page. Same day: front page became a list of cities, each opening on all its dots. All the Ho Chi Minh City places went up, marked as not checked yet. Before that (2026-12-31) two rounds of leads for that city.
- functional: nothing
- features: Decide on planned walks for each city (crime, everything, District 1, District 7); Check the facts of the Ho Chi Minh City places; Find the 17 Ho Chi Minh City spots still missing; Try the walk maker on a real walk; Go through the confirm-later list; Finish the held Auckland crime events; Fix the Rīria pin in Devonport; Walk the route in Huế and correct it; Ride the southern Saigon route and correct it; Walk the Devonport route and correct it
- added: 2026-12-26

## Who's In, Who's Out
- status: needs-work
- area: personal
- folder: whosinwhosout
- url: /whosinwhosout
- summary: NZ 2026 election MP predictor from polls and electorate results.
- last: 2026-10-30 per-seat overrides shipped. Election day 7 Nov 2026.
- functional: Post-election update: add final results, then either automatic polling or dormant mode until the next election (decide).
- features: Review medium and low confidence seat mappings; V2 ideas in the brief (Māori polling, Monte Carlo, map)

## BM portal
- status: works
- area: work
- folder: bm
- url: /bm
- summary: One-stop IB BM site organised by what the student is doing (Learn, Remember, Practise and write, RatIBro, IA, Explore). Unlinked, noindex.
- last: 2026-12-20 Reading tab added (topic-filtered articles fed from the Obsidian vault; shared /reading/reading.js; econ/reading.json is generated). 2026-12-08 home: search box, need tiles, ten-minute buttons, IB2 revision linked. 2026-12-04 shell and tool copies under a shared portal bar.
- functional: Reading tab stays empty until the SITE_PUSH_TOKEN secret is added to samsmasm/notes and notes are flagged publish: true
- features: Stage 3 real integration: IBBM and Busia content, a page per toolkit tool, a permanent toolkit grid, search; Stage 4 review question answers, drafted then checked by Sam; Link from the homepage when Sam says

## Definition Drill
- status: works
- area: work
- folder: definitions
- url: /definitions
- summary: IB style definitions game, Business Management (486) and Economics (793): boards of 3 terms, match the pieces from a shared pool into the boxes under each term.
- last: 2026-11-19 board size choice (2 terms/6 pieces or 3 terms/8 pieces, remembered), header: logo/title to subject choice, subject line back to the subject, Subjects link gone; leaving mid-round keeps checked boards (tested); 132 tests pass. Same day: progress bars (each term's last result, no numbers: strips under subtopics, bars under units), Glossary tab (dots, filters Not yet/Missed/Right/Review again, Clear my progress), small "Report a definition" link to the feedback inbox; browser only by Sam's choice (school data protection); 125 tests pass. Same day: each board now has 2 spare (distractor) pieces from nearby terms, so 8 pieces for 6 boxes; 102 tests pass. 2026-11-18 round lengths now 6, 12, 18, All. Same day: every picked term is asked before any repeats (remembered in the browser). Same day: students can mark terms "Review again" (saved in the browser per subject; start page offers Whole course or one unit of saved terms, plus a list). Same day: flagged terms (BM 55, Econ 64) tagged "subject to review" for students. Same day: Economics added (793 terms, /definitions/economics/), landing page at /definitions picks the subject, BM moved to /definitions/business/; homepage Econ and BM menus, panels and /find link each; 74 tests pass. Econ bank still has 64 review flags and 61 possible duplicate pairs for Sam. 2026-11-17 linked from homepage Business menus and /find; Sam called it done for now. Same day: whole bank live (units 1-5 plus Toolkit and concepts, 486 terms), Whole unit SL / HL buttons, folding subtopics. 64 browser tests pass. 55 terms still flagged review in all.json.
- functional: nothing
- features: Sam to review Econ review flags and duplicates in the vault, then reimport; Sam to try it with a class; mirror to work site

## Grill
- status: works
- area: work
- folder: grill
- url: /grill
- summary: Graph drill for IB Econ diagrams (government intervention, externalities, minimum wage, PED and revenue): draw, label, shade, effects, HL calcs.
- last: 2026-11-16 added free trade drills (4.1 Imports and Exports: Pe, Qe, Pw, Q1, Q2) in a new section; before that the fall in the demand for labour drill (DL₁ → DL₂, W₁/Q₁ → W₂/Q₂) under 2.3 Markets; before that, section headings on the home grid (2.3 Markets, 2.5 Elasticity, ...) now start a mixed drill of just that section, so classes can avoid untaught topics; "Min. wage" label and SL reading only on the PED row both confirmed. Earlier the same day added change in demand and change in supply drills (2.3), put the home grid in syllabus order with guide numbers, fixed the grid running off phone screens; earlier the same day added minimum wage (We, Wmin, DL, SL) and PED and total revenue (P₁/Q₁ to P₂/Q₂) drills, after listing every diagram in the IB guide and agreeing labels for shifts and trade graphs. 2026-11-12 added the four externalities (+ All four mixed row) with full/partial tax and subsidy, quota, regulation, direct provision, education/advertising; then Sam's fixes: MSC no longer gives away the full-tax draw answer, every area is tappable in externality shading, quota graphs label Pc, and the mixed row deals types from a shuffled deck. Same day: fixed a hidden label box (student report: D's box sat under the ceiling box on some markets) plus slightly overlapping top boxes; overlap test added. 2026-10-29 prototype live for a test.
- functional: nothing
- features: Check externality drills (esp. regulation as MSC moving toward MPC); Try tapping a section heading (drills only that section); Check the fall in labour demand drill (row name, shading wording, sticky-wage question); Check the free trade drills (exports line is named "World price", not "S world"); Say "do the next steps" for the next graphs: 4.2 trade protection (tariff, quota, subsidy), then exchange rates, AD/AS (list in grill/CLAUDE.md); Your own imagery; Confirm Pmax/Pmin labels; Link from /tools and /find (homepage done)

## ShiftWork
- status: works
- area: work
- folder: graphs
- url: /graphs
- summary: Economics graph maker, v2 live since 25 October.
- last: 2026-11-12 subscripts everywhere, Save and Save as. 2026-10-29 numbered axes.
- functional: nothing
- features: Answer the offered fix: after loading a template or Clear diagram, Save overwrites the last opened Drive file; Free points and shaded areas don't follow when curves move; Future ideas at the end of graphs/PLAN.md

## Samples
- status: works
- area: work
- folder: samples
- url: /samples
- summary: IB Econ model answers revealed step by step (hint, prompt, starters, blanks, full text).
- last: 2026-11-10 subsidy 10-marker added (mirror of indirect tax, not checked). 2026-11-08 price floor part (a) synced again (price stability point) and marked checked by Sam, warning now only above part (b); earlier: indirect tax answer, Back button, Not checked boxes.
- functional: nothing
- features: Check poverty, carbon tax and price floor part (b), then remove their "Not checked by Sam" boxes; more samples (global economy is empty)

## IBBM
- status: works
- area: work
- folder: ibbm-src
- url: /ibbm
- summary: I Beat Business Management: IB BM notes and activities by syllabus sub-unit, built from Sam's slides.
- last: 2026-11-12 added 2.5 organisational culture (HL), 5.6 make or buy, 2.4 training methods.
- functional: nothing
- features: Check the "pending teacher review" parts of 2.5 (gods detail, ways to reduce a clash, Hofstede) and the 5.6 AI start-up case text; Labour turnover in 2.1; Appraisal and recruitment once taught; 2.6, 2.7, 5.7, 5.9 when there are materials

## bmgrind
- status: works
- area: work
- folder: bmgrind
- url: /bmgrind
- summary: IB BM exam practice (was ibgrind): 60 original cases (15 per paper), 642 questions, class code entry, presets and builder to pick topics.
- last: 2026-11-11 paper structure corrections live: P1 May 2026 layout (Paper C), every P2 Section A set 2+6+2, P2 Section B at most 2 calc marks, 10-mark caps shown, P3 850-word limit; checker and specs updated. 2026-11-07 renamed from ibgrind; help tabs; Print paper includes typed answers. Not yet given to classes.
- functional: nothing
- features: Step-ladder markschemes for constructed items, plus new decision trees and cash-flow forecasts in P2 Section A; Stacked bar and pie chart drawing; Fix remaining Paper 2 realism (no unused tables, more HR); Class codes for real classes and hand out; Refine the site from feedback; Exam guidance pages; AI feedback with class-code daily limits; More cases after feedback; Maybe a teacher view (codes, reports) later; Rename GitHub backup repo to bmgrind-private

## RatIBro
- status: works
- area: work
- folder: ratibro
- url: /ratibro
- summary: IB Finance revision app for about 40 students: definitions, calculations, statements.
- last: Statements page built.
- functional: nothing
- features: SL/HL toggle; Spaced repetition for vocab; Teacher class heatmap and CSV; understanding.html conceptual checks

## Report comments
- status: works
- area: work
- folder: reports
- url: /reports
- summary: Report comment generator: comment banks assembled into one comment per student. In use; the rebuild is Report comments v2.
- last: 2026-12-13 Approve toggle on each comment card (locks it); Copy gives preamble plus comment only. 2026-12-07 Clear all students. 2026-06-04 CSV export and multi-class view.
- functional: nothing
- features: Decide whether to build the paid version (monetisation plan note); Retire it once v2 is proven

## Has it popped?
- status: works
- area: work
- folder: hasitpopped
- url: /hasitpopped
- summary: AI bubble dashboard: 8 traffic-light signals and 24 AI stocks.
- last: 2026-12-13 added to /econ (Real world). The daily update has been committing data.json every weekday (latest 2026-12-12). 2026-11-07 daily update workflow added on GitHub (runs 22:30 UTC Mon-Fri); data refreshed by hand to 6 Nov; first automatic run not yet confirmed.
- functional: nothing
- features: Quarterly manual.json update after earnings (Amazon Q3 2026 capex still missing); Link from an index

## Riddles
- status: works
- area: work
- folder: riddles
- url: /riddles
- summary: Probability riddles: guess, watch a simulation, say what you saw, then the answer. Grade 9 up.
- last: 2026-11-22 linked from the homepage (new Maths menu and panel). 2026-11-13 feedback form (app "riddles" in /feedback) and GoatCounter added; no hand-picked runs (truly random or exactly expected); played Three doors and Infinite money; Sleeping Beauty rewritten. Run riddles/stamp.py before each commit.
- functional: nothing
- features: Sam to keep playing and give feedback; add to /find and an index (ask first)

## MOA
- status: works
- area: work
- folder: moa
- url: /moa
- summary: Modern Origin Archive: the in-use Grade 9 FMW 1990 to 2015 research project hub, retro Windows 9x look.
- last: 2026-08-29 last changes. Core pages done: today, docs, rq, sources, argmap, big6, guestbook, music.
- functional: nothing
- features: Four stub pages were never filled (justifying, narrative, reflecting, timeline): fill or remove them; Decide whether MOA26 replaces it

## Imperialism in Asia guide
- status: works
- area: work
- folder: asia
- url: /asia
- summary: FMW grade 9 documentary guide: Big 6 stages, content, exemplar, rubric, starter sources.
- last: 2026-10-27 Finding voices built; peer tab hidden.
- functional: nothing
- features: Rebuild the exemplar with citations from the project books; Check the whole site for cognitive overload; Improve the Evaluation stage; Add due dates when known

## Macro unit slides
- status: works
- area: work
- note: Projects/Macro/Macro unit CLAUDE.md
- summary: IB Econ macro unit slides reworked lesson by lesson (rework and radical versions).
- last: 2026-11-21 Stage 4 done: decks for L01 to L29 in ~/Documents/macroclaude/Output.
- functional: nothing
- features: Stage 5 coherence pass; Open questions in the vault note (which L07 version, circular flow doc fix, lessons tight for 80 minutes); Check the flagged figures before teaching each lesson

## Weather
- status: works
- area: personal
- folder: weather
- url: /weather
- summary: Sam's everyday weather app: quick glance for the last city viewed, saved cities, 7 days, then each of eight models side by side.
- last: 2026-12-25 city choice is now a dropdown with saved cities inside; repeated figures removed; new model table (average, each model, spread, difference from average) for all 7 days; hourly graph is taller, with temperature lines, and swipes to tomorrow and the day after; statements of how far the models agree.
- functional: nothing
- features: Use it daily and note what is missing; Decide where to link it (kept off the indexes for now)

## Idea network viewer
- status: works
- area: personal
- folder: notes
- url: /notes
- summary: Network map, articles, timeline and sources from Sam's node notes; private sets load from the notes repo with a token, public sets load from Load or a direct link.
- last: 2026-11-13 star in the key makes a type stand out (big dots, bold labels). Also today: Topics menu (chosen subtopics + 0 to 3 steps beyond, by syllabus field), colour key works as a filter. Also today: search button, collapsible colour key (bottom left), tap motion settles about 3x quicker (new friction/settle/camEase settings in CONFIG). Earlier the same day, public sets: "Public notes" list under Load, direct links (?set=slug), IB BM Unit 2 HR published at /notes/?set=bm-hr (164 nodes).
- functional: nothing
- features: Review the provisional HR nodes (all faded until reviewed); publish other units as they are made

## Racecar
- status: works
- area: personal
- folder: racecar
- url: /racecar
- summary: Evolving polygon cars: the whole population races, the best breed, on sprint, hill, ski jump and rough terrain.
- last: 2026-11-11 racecar2 arena merged into /racecar: wheel heredity fixed, background evolution on worker threads, new rough track each generation, designer rebuilt, Option B look.
- functional: nothing
- features: Evolved "driver" brain for throttle and mid-air leaning (only if wanted)

## Amoeba
- status: works
- area: personal
- folder: amoeba
- url: /amoeba
- summary: Amoebas eat, split and mutate in a dish; change food, water thickness, rot and mutation and watch what evolves.
- last: 2026-11-13 rebuilt: fixed-size world (about 100 alive, no extinctions vs about 7 before), gene ceilings, water thickness and food rot sliders, fast forward (about 240x), history graph, Option B, shared sim.js with tests; index1 retired. Rot found to be history-dependent (Sam spotted speed dropping).
- functional: nothing
- features: Targeted review of amoeba/REVIEW.md by a stronger model (sense ignores its cost, rot doesn't reward speed, size gene is dead, only one strategy ever); decide whether to add to /experiments and /find

## Cat Jump
- status: works
- area: personal
- folder: catjump
- url: /catjump
- summary: Storybook runner game for Sam's daughter.
- last: Phases 1 to 3 shipped (fish, yarn ball, cloud platforms).
- functional: nothing
- features: Phase 4: medals (10s, 30s, 60s) and unlockable cat hats

## Turtle Artist
- status: works
- area: personal
- folder: turtle
- url: /turtle
- summary: Turtle graphics for 6 to 9 year olds: click-to-add commands, loops and angles.
- last: 2026-07-19 Phase 1 built.
- functional: nothing
- features: Phase 2 mandala and pattern painter; PNG export

## GPS Fixer
- status: works
- area: personal
- folder: mapping/gpsfixer
- url: /mapping/gpsfixer/
- summary: Repair GPS dropouts in a GPX file by redrawing the route, all in the browser.
- last: Round 1 live; 2026-11-07 added to the homepage Tools menu.
- functional: nothing
- features: Round 2: smarter drift detection (needs real Strava files); Round 3: timing and stops in gaps

## BM revision
- status: check
- area: work
- folder: bmrevision
- note: Projects/BM revision/BM revision.md
- url: /bmrevision
- summary: Temporary self-guided IB2 BM revision site for the 25 and 30 November lessons: RAG checklist, topic cards, KOTO decision trees and critical paths, toolkit grid.
- last: 2026-12-03 practice questions moved into the page as #practice (72 questions, a one-button 28-mark practice paper). 2026-11-22 toolkit grid is now step 3 (Wednesday, before KOTO), Business bank its own tab. Same day: tab bar like econrevision (Home, RAG, Topic cards, KOTO menu, Targets, Helpers menu); "Before 2 December" renamed Targets with the priorities list at the top; data tables scroll on phones. Same day: RAG buttons in real red/amber/green; live "Your priorities" list under the RAG (reds, then ambers). Same day: home tiles replaced by a numbered path diagram (Wed: RAG, topic cards; Mon: IA, KOTO a-e, more cards, Before 2 December) with dotted helper boxes (Business bank, KOTO case, Toolkit grid) and done ticks; decision tree key; Tools and recommendation planning boxes. Earlier same day: mind map Drive folder and Google Doc backup linked; restyled in the sophisticated look, IBBM notes links on each subtopic (and each of the 7 Ps), live at /bmrevision.
- functional: nothing
- features: The exam was 2 December: unlink it from the homepage and retire it, or move the toolkit grid and practice questions into /bm for good; test the copy buttons in Google Docs

## Econ revision
- status: check
- area: work
- folder: econrevision
- note: Projects/econ-revision/Econ revision website brief.md
- url: /econrevision
- summary: Temporary self-guided IB1 Econ Semester 1 revision site for the 25 and 30 November lessons: RAG checklist, graph checklist, tricky differences, 10-markers, targets.
- last: 2026-12-01 practice.html (61 practice questions for 2 December) and homepage links. 2026-11-22 "Your priorities" (checklist reds then ambers) now at the top of Targets. Same day: home is now a numbered path diagram (Wed: checklist, graphs 1-6, fix a red; Mon: tricky, graphs 7-11, 10-marker, targets) with IBEcon and /samples helpers and done ticks; RAG buttons in real colours. Earlier same day: restyled in the sophisticated look, IBEcon links per subtopic and graph group, structures button goes to /samples, backup link goes to the Google Doc version; live at /econrevision.
- functional: nothing
- features: The exam is over: unlink it from the homepage Economics menu and panel and from /econ, or keep the practice questions somewhere permanent

## Then and Now
- status: check
- area: work
- folder: thenandnow
- url: /thenandnow
- summary: FMW (Grade 9 history) reading list by unit: one sentence, year and link per article, fed from the Obsidian vault. Own page, not a portal. Unlinked, noindex.
- last: 2026-12-21 "Read together" pairs (one card, two articles in order; first: the Matilija Dam). Reading map redesigned on all three pages (unit lanes with topic chips and counts; choose a topic to open its articles under the lane, with animated lines to every topic each one connects to; each article once); earlier the same day a first map version; built, sharing the portal Reading display; FMW codes renumbered (1, 2A, 2B, 3 to 8).
- functional: 2 items so far
- features: Link from the homepage FMW menu and panel when Sam is ready

## Econ portal
- status: check
- area: work
- folder: econ
- url: /econ
- summary: One-stop IB Econ site built like /bm: Learn, Remember, Practise and write, IA, Real world. Unlinked, noindex.
- last: 2026-12-20 Reading tab added (topic-filtered articles fed from the Obsidian vault; shared /reading/reading.js; econ/reading.json is generated). 2026-12-13 Explore became Real world (EconNews, Has it popped?, quiz, Exhibit A, Real Economics, NZ inflation). 2026-12-10 stages 1 to 5 built.
- functional: Reading tab stays empty until the SITE_PUSH_TOKEN secret is added to samsmasm/notes and notes are flagged publish: true
- features: Link from the homepage when ready (Exhibit A and Real Economics inside it are still drafts)

## Busia A/B test
- status: check
- area: work
- folder: busia2
- url: /busia
- summary: The long IA guide (/busia) against a short version (/busia2), with quick 1 to 5 questions; ran 18 October to 1 November.
- last: 2026-11-01 test window ended. The assignment switch is still on (students can now switch freely).
- functional: nothing
- features: Read the results at /busia-ab/ and choose long, short or a mix; Then turn AB_ENABLED off and retire the version not chosen

## Hex Stacks
- status: works
- area: personal
- folder: hex
- url: /hex
- summary: Hexagon stacking puzzle for Sam's daughters: random boards that grow as you score, mystery eggs with rainbow tiles or a double points space, and a frog to box in.
- last: 2026-12-28 the frog only arrives where it has room to hop, and each board gets a random mix of the surprises instead of all of them
- functional: nothing
- features: Seasons that change partway through a level (wind, snow); Colour mixing spaces; Hidden pictures and a sticker album
- added: 2026-12-28

## Word machine
- status: check
- area: personal
- folder: 5letters
- url: /5letters
- summary: Five-letter word guessing practice for Sam's daughters: easier, trickier or your own words, reset any time, never plurals.
- last: 2026-12-28 first version added (noindex, unlinked)
- functional: nothing
- features: Remove any odd words the girls come across
- added: 2026-12-28

## Sums
- status: check
- area: personal
- folder: sums
- url: /sums
- summary: Handwritten maths practice for Sam's daughters (5 and nearly 8): name, school year, then a page of activity tiles per year; written answers read on the device (no API).
- last: 2026-12-31 eight more Show me animations (take away back to ten, count up the tables, doubles, clocks in fives, rounding, hop up to a missing number, times and divide by 10, a fraction of a number), 17 in all. Before that, 2026-12-31 Show me animations now wait at each step for Next or a tap anywhere, and there are four new ones (times: use a nearby ten, double and halve; divide: share it out, split it up) with buttons to swap method (share it out opens first). Before that, 2026-12-30 "Show me": short animations of how it works (split a multiplication, make ten first, carrying, breaking up a ten, keeping a see-saw balanced), beside Try again on a wrong card and on the choosing pages, in /sums and /sums2; other numbers than the card, so the answer stays hidden. Before that, 2026-12-22 trial of a new front at /sums2 ("Three sheets"): three sheets a day (one they know, one to work on, one they choose), swap any or open eight drawers of all 40 activities, easier or harder on every sheet, levels that follow each child, a folder of finished sheets as they were written, and a parent report behind a code. /sums is unchanged; see sums2/CLAUDE.md. Before that, 2026-12-22 plan step G1a done: a Year 0 page (first six months of school) with How many? (dice, fingers, things to count to 10) and Number bonds (within 5, dots or numbers), then G1b: Add and take away, Splat, Number patterns and Number lines for Year 0. Then G1c: More or less, Picture patterns, Shapes and Rulers for Year 0, so Year 0 and the whole build plan are finished. Before that, Rulers Year 4 gets Scales in kg and g ("2 kg 300 g"), which mix with the Thermometer. Before that, setup pages show only the Kinds that work with the chosen year (Scales ticked in Rulers Year 4 used to be ignored without saying so; 11 activities had this), and everything ticked is mixed; Place value up to 999,999 hides Blocks instead of a red warning. Before that, Mirror gets Year 4 (line across or diagonal) and Year 6 (two moves, tap where the shape finishes). Before that, plan steps F2b, F2c and F2d done, so Year 6 is finished: Angles (to 360°, missing angles), Clocks (across the hour, timetables), Plot (new: x and y points and rules), Shapes (quadrilaterals, turn symmetry, inside angles), Graphs (line graphs, mean and range), Chance (as a fraction, outcomes). Next is harder Mirror (Years 4 and 6), then G, Year 0. Before that, plan step F2a done (F2 split in four): Area gets Triangle and Volume, Change units gets Year 6 (kg and g, L and mL as decimals). Before that, plan step F1d4 done, so F1 is finished: More or less Year 6 (3/4 or 0.7, 31% or 0.31). Before that, plan step F1d3 done: Money Year 6, Sale ($280 with 25% off: how much off, then what do you pay). Next is F1d4, More or less Year 6. Before that, plan step F1d2 done: Fractions of a number Year 6 (2/3 of 240, 3/4 of a set is 90, percent from 1% to 75%, 75% is 24 so what is 100%). Before that, plan step F1d1 done (F1d split in four): Fractions gets two Year 6 Kinds, Simplest form (18/24 = 3/4 only) and Mixed numbers (2 3/4 as one fraction; 1 1/2 + 3/4). Before that, 2026-12-01 plan step F1c done: Decimals Year 6 (thousandths: 2/5, 3/4, 45/1000 and 3 + 0.4 + 0.007 as decimals, a line from 0.23 to 0.24, + and − to three places, × and ÷ by 10, 100, 1000) and Number patterns Year 6 (negative numbers: below 0 back or forwards, across 0 up or down). Next is F1d. Before that, 2026-11-22 linked from the homepage (new Maths menu and panel). 2026-11-19 plan step F1b done: Times bonds gets a Kind Squares and cubes (7² = ___, ☐² = 49, 3³ = ___); Times and divide Year 6 (three or four digits × two digits stacked, 542 × 12; five digits ÷ one digit with a remainder); Story sums Year 6 (remainder stories where the story decides: round up for vans, round down for full boxes, or what is left over). Next is F1c. Before that, plan step F1a done, first of Year 6 (phase F; F1 split in four): a Year 6 page; new Order (Year 6: sums to work out in the right order, in pairs with and without brackets, 3 + 4 × 2 and (3 + 4) × 2, 5 + 3², (2 + 3)² − 5) and True or false Year 6 (an Order sum against a number or a short sum, with =, ≤, ≥, < and >). Next is F1b. Before that, plan step E2c done, finishing Year 3 (phase E): Map Year 3 ("Go 2 north, 3 east" from a dot on a plain grid, tap where you finish) and Shapes Name Year 3 ("Tap the octagon" among regular triangles to decagons; now in the older default); Name tiles go two by two on a phone. Next is F1 (Year 6 number). Before that, plan step E2b done: new Mirror (Year 3, tap): a 6 × 6 grid with a dashed mirror line down the middle and a blue shape on the left; tap the squares on the right to finish the mirror picture (4 or 6 questions). Before that, plan step E2a done (E2 split in three): Rulers Year 3 gets Scales in kg and Jug in L with marks between the numbers (the reading between two numbers 3 times in 4); Graphs Year 3 asks "Which has the most / least?" on bar graphs (tap a colour). Before that, plan step E1d done, finishing E1 (Year 3 number): Money Make it Year 3 ("Make $35" with the $1 and $2 coins and the five notes, $6 to $199); Clocks Match Year 3 (a face at any 5-minute time, three digital clocks) and a new Kind a.m. or p.m. ("7:30, breakfast" with a small sun or moon, tap a.m. or p.m.). Before that, plan step E1c done: Year 3 fractions. More or less Year 3 gets Fractions (1/12 vs 1/6, 3/8 vs 5/8, each over a bar the same length); Fractions gets a Kind "Add within 1 (Year 3)" (1/8 + 2/8 + 3/8, the default for a Year 3 player); Fractions of a number Year 3 (1/3 of 15, 1/4 of the set is 3, small tables only). Before that, plan step E1b done: complements to 100 for Year 3, Splat Year 3 ("100 altogether, 34 showing" on a hundred square, one blot over the rest) and Number bonds Up to 100 (on the Year 1 to 3 pages, tens cards first, then any number); Add and take away Year 3 mixes in hundreds facts across (700 + 200, 900 − 300). Before that, 2026-11-18 plan step E1a done, first of Year 3 (phase E; E1 split in four): True or false Year 3 (numbers to 1,000 with < >, + − × ÷ with the 2, 3, 4, 5, 8, 10 tables, 12 ÷ 3 = 5 − 2), More or less Year 3 (numbers to 1,000, close table facts, hundreds and tens), Balance Year 3 (to 1,000, all four signs: 217 − ☐ = 105, ☐ ÷ 3 = 8) and Rounding Year 3 (nearest 10 or 100). Before that, plan step D2d done, finishing Year 2 (phase D): new Turns (Year 2, tap: "Which turn was it?" from the arrow before and after, tiles quarter, half, three-quarter, full as arcs going the way it turned; "Where does it point now?" with the turn drawn from the arrow) and Map Year 2 (on the younger tiles: "Forward 3, turn right, forward 2" from an arrow on a plain grid, tap where you finish). Before that, plan step D2c done: Rulers Year 2 gets Scales ("How heavy?", a parcel on a kitchen scale, a round dial numbered in 2s, 5s or 10s, the pointer on a number, "___ g") and Jug ("How much?", a measuring jug numbered the same way, water up to a number, "___ mL"). Before that, plan step D2b done: Halves and quarters Year 2 (tap "Which one shows a third?", "Which one is the same?" for 1/2 and 2/4, "Which coloured part is biggest / smallest?"; written "A third of 12" and the whole from a part, "Half is 5. Altogether?") and Money Make it Year 2 (coins only, "Make 70c", or notes only, "Make $35"). Before that, plan step D2a done (D2 split in four): Picture patterns Year 2 ("Which part repeats?": tap one of three short rows; "What will the 10th one be?": six numbered shapes then the place asked, 8th to 12th) and Shapes Name Year 2 (tap the oval, semicircle, pentagon, hexagon, cuboid, pyramid or cone, always beside a near one). Before that, plan step D1b done, finishing D1: Year 2 on Graphs (a dot plot of colours, and tap "Which has the most / least?" on tally charts, picture graphs and dot plots), Rounding (nearest 10 for numbers to 120, now on the younger tiles, number line by default) and Splat ("24 altogether, 16 showing", two or three blots with the same number under each, totals to 30). Before that, plan step D1a done (D1 split in two; first of Year 2): Clocks Year 2 is o'clock, quarter past and half past only (no "quarter to"), and Match now has Year 2 (quarter and half past faces, traps the next hour and the long hand read as minutes); Add and take away Year 2 adds 7 + 3 + 6, 70 + 20 and 100 + 7; True or false Year 2 (numbers to 120 with < >, 2 + 2 + 2 = 3 × 2), More or less Year 2 (numbers to 120, < = >), Balance Year 2 (18 + ☐ = 17 + 6, ☐ × 5 = 20, 6 ÷ ☐ = 2 on the see-saw). Before that, plan step C4b done, finishing Year 5 (phase C): new Chance (Year 5, tap): a bag of counters, picking ● is impossible, unlikely, even chance, likely or certain; the same on a 0 to 1 line with five marks; Try it ("Pick 20" really picks 20 times, a tally fills, tap which colour came up most; a tie accepts either). Before that, plan step C4a done (C4 split in two): Year 5 on Graphs (clustered bar graphs, two colours for three days with a key: how many more on one day, one colour altogether, tap the day with more; grouped tables of long jump or throw in bands: how many less than 2 m, 2 m or more, altogether). Before that, plan step C3c done, finishing C3: Year 5 on Shapes (how many pairs of parallel sides, how many right angles, on quadrilaterals and hexagons; tap which two lines are parallel or perpendicular; pentagonal and hexagonal prisms; new Nets kind: tap the net that folds into the solid shown, for a cube, cuboid, triangular prism, square pyramid or cylinder). Before that, plan step C3b done (C3 now split in three): Year 5 on Area as three new Kinds (L-shapes: perimeter of L, step and T shapes with every side labelled; Same area: tap the rectangle with the same area and a different perimeter; Cube layers: bigger cuboids with the layers drawn apart) and Map (compass moves: "Start at B2. Go 2 north, 3 east", tap where you finish). Before that, plan step C3a done: Year 5 on Angles (Name: tap acute, right, obtuse, straight or reflex; Measure: read a protractor drawn over the angle), Clocks (24-hour time from a face or words such as "quarter past 3 in the afternoon"; How long? between two times in a.m./p.m. or 24-hour, "__ h __ min") and Change units (length: 2 m 35 cm = 2.35 m, 180 cm = 1.8 m, km and m, cm and mm). Before that, plan step C2b done: Year 5 on Decimals (hundredths: hundred squares, a tenth cut into hundredths on a line, 1/4 and 37/100 as decimals, + and − to two places, × and ÷ by 10 and 100), Fractions gets Add different (2/3 + 1/9, pictures cut to the bigger bottom number), Fractions of a number Year 5 (2/3 of 24, 2/5 of a set is 8, and Percent: 10%, 25%, 50%), Money Year 5 (prices like $3.45, total or change, written "$ __ . __"). Before that, plan step C2a done (C2 split in two): Year 5 on True or false (six-digit sums, both sides to work out such as 2456 × 2 = 1228 × 4, decimals such as 0.12 > 0.2, fractions such as 2/3 = 6/9), More or less (the same, plus a new Decimals kind), Balance (999999 − ☐ = 899999, × and ÷ by 10, 100, 1000) and Rounding (to the nearest 1,000, 10,000, 100,000; hundredths to a whole; nearest dollar). Before that, plan step C1 done, first of Year 5: a Year 5 page; Add and take away Year 5 (six digits stacked, two-place decimals across), Times and divide Year 5 (tables to 12, 4 digits × 1, 2 digits × 2, long division with remainders written "69 r 2"), Number patterns Year 5 (11s, 12s, 1,000s to 100,000s, decimal steps, counting back below 0 with the minus printed), Place value up to 999,999. Before that, plan step B4 done, finishing Year 1 (phase B): new Splat (a total, dots in ten frames, some under a grey blot: how many are hiding?, totals 6 to 20) and Halves and quarters (tap the shape cut fairly into halves or quarters; Half of 8 / A quarter of 12 as dots in groups); Money gets Which coin? (tap the 50c coin among coins or notes at real relative size); Rulers gets Which is longer? (pencils starting in different places on a block grid, or towers). All Year 1. Before that, Years instead of ages: "What year are you in?" (Years 0–8, up one by itself every 1 January; old ages converted), home opens on her year's page and ‹ › or a swipe goes to the other years (Years 1–4 so far); an activity opens at the page's year. Progress colours (how recent, how well) proposed, not built. Before that, plan step B3 done (Year 1): new Picture patterns on the younger tiles (a row of shapes repeating in threes with one gap, tap what goes there; shape only, colour only or both), and Shapes gets Name ("Tap the triangle" / cube / cylinder / sphere among four shapes of different sizes, colours and turns). Before that, plan step B2 done (Year 1 on the tap and balance games): True or false, More or less and Balance are now on the younger tiles too, with a Year 1 level (one-digit sentences with dots under the sides; which heap or number to 20 has more or fewer, or "same"; one-digit balance over a see-saw); Clocks gets Match (tap the digital clock for a face). Suggested year is now the nearest year an activity has, and Harder goes to the next one (Year 1 → 4). Before that, plan step B1 done (Year 1 fixes, first of phase B): Times and divide Year 1 is now pictures with no × ÷ signs (bags of dots, or dots shared into empty bags, to 20); Graphs Year 1 stacks the circles in columns and half the cards ask "Which has the most / least?" (tap a colour square); How many? gets a Groups kind (two dice in two colours, up to 10). Before that, plan step A7 done, finishing Year 4 (phase A): new Map (tap a square from its grid reference, or pick where a shape is), Shapes gets Moves (flip, slide or turn an L shape), Money gets Make it (tap coins and notes into a tray to make $5 and 80c). Before that, /sums/review added: the "To check" list with a button per item that opens Sums at that activity already set up (choose a name, then Start); per-device ticks. Report flag (like Grill's) on every Sums page, sending to the feedback inbox as app "sums" with the sheet's questions and writing. Earlier same day, plan step A6b done (Year 4): new Change units (time: 3 weeks = ___ days, 100 minutes = __ h __ min, and back) and Angles (tap: smaller than, a right angle, or bigger, as picture tiles; quarter, half, full turn in degrees). Before that, A6a (A6 split in two): Area gets Odd shapes (whole and half squares on a grid) and Cubes (count the cubes in a drawn cuboid); Rulers gets a Thermometer kind (0 to 40 °C, marks every 1 or 2, answer beside it). Before that, A5 (Year 4): Fractions gets Past 1 (9/8 on a 0 to 2 line or two shapes, "Write it as one fraction") and Add and take away (same bottom number, small pictures over each, totals can pass one); More or less gets a Fractions kind (3/8 vs 5/8, 1/3 vs 1/5, 3/10 vs 0.5); new Fractions of a number (bar model: 1/4 of 28, or 1/4 of the set is 7). Before that, A4: Decimals (tenths: shaded bars, a 0 to 2 number line, 3/10 and 1/2 as decimals, + and − crossing a whole, × and ÷ by 10; answers written in "__ . __" round a printed point), and question counts per activity (6 or 12 almost everywhere, Story sums 4 or 6, 20 only on the original Sums and Missing number; old 20s fall back to 12). Story cards no longer overflow in portrait. Before that, A3: Balance (one box, both sides to work out: 36 + 17 = ☐ + 20), Rounding (nearest 10, 100, 1,000, tenths to whole; number line or just numbers), recipe stories in Story sums (double, halve, × 3, × 4). Earlier: Balance (one box, both sides to work out: 36 + 17 = ☐ + 20), Rounding (nearest 10, 100, 1,000, tenths to whole; number line or just numbers), recipe stories in Story sums (double, halve, × 3, × 4). Before that, A1 and A2 (Year 4): division printed across in Times and divide; dot plots ask most, fewest and spread; whole-dollar shopping with two or three different things; place value to 9,999 (thousands cubes); number lines in 25s, 50s, 1000s; new tap-to-answer cards with True or false (✓ ✗) and More or less (< = >). Earlier, 2026-11-15 step 1 of the plan: name tiles, ages (cakes; Everyone asks each time), activity tiles per age; new How many? and Make 10 (ten frames, read aloud) for 5, Missing number for 8; settings per player per activity. Step 2 done: Number bonds, Teen numbers, speaker on every card (age 5), reader retrained to recognise backwards digits (count as right, shown and said), bigger reading, no line under ten frames. Choices asked every time, per girl; Mark marks every card with writing. Step 3a: Arrays, Place value, Number lines for age 8; then Area, Times bonds, Fractions (she found the first set straightforward, so harder defaults); Times grid (Sam's design: drag each number to its cell in a 1–12 triangle grid). Then: NZ curriculum Years 1–4 summarised in sums/CURRICULUM.md; mock of years instead of ages at /sums/mock/ (home = her year's tiles with 1–4 steps on each, Keep going row, Map page: skills down, years across). Clocks (Years 1–4: o'clock, half and quarter, 5 minutes, any minute; face or words) and Money (Years 1–3: whole dollars, coins or notes, dollars and cents; how much or change) for both girls, with a two-blank reader ("3 : 15", "$2 and 50 c"). Then Number patterns, Doubles and halves, Story sums (Years 1–3), and Sums split by year into Add and take away and Times and divide (Years 1–4; original Sums keypad tile kept). Then Graphs, Shapes, Rulers (Years 1–3; simple pictures, block colours where they help: graph categories are colours). Ages now 4–11, only a suggested start: age → NZ year (age − 4), each activity opens at that year (capped at what's built) with a green dot on it. Fractions reader made forgiving after Sam found it missed writing (big top numbers, own line, stacked, slash); same for Clocks and Money (own colon or point, one-run writing, $ and c). Working area (bottom/right third, Undo, Clear, Hide), Delete for records (double-click proof), front screens scroll the page (Firefox scroll fix). Year 4 for every year activity; Year buttons show "Year 1" apart from the example; graph circles; reading safety (remeasure at pen-down, never ignore all writing, errors shown) since Sam's device read nothing on Fractions, Clocks, Money (not reproduced here). Finish panel: tick and colour burst, Perfect!/All done!, time, then Another sheet / Harder: Year N / Choose something else
- functional: nothing
- features: try the Show me animations with both girls; try /sums2 with both girls (Year 1 spoken version, the three, the drawers, handwriting in the folder) and pick its name; check the school years Claude gave twelve activities (PATH in sums2/src/levels.js); sign-in so a child's place follows them between devices; work through unisam.nz/sums/review on the tablet and flag what goes wrong; 2026-11-16 CURRICULUM.md re-checked against the Oct 2025 PDFs, now Years 0–6, with "Out of step" notes; step-by-step build plan now in sums/CLAUDE.md ("make the next step"), year order 4, 1, 5, 2, 3, 6, 0, 22 steps; try True or false and More or less on the tablet (tile size, taps with a finger); try Balance, Rounding and Decimals on the tablet (does writing either side of the printed point read right?); try the new fraction kinds and Fractions of a number on the tablet; try odd shapes, cubes and the thermometer on the tablet; try Change units and Angles on the tablet; try Map, Moves and Make it on the tablet; try the B1 and B2 Year 1 changes with the 5-year-old; try Picture patterns and Shapes Name with the 5-year-old; try Splat, Halves and quarters, Which coin? and Which is longer? with the 5-year-old; try remainders, Year 5 big numbers and patterns below 0 on the tablet; try Year 5 True or false, More or less, Balance and Rounding on the tablet; try Year 5 Decimals, Add different, Fractions of a number and Money on the tablet; try Year 5 Angles, 24-hour Clocks, How long? and length units on the tablet; try Year 5 L-shapes, Same area, Cube layers and compass moves on the tablet; try Year 5 Shapes (parallel, right angles, lines, prisms, nets) on the tablet; try Year 5 clustered bar graphs and grouped tables on the tablet; try Chance (words, 0 to 1 line, Try it) on the tablet; try the Year 2 Clocks, True or false, More or less, Balance and Add and take away; try Year 2 Graphs, Rounding and Splat; try Year 2 Picture patterns and Shapes Name; try Year 2 Halves and quarters and Make it; try Year 2 Scales and Jug (numbers big enough on the phone?); try Turns and Year 2 Map with the 5-year-old (arc tiles readable? turns from the arrow's way, not the page?); try Year 3 True or false, More or less, Balance and Rounding on the tablet; try Splat Year 3 (hundred square big enough on the phone?), Number bonds up to 100 and 700 + 200 facts; try Year 3 fractions (More or less over bars, Add within 1, Fractions of a number); try Year 3 Make it, Clocks Match and a.m. or p.m. (sun and moon a help?); try Year 3 Scales (kg) and Jug (L) with marks between the numbers, and bar graph most / least; try Mirror on the tablet (squares big enough on the phone? left half clearly given?); try Map Year 3 and Shapes Name Year 3; try Order and True or false Year 6 (² big enough? answers to 200 too big?); try Squares and cubes, Times and divide Year 6 and remainder stories (² big enough? five-digit division fits?); try Decimals Year 6 (room for three digits after the point?) and Number patterns Year 6 (is the printed minus fine?); try Fractions Simplest form and Mixed numbers; next is F1d2 (Fractions of a number Year 6), then Money Sale and More or less Year 6; separately, wire the big grid (mock map) into the real page, starting at her suggested year column (15–19 tiles a girl now); try it on the tablet and see which digits it misreads; word problems; also suggested: rounding, breaking numbers apart, patterns, rulers, bar models; ages 6 and 7; add to /experiments kids' games (ask first)

## Circle inversion map
- status: check
- area: personal
- note: Projects/Circle inversion map/CLAUDE.md
- url: https://claude.ai/artifact/4CXx457HJYkmSXfeuuqyG5
- summary: Pick a circle on a map and see the world turned inside out by circle inversion (like the OS "Turning Britain inside out").
- last: 2026-11-19 built in one session and published as a claude.ai artifact; not on unisam.nz.
- functional: nothing
- features: Put it on unisam.nz; Roads and terrain layers

## Talkonomics
- status: idea
- area: work
- note: Projects/Talkonomics/CLAUDE.md
- url: talkonomics.com
- summary: Teacher-facing site for your business and economics materials, copied from unisam.nz.
- last: 2026-11-02 planning chat: four workstreams.
- functional: Technical setup: second repo, copy Action, domain.
- features: Copyright audit; Branding and shared CSS; Navigation and catalogue

## FMW textbook replacement
- status: works
- area: work
- folder: fmwtext
- url: /fmwtext
- summary: Replace the out-of-print Grade 9 FMW textbook: 37 homework readings from two open textbooks for 2027-28, as a website with the reading beside the questions and as a printed student book.
- last: 2027-01-01 short source line ("This is an excerpt from...") at the top of every reading; 2026-12-23 reading website added at /fmwtext (noindex, not linked); its look written up as Option C in AESTHETIC.md; new tab icon (globe on two blocks); the whole project (workbook, printed book, Word files, teacher notes, fact check log, planners, build scripts) added to the folder, with a full CLAUDE.md.
- functional: nothing
- features: Fix the known copying slips once Sam says so (list in fmwtext/CLAUDE.md); Colleagues' comments on the printed book; Decide when students get the link

## Tracker and Obsidian coordination
- status: idea
- area: personal
- note: Projects/Project tracker display.md
- summary: Work out a tidier way of coordinating between the tracker and Obsidian.
- last: 2026-12-13 the tracker went public and static: projects.md now lives in samsmasm.github.io and a GitHub Action builds the page from it. It is still kept in line with ~/notes/Projects/ by hand.
- functional: Decide how they should share project info (e.g. a few frontmatter lines in each vault project note).
- features:

## Custom Wikipedia subset builder
- status: idea
- area: personal
- note: Projects/Custom Wikipedia subset builder.md
- summary: Choose breadth and depth of Wikipedia per topic, see the size, download an offline bundle.
- last: 2026-10-20 idea note.
- functional: Everything: not started.
- features:

## Auckland traffic simulator
- status: idea
- area: personal
- note: Projects/Auckland traffic simulator.md
- summary: Auckland Harbour Bridge corridor traffic through a day; add or delete a road and see the flow redistribute.
- last: 2026-12-04 brief written.
- functional: Everything: not started.
- features:
