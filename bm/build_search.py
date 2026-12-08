#!/usr/bin/env python3
"""Builds bm/search.js, the index behind the search box on the BM portal home.
Topic entries are generated from the copied IBBM pages, Busia pages and the definitions data.
Skills and practice types are hand-written below: add words students use to ALIASES / HAND.
Run after build.py:  python3 bm/build_search.py"""
import html, json, re
from pathlib import Path

BM = Path(__file__).parent
ROOT = BM.parent
SKIP = {"key terms", "key terms and formulas", "key terms and formulae", "summary", "introduction", "worked example", "the core formulas"}

# Extra words students might type, by page folder under /bm/ibbm/
ALIASES = {
 "unit1/1-1": "business definition entrepreneur sector primary secondary tertiary quaternary needs wants functions departments",
 "unit1/1-2": "sole trader partnership company private public limited liability cooperative non profit ngo social enterprise ownership legal structure",
 "unit1/1-3": "aims goals mission vision smart objectives profit maximisation csr corporate social responsibility ethics",
 "unit1/1-4": "stakeholder conflict internal external shareholders customers suppliers community mendelow power interest",
 "unit1/1-5": "growth expansion organic internal external merger takeover acquisition joint venture franchise strategic alliance economies of scale diseconomies",
 "unit1/1-6": "mnc multinational global international outsourcing offshoring globalisation",
 "unit2/2-1": "hr human resources workforce planning recruitment selection training appraisal dismissal redundancy labour turnover",
 "unit2/2-2": "structure hierarchy tall flat span of control chain of command delegation centralised decentralised matrix",
 "unit2/2-3": "leadership styles autocratic democratic paternalistic laissez faire management tannenbaum",
 "unit2/2-4": "motivation theories taylor maslow herzberg mcclelland pink adams equity vroom expectancy rewards pay bonus hygiene",
 "unit2/2-4-hl": "motivation theories taylor maslow herzberg mcclelland pink adams equity vroom expectancy rewards hygiene",
 "unit2/2-5": "culture organisational culture handy power role task person hofstede",
 "unit3/3-1": "finance financial planning capital revenue expenditure",
 "unit3/3-2": "sources of finance loan overdraft debt factoring leasing retained profit share capital venture capital crowdfunding internal external short term long term",
 "unit3/3-3": "costs revenues fixed variable total average cost contribution profit loss economies",
 "unit3/3-4": "final accounts income statement profit and loss balance sheet statement of financial position assets liabilities equity depreciation",
 "unit3/3-5": "ratios profitability liquidity gross profit margin net profit margin roce current ratio acid test quick ratio calculations",
 "unit3/3-6": "efficiency ratios stock turnover inventory debtor days creditor days gearing ratio hl",
 "unit3/3-7": "cash flow forecast cash flow statement net cash inflow outflow liquidity working capital problems",
 "unit3/3-8": "investment appraisal payback period arr accounting rate of return npv net present value discount cash flow calculations",
 "unit3/3-9": "budgets variance analysis favourable adverse hl",
 "unit3/5-5": "break even breakeven bep margin of safety contribution fixed costs variable costs chart calculation when do we make a profit",
 "unit4/4-1": "marketing introduction market orientation product orientation segmentation targeting positioning niche mass market",
 "unit4/4-2": "marketing plan marketing objectives strategy boston matrix ansoff product life cycle",
 "unit4/4-3": "sales forecasting moving average trend extrapolation correlation",
 "unit4/4-4": "market research primary secondary survey focus group sampling quantitative qualitative",
 "unit4/4-5-people": "7ps marketing mix people staff customer service",
 "unit4/4-5-physical": "7ps marketing mix physical evidence premises layout branding environment",
 "unit4/4-5-place": "7ps marketing mix place distribution channels e-commerce retail wholesale",
 "unit4/4-5-price": "7ps marketing mix price pricing strategies penetration skimming cost plus competitive psychological",
 "unit4/4-5-processes": "7ps marketing mix processes delivery service",
 "unit4/4-5-product": "7ps marketing mix product branding packaging product life cycle usp",
 "unit4/4-5-promotion": "7ps marketing mix promotion advertising sales promotion pr digital social media",
 "unit4/4-6": "international marketing global glocalisation cultural differences exporting",
 "unit5/5-1": "operations management transformation process inputs outputs productivity",
 "unit5/5-2": "operations methods production job batch flow mass customisation process",
 "unit5/5-3": "lean production quality management kaizen jit just in time tqm quality circles waste kanban cell production",
 "unit5/5-4": "location operations location factors offshoring reshoring outsourcing",
 "unit5/5-6": "production planning jit just in case stock control buffer stock lead time reorder",
 "unit5/5-8": "research and development r&d innovation patents",
}

