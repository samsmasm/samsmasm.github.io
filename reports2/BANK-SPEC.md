# Comment bank: what reports2 needs

For whoever is writing the real comment bank (a person or another Claude session). The finished bank goes into `bank.js` (replace the placeholder array), or can be loaded from a file in the app: step 1, Comment banks, "Load a bank file".

## What a bank is

A bank is a list of CATEGORIES. A category is a group of choices the teacher ticks for a student (for example "Effort", "Next steps"). Each choice (OPTION) has a short button label and the wording that goes into the comment. The teacher can add, remove and reorder categories in the app, so a first version does not need to be perfect.

Banks are per subject. One file can hold several banks (a JSON array), one per subject or class.

## Format

```json
{
  "class_codes": ["ECON"],
  "meta": { "version": "3", "subject_label": "IB Economics", "skills_phrase": "economic concepts and analysis", "max_chars": 500 },
  "categories": [
    {
      "id": "effort", "label": "Effort",
      "select": "one", "mode": "sentences", "drop": null,
      "options": [
        { "id": "consistent", "label": "Consistent", "text": "[NAME] puts in steady, consistent effort." }
      ]
    },
    {
      "id": "steps", "label": "Next steps",
      "select": "many", "max": 3, "mode": "list", "drop": 3,
      "lead": "[NAME] would benefit from",
      "options": [
        { "id": "read", "label": "Read widely", "text": "reading more widely around the topics studied" }
      ]
    }
  ]
}
```

### Fields

| Field | Meaning |
|---|---|
| `class_codes` | Class names (from the student list) that use this bank automatically. May be empty. |
| `meta.skills_phrase` | 4 to 8 words, fills `[SUBJECT_SKILLS]`. |
| `meta.max_chars` | The school's limit for one comment. The app warns at 80 percent and offers "Shorten to fit" above it. |
| `categories` | In the order they appear in the comment and on screen. |
| `select` | `one` (tick one) or `many` (tick several, `max` says how many). |
| `mode` | `sentences`: each ticked choice is its own sentence. `list`: choices are phrases joined into one sentence after `lead`, with optional `tail`. `first`: only the first ticked choice (in list order) is used, so put the most important first. |
| `drop` | `null` means never removed when shortening. Otherwise a number; the bigger the number, the sooner it goes. Lists lose extra items first, then whole categories go. |
| `group` (optional, on a category) | Which part of the comment it belongs to: `class` (effort and class disposition), `academic` (academic performance) or `none` (after both). The first two can swap places for any student, so their sentences must not refer to each other. Guessed from the name if left out. |
| `off` (optional, on a choice) | `true` hides the button when ticking but keeps the wording. |
| `combos` (optional, on a category) | Special wording when particular choices are ticked together, keyed by sorted ids joined with `+`, for example `"group+quiet": "..."`. |
| `pairs` (optional, on the bank) | Combined wording for two categories at once, for example understanding x effort. Editable in the app under the categories. `{ "cats": ["performance","workEthic"], "texts": { "strong+diligent": "..." } }`. Only used when exactly one choice is ticked in each. Across the `class` and `academic` groups it is only used for choices with no wording of their own. |
| `short` (optional, on a choice in the opening category) | The opening cut to its first clause, no full stop: `[NAME] has been quiet and focused`. A quality is joined on to it. |
| `blend_into`, `blend_join` (optional, on a `list` category) | Say these choices inside another category's sentence: the id of that category, and the joining words, for example `"approach"` and `"and has shown"`. |
| `alts` (optional, on a choice; on `pairs`, keyed like `texts`) | A list of other versions of the wording. The tool picks whichever repeats least in each comment. |
| `leads` (optional, on a `list` category) | Other ways to start the sentence. Every phrase must read correctly after each. |

Placeholders: `[NAME]` `[THEY]` `[THEY_CAP]` `[THEIR]` `[THEIR_CAP]` `[THEM]` `[SUBJECT_SKILLS]`. Students can be he, she or they, so never write "he" or "she" directly, and never start a sentence with `[THEIR]` or `[THEY]` (use the `_CAP` forms there).

## What I would like in a first real bank

1. Categories (suggested, change freely): approach in class (3 to 4 choices), understanding (4), effort (4), standout qualities (5 to 7, list mode, `drop` high), next steps (8 to 10, list mode, subject-specific ones for reading and current events), progress (1), predicted grade or outlook (3 to 4, `drop` null).
2. About 15 to 30 words per sentence. A typical comment with one choice per category should come to about 70 to 80 percent of `max_chars`.
3. Warm, strengths-based wording: weaknesses framed as next steps. Avoid "is distracted", "needs to try harder".
4. Use the student's name two or three times in a comment, and avoid consecutive sentences that start with the name.
5. Give each category its own words: the sentences sit side by side, so a key word used in two categories gets repeated.
6. No em dashes. Commas, semicolons or new sentences instead.
7. Original wording, not copied from course documents.
8. Every `id` unique within its category; labels short enough for a button (about 2 to 4 words).

The app's Edit screen checks the bank and flags unknown placeholders, empty wording, missing full stops and sentence-start problems, and shows the longest comment the bank could make.

## Old banks (version 2)

The older tool's banks (with `opening`, `performance`, `qual_phrases`, `next_steps` and so on) can be loaded as they are. The app converts them to this format: openings per disposition, the double-disposition wording, the 4 x 4 understanding and effort wording, qualities, next steps, progress and predicted grade all carry over. The old quality-specific opening sentences (for example "quiet and analytical") carry over as `blends` on each approach, and are used when that quality is ticked.
