#!/usr/bin/env python3
"""Builds econ/search.js, the index behind the search box on the Economics portal home.

Topic entries are generated from the copied IBEcon pages and the Economics definitions data.
Skills, practice types and tools are hand-written below. When a search misses, add the words
students type to ALIASES (IBEcon pages), TOPIC_WORDS (definition topics) or HAND.

Run after build.py:  python3 econ/build_search.py
"""
import html
import json
import re
from pathlib import Path

ECON = Path(__file__).resolve().parent
ROOT = ECON.parent
SKIP = {"key terms", "summary", "introduction", "you should be able to", "practice", "worked examples", "notes"}

# Extra words by IBEcon page folder
ALIASES = {
    "unit1/1-1": "scarcity choice opportunity cost factors of production ppc ppf production possibility curve frontier free goods economic problem resources allocation what to produce how for whom ceteris paribus market command mixed economy",
    "unit1/1-2": "positive normative economic models history of economic thought adam smith keynes marx hayek circular flow theories assumptions",
    "unit2/2-1": "demand law of demand demand curve shift movement determinants income substitutes complements normal inferior goods supply and demand",
    "unit2/2-2": "supply law of supply supply curve shift movement determinants costs technology subsidy tax supply and demand",
    "unit2/2-3": "equilibrium market clearing price mechanism shortage surplus excess demand excess supply consumer surplus producer surplus social surplus allocative efficiency signalling incentive rationing shift supply and demand",
    "unit2/2-4": "behavioural economics nudge bounded rationality bias rational consumer maximisation choice architecture hl",
    "unit2/2-5": "ped yed elasticity elasticities price elasticity of demand income elasticity inelastic elastic total revenue tr primary commodities engel curve calculate calculation",
    "unit2/2-6": "pes elasticity price elasticity of supply inelastic elastic spare capacity time period calculate calculation",
    "unit2/2-7": "government intervention indirect tax subsidy price ceiling maximum price price floor minimum price tax incidence welfare loss deadweight rent control quota",
    "unit2/2-8": "externality externalities market failure negative positive consumption production merit demerit goods pollution carbon tax pigouvian tradable permits common pool access resources tragedy of the commons msc msb mpc mpb sustainability",
    "unit2/2-9": "public goods non rivalrous non excludable free rider",
    "unit2/2-10": "asymmetric information adverse selection moral hazard signalling screening insurance",
    "unit2/2-11": "market power monopoly oligopoly monopolistic competition perfect competition profit maximisation mr mc ar ac cost curves revenue concentration game theory natural monopoly theory of the firm",
    "unit2/2-12": "equity inequality market inability fairness",
    "unit3/3-1": "gdp gni national income real nominal gdp per capita deflator business cycle circular flow measuring growth ppp purchasing power parity calculate",
    "unit3/3-2": "ad as adas aggregate demand aggregate supply sras lras keynesian monetarist neoclassical inflationary gap deflationary recessionary gap shift consumption investment net exports",
    "unit3/3-3": "unemployment inflation economic growth deflation disinflation cpi demand pull cost push phillips curve natural rate frictional structural seasonal cyclical government debt macro objectives conflicts calculate",
    "unit3/3-4": "inequality poverty gini coefficient lorenz curve progressive regressive proportional tax transfer payments average marginal tax rate redistribution quintile",
    "unit3/3-5": "monetary policy interest rate central bank money supply quantitative easing qe inflation targeting money creation money multiplier real interest rate nominal transmission",
    "unit3/3-6": "fiscal policy government spending taxation budget deficit surplus multiplier keynesian multiplier crowding out automatic stabilisers mpc mps mpt mpm calculate",
    "unit3/3-7": "supply side policies market based interventionist deregulation privatisation labour market reform education infrastructure industrial policy trade liberalisation tariff reduction",
}

# Extra words by definitions topic number
TOPIC_WORDS = {
    "4.1": "international trade free trade comparative advantage absolute advantage imports exports wto",
    "4.2": "tariff quota subsidy protectionism protection trade barriers calculate diagram",
    "4.3": "protectionism infant industry dumping arguments for against trade war",
    "4.4": "economic integration free trade area customs union common market monetary union wto trade creation diversion",
    "4.5": "exchange rate forex currency appreciation depreciation devaluation revaluation floating fixed managed",
    "4.6": "balance of payments current account capital financial account deficit surplus marshall lerner j curve bop",
    "4.7": "sustainable development sdg sustainability goals",
    "4.8": "development indicators hdi human development index gni measuring",
    "4.9": "barriers to development poverty trap poverty cycle corruption debt",
    "4.10": "development strategies aid fdi microfinance import substitution export promotion fair trade imf world bank",
    "3.4": "gini lorenz",
    "3.5": "interest rate central bank",
    "3.6": "multiplier",
    "2.5": "ped yed",
    "2.6": "pes",
}