# Skills, practice types, tools: [title, url, tab, description, extra keywords]
HAND = [
 ["Exam technique", "/bm/ibbm/examtechnique/", "practise", "How to answer the main question types", "command terms define outline explain evaluate discuss justify to what extent marks paper 1 paper 2 how to get more marks answer structure"],
 ["The 10-mark decision question", "/bm/ibbm/examtechnique/10-mark-decision/", "practise", "Structure a justified recommendation", "10 marker ten mark long answer extended response essay recommend justify evaluate decision paper 2 section c conclusion"],
 ["Explain advantages and disadvantages", "/bm/ibbm/examtechnique/explain-advantages-disadvantages/", "practise", "Turn a list of points into explained ones", "explain pros cons benefits drawbacks 4 mark 6 mark chain of reasoning"],
 ["Quick review questions", "/bm/#home", "practise", "Three random questions on the front page; press Three more", "quick questions retrieval practice test myself self test short answer review question"],
 ["Review questions, full screen", "/bm/qreview/", "practise", "Pick topics and generate question sets", "review questions revision classroom projector choose topics generate"],
 ["Practice paper and practice questions", "/bm/bmrevision/#practice", "practise", "Practice questions with diagrams and a 28-mark practice paper", "past paper exam questions mock end of semester 28 marks lumen lamps final accounts practise questions"],
 ["Revision path for the semester", "/bm/bmrevision/", "remember", "RAG the course, topic cards, toolkit grid, KOTO, targets", "revision exam coming test coming study plan rag red amber green where do i start"],
 ["Toolkit grid: every tool from memory", "/bm/bmrevision/#tools", "remember", "Write down each tool, then check", "toolkit business management toolkit tools swot pestle ansoff boston matrix fishbone gantt critical path decision tree force field recall memory"],
 ["KOTO decision trees and critical paths", "/bm/bmrevision/#koto", "remember", "Decision trees and critical path analysis, step by step", "koto decision tree critical path network analysis expected value float calculations hl"],
 ["RAG the course", "/bm/bmrevision/#rag", "remember", "Mark every topic red, amber or green", "rag red amber green self assessment where am i at what do i need to revise checklist"],
 ["Topic cards", "/bm/bmrevision/#cards", "remember", "One revision card per topic", "revision cards summary one page notes key points"],
 ["Business bank", "/bm/bmrevision/#bank", "remember", "Businesses to use as examples", "examples real businesses case examples evidence use in answers"],
 ["Definition Drill", "/bm/definitions/business/", "remember", "Rebuild 2-mark definitions piece by piece", "definitions 2 mark define terms glossary key terms vocabulary learn terms"],
 ["Definition Drill: glossary", "/bm/definitions/business/", "remember", "Every term and how well you know it", "glossary all terms progress review again"],
 ["Birds of a Feather", "/bm/birds/#business", "remember", "Sixteen cards hide four groups; a daily puzzle", "game puzzle groups connections fun ten minutes categories"],
 ["RatIBro: finance calculations", "/bm/ratibro/calculations.html", "ratibro", "Worked calculation practice (sign in)", "ratios calculations profitability liquidity break even investment appraisal npv payback arr cash flow practise maths numbers"],
 ["RatIBro: finance definitions", "/bm/ratibro/definitions.html", "ratibro", "Flashcard-style finance definitions (sign in)", "finance terms define ratios flashcards"],
 ["RatIBro: financial statements", "/bm/ratibro/statements.html", "ratibro", "Financial statements practice (sign in)", "final accounts income statement balance sheet profit and loss statement of financial position"],
 ["RatIBro: understanding", "/bm/ratibro/understanding.html", "ratibro", "Multiple-choice questions on financial concepts (sign in)", "multiple choice mcq quiz concepts interpret what ratios mean"],
 ["RatIBro: your progress", "/bm/ratibro/dashboard.html", "ratibro", "Rate your own finance skills and see your progress (sign in)", "progress self rating dashboard skills"],
 ["You're the Boss", "/bm/boss/", "learn", "A pick-a-path game on motivation, rewards and training (2.4)", "game motivation herzberg maslow taylor rewards training hire simulation"],
 ["Stock Shock", "/bm/stockshock/", "learn", "Run a stock room: just-in-time against just-in-case (HL 5.6)", "game jit just in time just in case stock control inventory simulation hl production planning"],
 ["Slop Study", "/bm/slopstudy/", "practise", "Spin up an AI-written case study and exam questions (needs the class password)", "case study practice generate paper 2 questions random"],
 ["BusiNews", "/bm/businews/", "explore", "Weekly case studies from real business news", "news current affairs case studies real businesses examples read stimulus"],
 ["Case studies", "/bm/ibbm/casestudies/", "explore", "Case studies from the IBBM notes", "case study paper 2 stimulus material"],
 ["Newbiz", "/bm/newbiz/", "explore", "Spin unrelated words and build a business idea from them", "business idea entrepreneur creative random words startup generator"],
 ["IA: Overview", "/bm/busia/", "ia", "The internal assessment, start to finish", "internal assessment ia research project 1800 words coursework"],
 ["IA: Find your research question", "/bm/busia/rq/", "ia", "Choose a business question worth answering", "rq research question title topic idea"],
 ["IA: Starting in the right direction", "/bm/busia/start/", "ia", "Get going on your IA", "begin start first steps choose business"],
 ["IA: Supporting documents", "/bm/busia/docs/", "ia", "Pick and use your 3 to 5 supporting documents", "sd sources evidence primary secondary interview survey data"],
 ["IA: Analysis and writing", "/bm/busia/analysis/", "ia", "Write the analysis", "write analysis evaluation tools criterion c d e"],
 ["IA: Structure", "/bm/busia/structure/", "ia", "How the IA is organised", "introduction conclusion headings plan outline layout"],
 ["IA: Check your draft", "/bm/busia/check/", "ia", "Checklist before you submit", "checklist draft feedback criteria rubric self assess"],
 ["IA: What the examiners say", "/bm/busia/examiners/", "ia", "Examiner comments and common mistakes", "examiner report feedback mistakes marks criteria"],
 ["IA: Sample IA", "/bm/busia/sample/", "ia", "A sample IA to read", "example exemplar sample a model"],
]

