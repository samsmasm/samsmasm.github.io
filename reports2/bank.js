/* THE BANK SLOT.
 *
 * Banks listed here are loaded into the app the first time it opens (and offered in the
 * "comment bank" drop-down for every class). To use your own wording, replace the array below
 * with your real bank(s), in the format described in BANK-SPEC.md.
 *
 * The bank below is a PLACEHOLDER with generic wording so the sample class works. It is not
 * meant for real reports.
 */
window.RCG_BUNDLED_BANKS = [
  {
    "class_codes": [],
    "meta": { "version": "3", "subject_label": "Sample bank (placeholder)", "skills_phrase": "core skills", "max_chars": 500 },
    "categories": [
      {
        "id": "approach", "label": "Approach in class", "select": "many", "max": 2, "mode": "first", "drop": null,
        "combos": { "group+quiet": "[NAME] works with quiet focus on [THEIR] own and contributes well when collaborating with others." },
        "options": [
          { "id": "quiet", "label": "Quietly focused", "text": "[NAME] approaches the course with quiet focus and thoughtful engagement." },
          { "id": "group", "label": "Collaborative", "text": "[NAME] engages enthusiastically in group work and contributes positively to [THEIR] peers." },
          { "id": "social", "label": "Energetic and social", "text": "[NAME] brings warmth and energy to the class and has a natural ease with [THEIR] peers." }
        ]
      },
      {
        "id": "understanding", "label": "Understanding", "select": "one", "mode": "sentences", "drop": null,
        "options": [
          { "id": "strong", "label": "Strong", "text": "[THEIR_CAP] understanding is strong and [THEIR] skills are applied with confidence." },
          { "id": "secure", "label": "Secure", "text": "[THEIR_CAP] understanding is secure and [THEIR] skills are developing steadily." },
          { "id": "developing", "label": "Developing", "text": "[THEIR_CAP] understanding is developing, and [THEIR] skills are growing with practice." },
          { "id": "early", "label": "Early stages", "text": "[THEIR_CAP] foundations are still being built, and each topic is adding to [THEIR] confidence." }
        ]
      },
      {
        "id": "effort", "label": "Effort", "select": "one", "mode": "sentences", "drop": null,
        "options": [
          { "id": "selfdirected", "label": "Self-directed", "text": "[NAME] takes real ownership of [THEIR] learning." },
          { "id": "consistent", "label": "Consistent", "text": "[NAME] puts in steady, consistent effort." },
          { "id": "prompting", "label": "Needs prompting", "text": "With a little encouragement, [NAME] brings good effort to [THEIR] work." },
          { "id": "varies", "label": "Varies", "text": "[NAME] shows real effort at [THEIR] best, and more consistency will help [THEM] get there more often." }
        ]
      },
      {
        "id": "strengths", "label": "Standout qualities", "select": "many", "max": 3, "mode": "list", "drop": 9,
        "lead": "[THEIR_CAP] work shows", "tail": ", enriching [THEIR] engagement with the subject",
        "options": [
          { "id": "analytical", "label": "Analytical", "text": "analytical depth" },
          { "id": "original", "label": "Original thinker", "text": "original thinking" },
          { "id": "bold", "label": "Bold thinking", "text": "a willingness to take intellectual risks" },
          { "id": "critical", "label": "Critical approach", "text": "a critical approach to ideas" }
        ]
      },
      {
        "id": "steps", "label": "Next steps", "select": "many", "max": 3, "mode": "list", "drop": 3,
        "lead": "[NAME] would benefit from",
        "options": [
          { "id": "read", "label": "Read widely", "text": "reading more widely around the topics studied" },
          { "id": "prep", "label": "Prepare for class", "text": "preparing consistently before each class" },
          { "id": "questions", "label": "Ask questions", "text": "asking questions when something is unclear" },
          { "id": "structure", "label": "Structure ideas", "text": "practising how to structure and develop [THEIR] ideas" }
        ]
      },
      {
        "id": "progress", "label": "Progress", "select": "one", "mode": "sentences", "drop": 6,
        "options": [
          { "id": "strong_progress", "label": "Strong progress this year", "text": "[THEIR_CAP] progress this year has been strong, showing resilience and a real commitment to [THEIR] own development." }
        ]
      },
      {
        "id": "outlook", "label": "Outlook", "select": "one", "mode": "sentences", "drop": null,
        "options": [
          { "id": "high", "label": "On track for a high result", "text": "[NAME] is on track for a high result." },
          { "id": "good", "label": "On track for a good result", "text": "[NAME] is on track for a good result." },
          { "id": "growing", "label": "Working towards a good result", "text": "[NAME] is working towards a good result." }
        ]
      }
    ]
  }
];