R, P, G, S = "/econ/econrevision/", "/econ/ibecon/", "/econ/grill/", "/econ/samples/econ/"
V = "/econ/econrevision/practice.html"
A = "/econ/econia/"

# Skills, practice types, tools: [title, url, tab, description, extra keywords]
HAND = [
    ["Diagram drills (Grill)", G, "practise", "Draw, label, shade and explain the key diagrams", "diagrams diagram graph graphs draw drawing label shade practise supply and demand shift tax subsidy ceiling floor externality minimum wage tariff imports exports free trade welfare loss"],
    ["PED and total revenue drill", G, "practise", "Grill: the 2.5 elasticity drills", "ped price elasticity of demand elasticity total revenue calculate diagram practise elastic inelastic"],
    ["Tax, subsidy and price control drills", G, "practise", "Grill: draw, shade and calculate government intervention", "indirect tax subsidy price ceiling price floor maximum minimum price minimum wage calculate calculations incidence revenue welfare loss hl diagram"],
    ["Externality drills", G, "practise", "Grill: the four externalities and their policies", "externality externalities negative positive consumption production market failure diagram carbon tax msc msb"],
    ["Make a diagram (ShiftWork)", "/econ/graphs/", "practise", "Draw clean diagrams for essays and your IA, then export them", "graph maker draw diagram create make export png supply and demand ad as adas keynesian lras sras monopoly shiftwork template shift"],
    ["Calculations practice", V, "practise", "PED, YED, PES, surplus and welfare loss with worked answers (IB1 micro)", "calculate calculation calculations maths numbers ped yed pes elasticity consumer surplus producer surplus welfare loss tax revenue subsidy cost shortage opportunity cost paper 3"],
    ["Supply and demand: shifts and equilibrium", P + "unit2/2-3/", "learn", "Notes on how markets reach equilibrium", "supply demand shift movement equilibrium market price quantity"],
    ["AD/AS: aggregate demand and supply", P + "unit3/3-2/", "learn", "Notes on the macro model", "adas ad as aggregate demand supply sras lras keynesian inflationary deflationary gap"],
    ["Inflation and deflation", P + "unit3/3-3/", "learn", "Notes, in macroeconomic objectives", "inflation deflation disinflation cpi demand pull cost push price level"],
    ["Monopoly and market power", P + "unit2/2-11/", "learn", "Notes on market structures (HL)", "monopoly oligopoly market power perfect competition monopolistic hl"],
    ["Tariffs and trade protection", "/econ/definitions/economics/", "remember", "Definitions for now; there are no Unit 4 notes yet", "tariff quota protectionism trade barriers subsidy imports"],
    ["The multiplier", P + "unit3/3-6/", "learn", "Notes on the Keynesian multiplier, in fiscal policy", "multiplier keynesian multiplier mpc mps mpm mpt calculate calculation formula"],
    ["Real versus nominal", P + "unit3/3-1/", "learn", "Real and nominal GDP, in measuring economic activity", "real nominal gdp deflator price index inflation adjusted calculate calculation versus"],
    ["Gini coefficient and Lorenz curve", P + "unit3/3-4/", "learn", "Notes on measuring inequality", "gini lorenz inequality income distribution quintile"],
    ["Model answers: all samples", "/econ/samples/", "practise", "10 and 15 mark answers you build up paragraph by paragraph", "model answer sample exemplar example essay 10 mark marker ten 15 fifteen paper 1 part a part b how to write long answer structure evaluation evaluate discuss"],
    ["15 mark answer: price floors", S + "micro/price-floor/", "practise", "Paper 1 (a) and (b), with a real example", "15 mark marker fifteen part b evaluate evaluation discuss to what extent price floor minimum price intervention rice thailand essay"],
    ["15 mark answer: carbon taxes", S + "micro/carbon-tax/", "practise", "Paper 1 (a) and (b), externalities and intervention", "15 mark marker fifteen part b evaluate evaluation carbon tax externality negative production pigouvian essay british columbia"],
    ["15 mark answer: poverty", S + "macro/poverty/", "practise", "A macro Paper 1 essay", "15 mark marker fifteen evaluate evaluation poverty inequality macro essay"],
    ["10 mark answer: indirect taxes", S + "micro/indirect-tax/", "practise", "Two reasons for an indirect tax", "10 mark marker ten part a explain indirect tax demerit revenue essay"],
    ["10 mark answer: subsidies", S + "micro/subsidy/", "practise", "Two reasons for a subsidy", "10 mark marker ten part a explain subsidy merit goods producers incomes essay"],
    ["10-mark practice questions", R + "#tenmark", "practise", "Three questions, instructions and a simple markband", "10 mark marker ten paper 1 part a explain question practise markband"],
    ["Evaluation: how to do it", A + "evaluation/", "practise", "CLASPP evaluation, from the IA guide", "evaluate evaluation evaluative claspp stakeholders short run long run pros cons assumptions priorities discuss 15 mark judgement"],
    ["Practice questions (IB1 micro)", V, "practise", "Define, calculate, read the graph, draw and explain", "practice practise questions test myself quiz exam past paper mock short answer explain distinguish"],
    ["IB1 revision path", R, "remember", "Checklist, graphs, tricky differences, 10-markers and targets", "revision revise exam coming test coming study plan semester 1 where do i start"],
    ["Revision checklist (RAG)", R + "#checklist", "remember", "Red, amber or green for every line of the course guide", "rag red amber green checklist self assessment syllabus course guide what do i need to revise where am i at"],
    ["Graphs to know from memory", R + "#graphs", "remember", "Every diagram to draw from memory, then check", "diagrams list memory graphs to learn which diagrams"],
    ["Tricky differences", R + "#tricky", "remember", "Pairs students mix up: explain each, then check", "difference distinguish between confused compare versus movement shift change in demand quantity demanded"],
    ["Review questions on the front page", "/econ/#home", "remember", "Three definitions at a time; press Three more", "quick questions retrieval practice test myself review question"],
    ["Definition Drill", "/econ/definitions/economics/", "remember", "Rebuild definitions piece by piece, with a glossary", "definition definitions define 2 mark two terms glossary key terms vocabulary learn meaning"],
    ["Birds of a Feather", "/econ/birds/#economics", "remember", "Sixteen cards hide four groups; a daily puzzle", "game puzzle groups connections fun ten minutes categories"],
    ["Tax and redistribution simulation", "/econ/ibeconinequality/", "learn", "A class activity: tax systems, Lorenz curve and Gini", "game simulation progressive regressive proportional tax gini lorenz inequality redistribution vietnam class activity"],
    ["Central Bank Simulator", "/econ/printergoesbrrr/", "learn", "Set the rate and watch lending and money creation", "game simulation interest rate monetary policy banks lending money creation money supply reserves printer"],
    ["Exhibit A: real-world examples", "/econ/exhibita/", "realworld", "Real examples for Paper 1 (b), with progress by topic", "real world examples example evidence paper 1 part b 15 mark case country data statistics exhibit a use in essays"],
    ["Real Economics: academic articles", "/econ/realecon/", "realworld", "Research papers behind the course, grouped under big questions", "academic articles research papers journal economists study studies reading extended essay ee phillips curve gdp keynesian new classical theory evidence"],
    ["Has it popped? AI bubble dashboard", "/econ/view.html?p=/hasitpopped/", "realworld", "Eight signals and 24 AI stocks, updated every weekday", "ai bubble asset bubble stock market shares speculation financial markets crash nvidia tech stocks real world data dashboard"],
    ["EconNews", "/econ/econnews/", "realworld", "This week's economics stories with questions", "news current affairs real world examples articles read ia article"],
    ["Talkonomics weekly quiz", "/econ/view.html?p=/quiz/", "realworld", "Ten questions a week", "quiz talkonomics weekly fun general knowledge class"],
    ["Who's feeling it? NZ inflation", "/econ/inflation/", "realworld", "Inflation for different households, with data", "inflation cpi cost of living data new zealand household income real world example"],
    ["IA: Overview", A, "ia", "The commentary, start to finish", "internal assessment ia commentary portfolio coursework 800 words"],
    ["IA: Pick your article", A + "article/", "ia", "Find a news article worth writing about", "ia commentary article find news source choose"],
    ["IA: Micro article", A + "article/micro/", "ia", "Finding a microeconomics article", "ia commentary micro article"],
    ["IA: Macro article", A + "article/macro/", "ia", "Finding a macroeconomics article", "ia commentary macro article"],
    ["IA: Global economy article", A + "article/global/", "ia", "Finding a global economy article", "ia commentary global article trade tariff exchange rate development"],
    ["IA: Plan", A + "plan/", "ia", "Plan the commentary", "ia commentary plan outline planning"],
    ["IA: Structure", A + "structure/", "ia", "How the commentary is organised", "ia commentary structure sections layout paragraphs"],
    ["IA: Diagrams and analysis", A + "diagrams/", "ia", "Draw and explain your diagrams", "ia commentary diagram diagrams analysis graph"],
    ["IA: Key concept", A + "concept/", "ia", "Choose and use your key concept", "ia commentary key concept scarcity choice efficiency equity well being sustainability change interdependence intervention"],
    ["IA: Introduction", A + "intro/", "ia", "Write the introduction", "ia commentary intro introduction opening"],
    ["IA: Evaluation", A + "evaluation/", "ia", "Evaluate in your commentary", "ia commentary evaluation evaluate claspp conclusion"],
    ["IA: Check your commentary", A + "weaving/", "ia", "Check it before you submit", "ia commentary check draft weaving checklist feedback"],
    ["IA: Understanding grading", A + "grading2/", "ia", "The marking criteria", "ia criteria rubric grading marks mark scheme"],
    ["IA: Submitting it", A + "submit/", "ia", "Putting the portfolio together", "ia submit submission portfolio cover sheet word count deadline"],
    ["IA: Example commentaries", A + "example/", "ia", "Sample commentaries to read (asks a question first)", "ia commentary example sample exemplar model"],
]


