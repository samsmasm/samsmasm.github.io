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
          "group+social": "[NAME] has been a lively collaborator and a warm presence in the room.",
          "quiet+social": "[NAME] has been focused when working alone and warm and outgoing with peers."
        },
        "options": [
          {
            "id": "quiet",
            "label": "Quietly focused",
            "text": "[NAME] has been quiet and focused, thinking things through before sharing a view.",
            "short": "[NAME] has been quiet and focused"
          },
          {
            "id": "group",
            "label": "Collaborative",
            "text": "[NAME] has been an encouraging, supportive presence in group work.",
            "short": "[NAME] has been a supportive presence in group work"
          },
          {
            "id": "social",
            "label": "Energetic and social",
            "text": "[NAME] has been outgoing and warm, bringing energy and fun to lessons.",
            "short": "[NAME] has been outgoing and warm"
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
            "text": "[THEIR_CAP] understanding has been excellent, even with the most challenging ideas.",
            "alts": [
              "[THEY_CAP] showed an excellent grasp of even the most challenging ideas."
            ]
          },
          {
            "id": "secure",
            "label": "Secure",
            "text": "[THEIR_CAP] understanding has been mostly secure, with a few areas to consolidate.",
            "alts": [
              "[THEY_CAP] showed a mostly secure grasp of the course, with a few areas to consolidate."
            ]
          },
          {
            "id": "developing",
            "label": "Developing",
            "text": "[THEIR_CAP] [SUBJECT_SKILLS] have been growing, with strong moments to build on."
          },
          {
            "id": "early",
            "label": "Early stages",
            "text": "[THEIR_CAP] [SUBJECT_SKILLS] have started to take shape, and more practice will help secure them.",
            "alts": [
              "[THEY_CAP] made a start on [SUBJECT_SKILLS], and more practice will help secure them."
            ]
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
            "text": "[THEY_CAP] took real ownership of [THEIR] learning and worked independently.",
            "alts": [
              "[THEY_CAP] worked independently and took charge of [THEIR] own learning."
            ]
          },
          {
            "id": "consistent",
            "label": "Consistent",
            "text": "[THEIR_CAP] effort has been steady and reliable all year.",
            "alts": [
              "[THEY_CAP] could be relied on to put in the effort all year."
            ]
          },
          {
            "id": "prompting",
            "label": "Needs prompting",
            "text": "While [THEIR] effort has been genuine, [THEY] would benefit from taking more initiative.",
            "alts": [
              "[THEIR_CAP] effort has been genuine, and taking more initiative is the next goal."
            ]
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
        "blend_into": "approach",
        "blend_join": "and has shown",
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
            "text": "real originality"
          },
          {
            "id": "critical",
            "label": "Critical approach",
            "text": "a thoughtful, critical eye"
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
            "text": "good awareness of how [THEY] learn"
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
        "leads": [
          "The next focus for [NAME] is",
          "From here, [NAME] can build on this by"
        ],
        "options": [
          {
            "id": "read",
            "label": "Read widely",
            "text": "reading more widely beyond the course"
          },
          {
            "id": "prep",
            "label": "Prepare for class",
            "text": "preparing before each class"
          },
          {
            "id": "questions",
            "label": "Ask questions",
            "text": "checking with the teacher when something is unclear"
          },
          {
            "id": "structure",
            "label": "Structure ideas",
            "text": "planning and organizing longer answers"
          },
          {
            "id": "verbal",
            "label": "Verbal confidence",
            "text": "speaking up more often in discussion"
          },
          {
            "id": "current",
            "label": "Current events",
            "text": "linking topics to current events"
          },
          {
            "id": "feedback",
            "label": "Use feedback",
            "text": "acting on feedback"
          },
          {
            "id": "support",
            "label": "Seek support",
            "text": "seeking extra help sooner"
          },
          {
            "id": "collab",
            "label": "Work with others",
            "text": "partnering with a wider range of classmates"
          },
          {
            "id": "focus",
            "label": "Stay on task",
            "text": "persisting when tasks get hard"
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
            "text": "[THEIR_CAP] progress this year has been strong and well earned.",
            "alts": [
              "[THEY_CAP] can be proud of how far [THEY] came this year."
            ]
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
            "text": "[THEIR_CAP] prospects for continued success are excellent.",
            "alts": [
              "[THEY_CAP] can look ahead with real confidence.",
              "Everything points to continued success."
            ]
          },
          {
            "id": "good",
            "label": "Good",
            "text": "[THEIR_CAP] outlook for the next stage is very positive.",
            "alts": [
              "The next stage looks very positive for [THEM]."
            ]
          },
          {
            "id": "growing",
            "label": "Growing",
            "text": "[THEIR_CAP] confidence is growing, and the next stage looks promising.",
            "alts": [
              "There is good reason to feel positive about the next stage."
            ]
          },
          {
            "id": "steady",
            "label": "Steady",
            "text": "[THEIR_CAP] progress so far puts [THEM] in a good position to build.",
            "alts": [
              "This puts [THEM] in a good position to build.",
              "[THEY_CAP] now have a sound base to build on."
            ]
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
          "developing+selfdirected": "[THEIR_CAP] [SUBJECT_SKILLS] have been growing steadily, driven by independent effort.",
          "developing+consistent": "[THEIR_CAP] [SUBJECT_SKILLS] have been growing, thanks to steady, reliable effort.",
          "developing+prompting": "While [THEIR] [SUBJECT_SKILLS] have been growing steadily, [THEY] would benefit from taking more initiative.",
          "developing+varies": "[THEIR_CAP] [SUBJECT_SKILLS] have been growing, and steadier effort will build on the strong moments.",
          "early+selfdirected": "[THEIR_CAP] [SUBJECT_SKILLS] have started to take shape, and independent effort will help secure them.",
          "early+consistent": "[THEIR_CAP] [SUBJECT_SKILLS] have started to take shape, and steady effort will help secure them.",
          "early+prompting": "While [THEIR] [SUBJECT_SKILLS] have started to take shape, [THEY] would benefit from showing more initiative.",
          "early+varies": "[THEIR_CAP] [SUBJECT_SKILLS] have started to take shape, and steadier effort will help secure them."
        },
        "alts": {
          "strong+selfdirected": [
            "[THEY_CAP] showed an excellent grasp of the course, driven by [THEIR] own initiative."
          ],
          "strong+consistent": [
            "[THEY_CAP] showed an excellent grasp of the course and put in reliable effort all year."
          ],
          "strong+prompting": [
            "[THEIR_CAP] understanding has been excellent, and taking even more initiative is the next goal."
          ],
          "strong+varies": [
            "[THEY_CAP] showed an excellent grasp of the course, and more even effort will take [THEM] further."
          ],
          "secure+selfdirected": [
            "[THEY_CAP] showed a mostly secure grasp of the course, driven by [THEIR] own initiative."
          ],
          "secure+consistent": [
            "[THEY_CAP] showed a mostly secure grasp of the course and put in reliable effort."
          ],
          "secure+prompting": [
            "[THEIR_CAP] understanding has been mostly secure, and taking more initiative is the next goal."
          ],
          "secure+varies": [
            "[THEY_CAP] showed a mostly secure grasp of the course, and more even effort should consolidate the rest."
          ],
          "developing+selfdirected": [
            "[THEIR_CAP] [SUBJECT_SKILLS] have come on well, driven by [THEIR] own initiative."
          ],
          "developing+consistent": [
            "[THEIR_CAP] [SUBJECT_SKILLS] have come on well, supported by reliable effort."
          ],
          "developing+prompting": [
            "[THEIR_CAP] [SUBJECT_SKILLS] have come on well, and taking more initiative is the next goal."
          ],
          "developing+varies": [
            "[THEIR_CAP] [SUBJECT_SKILLS] have come on well, and more even effort will take [THEM] further."
          ],
          "early+selfdirected": [
            "[THEIR_CAP] [SUBJECT_SKILLS] have started to take shape, driven by [THEIR] own initiative."
          ],
          "early+consistent": [
            "[THEIR_CAP] [SUBJECT_SKILLS] have started to take shape, supported by reliable effort."
          ],
          "early+prompting": [
            "[THEIR_CAP] [SUBJECT_SKILLS] have started to take shape, and showing more initiative is the next goal."
          ],
          "early+varies": [
            "[THEIR_CAP] [SUBJECT_SKILLS] have started to take shape, and more even effort would secure them."
          ]
        }
      }
    ]
  }
];
