/* THE BANK SLOT.
 *
 * Banks listed here are loaded into the app the first time it opens, and every class starts with
 * the first one. This is the general "Default set", written in Sam's style (December 2026).
 * Format: see BANK-SPEC.md. To change it, edit the JSON below; users who have not edited their
 * copy get the new version automatically next time they open the app.
 */
window.RCG_BUNDLED_BANKS = [
  {
    "class_codes": [],
    "meta": {
      "version": "3",
      "subject_label": "Default set",
      "skills_phrase": "core skills",
      "max_chars": 500
    },
    "categories": [
      {
        "id": "approach",
        "label": "Approach in class",
        "select": "many",
        "max": 2,
        "mode": "first",
        "drop": null,
        "combos": {
          "group+quiet": "[NAME] has been comfortable collaborating with peers and working quietly alone.",
          "group+social": "[NAME] has been an enthusiastic collaborator and a warm presence in class.",
          "quiet+social": "[NAME] has been focused when working alone and warm and outgoing with peers."
        },
        "options": [
          {
            "id": "quiet",
            "label": "Quietly focused",
            "text": "[NAME] has been quiet and focused, thinking things through before sharing a view."
          },
          {
            "id": "group",
            "label": "Collaborative",
            "text": "[NAME] has been a positive, supportive presence in group work."
          },
          {
            "id": "social",
            "label": "Energetic and social",
            "text": "[NAME] has been outgoing and warm, bringing energy and fun to the class."
          }
        ]
      },
      {
        "id": "understanding",
        "label": "Understanding",
        "select": "one",
        "mode": "sentences",
        "drop": null,
        "options": [
          {
            "id": "strong",
            "label": "Strong",
            "text": "[THEIR_CAP] understanding has been excellent, even with the most challenging ideas."
          },
          {
            "id": "secure",
            "label": "Secure",
            "text": "[THEIR_CAP] understanding has been mostly secure, with a few areas to consolidate."
          },
          {
            "id": "developing",
            "label": "Developing",
            "text": "[THEIR_CAP] [SUBJECT_SKILLS] have been growing steadily, with strong moments to build on."
          },
          {
            "id": "early",
            "label": "Early stages",
            "text": "[THEIR_CAP] [SUBJECT_SKILLS] have started to take shape, and more practice will help secure them."
          }
        ]
      },
      {
        "id": "effort",
        "label": "Effort",
        "select": "one",
        "mode": "sentences",
        "drop": null,
        "options": [
          {
            "id": "selfdirected",
            "label": "Self-directed",
            "text": "[THEY_CAP] took real ownership of [THEIR] learning and worked independently."
          },
          {
            "id": "consistent",
            "label": "Consistent",
            "text": "[THEIR_CAP] effort has been steady and reliable all year."
          },
          {
            "id": "prompting",
            "label": "Needs prompting",
            "text": "While [THEIR] effort has been genuine, [THEY] would benefit from taking more initiative."
          },
          {
            "id": "varies",
            "label": "Varies",
            "text": "[THEIR_CAP] strongest work has shown what [THEY] can do, and the aim is to repeat it consistently."
          }
        ]
      },
      {
        "id": "strengths",
        "label": "Standout qualities",
        "select": "many",
        "max": 3,
        "mode": "list",
        "drop": 9,
        "lead": "[THEIR_CAP] work shows",
        "options": [
          {
            "id": "analytical",
            "label": "Analytical",
            "text": "careful, well-reasoned thinking"
          },
          {
            "id": "bold",
            "label": "Bold thinking",
            "text": "a willingness to take risks with ideas"
          },
          {
            "id": "original",
            "label": "Original thinker",
            "text": "a knack for fresh ideas"
          },
          {
            "id": "critical",
            "label": "Critical approach",
            "text": "a questioning approach to ideas"
          },
          {
            "id": "passionate",
            "label": "Enthusiastic",
            "text": "genuine enthusiasm for the subject"
          },
          {
            "id": "curious",
            "label": "Asks good questions",
            "text": "a habit of asking good questions"
          },
          {
            "id": "reflective",
            "label": "Reflective",
            "text": "good self-awareness as a learner"
          }
        ]
      },
      {
        "id": "steps",
        "label": "Next steps",
        "select": "many",
        "max": 3,
        "mode": "list",
        "drop": 3,
        "lead": "[NAME] would benefit from",
        "options": [
          {
            "id": "read",
            "label": "Read widely",
            "text": "reading more widely beyond class"
          },
          {
            "id": "prep",
            "label": "Prepare for class",
            "text": "preparing before each class"
          },
          {
            "id": "questions",
            "label": "Ask questions",
            "text": "asking questions when unsure"
          },
          {
            "id": "structure",
            "label": "Structure ideas",
            "text": "organizing and developing [THEIR] ideas"
          },
          {
            "id": "verbal",
            "label": "Verbal confidence",
            "text": "sharing ideas aloud with more confidence"
          },
          {
            "id": "current",
            "label": "Current events",
            "text": "linking class ideas to current events"
          },
          {
            "id": "feedback",
            "label": "Use feedback",
            "text": "using feedback to improve [THEIR] work"
          },
          {
            "id": "support",
            "label": "Seek support",
            "text": "asking the teacher for help more often"
          },
          {
            "id": "collab",
            "label": "Work with others",
            "text": "working with more classmates"
          },
          {
            "id": "focus",
            "label": "Stay on task",
            "text": "staying with the task when it gets hard"
          }
        ]
      },
      {
        "id": "progress",
        "label": "Progress",
        "select": "one",
        "mode": "sentences",
        "drop": 6,
        "options": [
          {
            "id": "strong_progress",
            "label": "Strong progress",
            "text": "[THEIR_CAP] progress this year has been strong and well earned."
          }
        ]
      },
      {
        "id": "outlook",
        "label": "Outlook",
        "select": "one",
        "mode": "sentences",
        "drop": null,
        "options": [
          {
            "id": "high",
            "label": "High",
            "text": "[THEIR_CAP] prospects for continued success are excellent."
          },
          {
            "id": "good",
            "label": "Good",
            "text": "[THEIR_CAP] outlook for the next stage is very positive."
          },
          {
            "id": "growing",
            "label": "Growing",
            "text": "[THEIR_CAP] confidence is growing, and the next stage looks promising."
          },
          {
            "id": "steady",
            "label": "Steady",
            "text": "[THEIR_CAP] steady progress puts [THEM] in a good position to build."
          }
        ]
      }
    ],
    "pairs": [
      {
        "cats": [
          "understanding",
          "effort"
        ],
        "texts": {
          "strong+selfdirected": "[THEIR_CAP] understanding has been excellent, supported by independent, self-directed effort.",
          "strong+consistent": "[THEIR_CAP] understanding has been excellent, supported by steady, reliable effort all year.",
          "strong+prompting": "While [THEIR] understanding has been excellent, [THEY] would benefit from taking even more initiative.",
          "strong+varies": "[THEIR_CAP] understanding has been excellent, and steadier effort will help [THEM] reach [THEIR] full potential.",
          "secure+selfdirected": "[THEIR_CAP] understanding has been mostly secure, helped by independent, self-directed effort.",
          "secure+consistent": "[THEIR_CAP] understanding has been mostly secure, built on steady, reliable effort.",
          "secure+prompting": "While [THEIR] understanding has been mostly secure, [THEY] would benefit from taking more initiative.",
          "secure+varies": "[THEIR_CAP] understanding has been mostly secure, and steadier effort should consolidate the rest.",
          "developing+selfdirected": "[THEIR_CAP] [SUBJECT_SKILLS] have been growing steadily, driven by independent, self-directed effort.",
          "developing+consistent": "[THEIR_CAP] [SUBJECT_SKILLS] have been growing steadily, thanks to steady, reliable effort.",
          "developing+prompting": "While [THEIR] [SUBJECT_SKILLS] have been growing steadily, [THEY] would benefit from taking more initiative.",
          "developing+varies": "[THEIR_CAP] [SUBJECT_SKILLS] have been growing, and steadier effort will build on the strong moments.",
          "early+selfdirected": "[THEIR_CAP] [SUBJECT_SKILLS] have started to take shape, and independent effort will help secure them.",
          "early+consistent": "[THEIR_CAP] [SUBJECT_SKILLS] have started to take shape, and steady effort will help secure them.",
          "early+prompting": "While [THEIR] [SUBJECT_SKILLS] have started to take shape, [THEY] would benefit from taking more initiative.",
          "early+varies": "[THEIR_CAP] [SUBJECT_SKILLS] have started to take shape, and steadier effort will help secure them."
        }
      }
    ]
  }
];