def clean(s):
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", html.unescape(s)).strip()

def page(path):
    t = path.read_text(errors="ignore")
    title = clean((re.search(r"<title>(.*?)</title>", t, re.S) or [0, ""])[1])
    title = re.sub(r"\s*\|\s*IBBM$", "", title)
    desc = clean((re.search(r'<meta name="description" content="([^"]*)"', t) or [0, ""])[1])
    heads = [clean(h) for h in re.findall(r"<h[23][^>]*>(.*?)</h[23]>", t, re.S)]
    heads = [h for h in dict.fromkeys(heads) if h and h.lower() not in SKIP and len(h) < 70][:14]
    return title, desc, heads

E = []
for p in sorted((BM / "ibbm").glob("unit*/*/index.html")):
    key = "/".join(p.parts[-3:-1])
    title, desc, heads = page(p)
    n = key.split("/")[0][-1]
    E.append([title, "/bm/ibbm/" + key + "/", "learn", "Notes, key terms and worked examples", " ".join(heads) + " " + ALIASES.get(key, "") + " notes ibbm unit " + n])
for u, name in [(1, "Introduction to Business Management"), (2, "Human Resource Management"), (3, "Finance"), (4, "Marketing"), (5, "Operations Management")]:
    E.append(["Unit %d: %s" % (u, name), "/bm/ibbm/unit%d/" % u, "learn", "All the subtopics and notes", "unit %d notes ibbm topics" % u])

defs = {}
for d in json.loads((ROOT / "definitions/data/business.json").read_text()):
    defs.setdefault(d["topic"], []).append(d["term"])
for topic, terms in defs.items():
    E.append(["Definitions: " + topic, "/bm/definitions/business/", "remember", "%d terms to define in the Definition Drill" % len(terms), "definitions drill 2 mark " + " ".join(terms)])

E += HAND
out = "window.BM_SEARCH = " + json.dumps([dict(t=a, u=b, k=c, d=d, w=w, h=int(any(a == x[0] for x in HAND))) for a, b, c, d, w in E], ensure_ascii=False, separators=(",", ":")) + ";\n"
(BM / "search.js").write_text(out)
print(len(E), "entries,", len(out) // 1024, "KB")
