# BM portal, `/bm`: plan

Agreed with Sam on 2026-12-04. A one-stop portal for learning IB Business Management, usable by any student or school, with **no weekly updating**. Organised by what the student is doing, not by syllabus and not by week. Deep integration is preferred over a page of links to old sites.

## Structure

| Tab | Contents |
|---|---|
| Home | Three review questions, then a "Got ten minutes?" row (Birds of a Feather, Definition Drill, BusiNews). Nothing else: Sam does not want it crowded |
| Learn | IBBM notes, Business Management Toolkit, You're the Boss, Stock Shock |
| Remember | Definition Drill, Birds of a Feather (its main home), toolkit grid |
| Practise and write | Exam technique, Slop Study, BM samples (later), bmgrind (later) |
| RatIBro | Kept whole, as its own tab. Not merged with bmgrind or Definition Drill |
| IA | Busia (tab is called "IA") |
| Explore | BusiNews, case studies, Newbiz |

## Decisions

- Review Questions stops being a separate entry; its questions become the front page. Keep a full-screen classroom view (`/qreview`) reachable.
- The bank holds **questions only, no answers**. Answers would need drafting and Sam's checking.
- bmgrind: keep space, but do not show it publicly until Sam is ready. Its case bank stays private.
- BM samples: later, reusing the `/samples` step-by-step format, probably at `/samples/bm/`.
- Future: "Where am I at?" quick quiz (recall plus short application questions; a signal only). Possible calendar with no dates to maintain.
- Out: marketinghub (superseded by IBBM), ibnews.
- RatIBro: leave its workings, sign-in and saved progress alone.
- Moving tools must not strand saved browser progress, and old addresses must keep working or redirect.

## Stages

- [x] 1. Shell at `/bm`, unlinked and noindex, linking to the existing tools
- [x] 2. Tools copied into `/bm/<tool>/` with a shared portal bar (originals untouched). Common look beyond the bar is not done
- [ ] 3. Real integration: IBBM and Busia content, toolkit pages (a page per tool), permanent toolkit grid (now inside the temporary `/bmrevision`), search
- [ ] 4. Review question answers, drafted then checked by Sam
- [ ] 5. Link from the homepage when Sam says so

## Models

Opus for shared layout, sign-in or saved-progress work and drafting answers; Sonnet for moving and restyling pages; Haiku for link checks. Subagents only when Sam asks.

## Copies (stage 2, 2026-12-04)

The portal is an experiment, so nothing outside `bm/` is edited. `python3 bm/build.py` rebuilds every copy from the originals; **never hand-edit the copied folders**. Rerun it after changing an original (copies do not update themselves). `bm/bar.css` styles the one thin bar (same on portal and copies; the unicorn appears only there). `bm/themes/<tool>.css` gives each copy the sophisticated (Option B) look. RatIBro is deliberately not rethemed. Slop Study keeps its neon ridiculousness, in a light day-mode version (Sam). Second navy mastheads are turned into paper headings.

- Same domain, so copies **share saved browser progress and live databases** (RatIBro, game leaderboards) with the originals. Playing or testing in `/bm` is real data.
- BusiNews: only the front page is copied; it reads the live case list, and case pages open in `/businews`.
- Definition Drill: Business Management only.
- Busia: the finished A/B test scripts are stripped.
- Stage 3 content merging may need real forks; decide per tool and stop generating that one.

The bar is fixed to the top of the window on every page. A tool with its own sticky element needs a 44px offset in `bar.css`. BusiNews case and unit pages show under the bar through `bm/view.html`. Rerun `python3 bm/build.py` after editing any css (it stamps the links against caching).

Home now has a search box, six "What do you need right now?" tiles, then the three questions. Search is plain keyword matching in `index.html` over `bm/search.js` (no AI; typos, plurals and `5.5`-style numbers work). `python3 bm/build_search.py` regenerates `search.js`: topic entries come from the IBBM pages and the definitions data, and the hand-written skill and practice entries plus the "words students type" lists (ALIASES, HAND) are at the top of that script. Add words there when a search misses.

## Reading tab (added 2026-12-20)

The Reading tab shows `bm/reading.json` with the shared `/reading/reading.js` (read `reading/CLAUDE.md`). **Never hand-edit `reading.json`**: the vault's Action "Publish portal reading lists" writes it from notes in `~/notes/Resources/` that say `publish: true`. `build.py` does not touch it; it only adds the tab to the bar of every copy.