def clean(s):
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def page(path):
    t = path.read_text(encoding="utf-8")
    title = clean((re.search(r"<title>(.*?)</title>", t, re.S) or [0, ""])[1])
    title = re.sub(r"\s*\|\s*IBEcon$", "", title)
    heads = [clean(h) for h in re.findall(r"<h[23][^>]*>(.*?)</h[23]>", t, re.S)]
    heads = [h for h in dict.fromkeys(heads) if h and h.lower() not in SKIP and len(h) < 70][:16]
    return title, heads


def number(key):
    return [int(x) for x in re.findall(r"\d+", key)]


E = []
for p in sorted((ECON / "ibecon").glob("unit*/*/index.html"), key=lambda p: number("/".join(p.parts[-3:-1]))):
    key = "/".join(p.parts[-3:-1])
    title, heads = page(p)
    E.append([title, "/econ/ibecon/" + key + "/", "learn", "Notes, diagrams and worked examples",
              " ".join(heads) + " " + ALIASES.get(key, "") + " notes ibecon unit " + key[4]])
for u, name in [(1, "Introduction to economics"), (2, "Microeconomics"), (3, "Macroeconomics")]:
    E.append(["Unit %d: %s" % (u, name), "/econ/ibecon/unit%d/" % u, "learn", "All the subtopics and notes",
              "unit %d notes ibecon topics %s" % (u, {2: "micro", 3: "macro"}.get(u, "intro"))])

defs = {}
for d in json.loads((ROOT / "definitions/data/economics.json").read_text(encoding="utf-8")):
    defs.setdefault(d["topic"], []).append(d["term"])
for topic in sorted(defs, key=lambda t: number(t.split()[0])):
    n = topic.split()[0]
    E.append(["Definitions: " + topic, "/econ/definitions/economics/", "remember", "%d definitions in the Definition Drill" % len(defs[topic]),
              "definitions drill terms " + " ".join(defs[topic]) + " " + TOPIC_WORDS.get(n, "")])

hand_titles = {h[0] for h in HAND}
E += HAND
out = "window.ECON_SEARCH = " + json.dumps(
    [dict(t=a, u=b, k=c, d=d, w=w, h=int(a in hand_titles)) for a, b, c, d, w in E], ensure_ascii=False, separators=(",", ":")) + ";\n"
(ECON / "search.js").write_text("// Generated by build_search.py. Do not edit.\n" + out, encoding="utf-8")
print(len(E), "entries,", len(out) // 1024, "KB")
