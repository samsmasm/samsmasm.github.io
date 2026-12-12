"""Generate moa26/sprint1..5/index.html with one consistent class pattern.
Run from the repo root: python3 moa26/build_sprints.py $(cat moa26/style.css moa26/nav.js | shasum | cut -c1-8)
The five sprint pages are GENERATED: edit the content here, not in the HTML."""
import sys, os

V = sys.argv[1]
ROOT = 'moa26'

STAGES = [
    ('investigate', 'INVESTIGATE', '🔍', '#ffe600'),
    ('empathise', 'EMPATHISE', '👂', '#19d3c5'),
    ('define', 'DEFINE', '🎯', '#b6ff2e'),
    ('ideate', 'IDEATE', '💡', '#ff8a00'),
    ('prototype', 'PROTOTYPE', '🛠️', '#c58cff'),
    ('test', 'TEST', '👀', '#5cb8ff'),
    ('reflect', 'REFLECT &amp; SHARE', '📣', '#ff9fb8'),
]
SI = {k: i for i, (k, *_ ) in enumerate(STAGES)}


def stg(key):
    k, n, ic, col = STAGES[SI[key]]
    return f'<span class="stg" style="--s:{col}"><span aria-hidden="true">{ic}</span> {n}</span>'


def tool(title, body):
    return f'<details class="tool"><summary>{title}</summary><div class="tool-bd">{body}</div></details>'


def table(caption, rows, cols=None, blank=False):
    h = f'<table class="scaffold"><caption>{caption}</caption>'
    if cols:
        h += '<tr>' + ''.join(f'<th scope="col">{c}</th>' for c in cols) + '</tr>'
    for r in rows:
        if isinstance(r, tuple):
            th, *tds = r
            h += f'<tr><th scope="row">{th}</th>' + ''.join(f'<td{" class=blank" if (blank and not td) else ""}>{td}</td>' for td in tds) + '</tr>'
    return h + '</table>'


def ul(items, cls=''):
    c = f' class="{cls}"' if cls else ''
    return f'<ul{c}>' + ''.join(f'<li>{i}</li>' for i in items) + '</ul>'


def ol(items):
    return '<ol>' + ''.join(f'<li>{i}</li>' for i in items) + '</ol>'


def klass(c, opened):
    o = ' open' if opened else ''
    help_html = ''.join(c['help']) if c['help'] else '<p class="fine">Nothing extra needed today.</p>'
    return f'''
      <details class="cls-d" id="class{c['n']}"{o}>
        <summary><span class="cn">CLASS {c['n']}</span> · {stg(c['stage'])} · <span class="ct">{c['title']}</span></summary>
        <div class="cls-body">
          <div class="blk"><h4>🎯 Today’s goal</h4><p>{c['goal']}</p></div>
          <div class="blk"><h4>🪜 Steps</h4>{ol(c['steps'])}</div>
          <div class="blk save"><h4>💾 Save</h4><p>{c['save']}</p></div>
          <div class="blk"><h4>🧰 Help</h4>{help_html}</div>
        </div>
      </details>'''


def checkpoint(letter, name, after, items, good, aid):
    return f'''
      <details class="cls-d cp-d" id="{aid}">
        <summary><span class="cn">✅ CHECKPOINT {letter}</span> · {name} · <span class="ct">hand in at the end of class {after}</span></summary>
        <div class="cls-body">
          <div class="blk"><h4>📦 What to hand in</h4>{ul(items, 'checklist')}</div>
          <div class="blk"><h4>⭐ What good looks like</h4>{ul(good)}</div>
          <p class="fine">Your teacher will confirm the format.</p>
        </div>
      </details>'''


def strip(active):
    out = '<ol class="stage-strip" aria-label="Design process stages">'
    for k, n, ic, col in STAGES:
        on = k in active
        cur = ' aria-current="step"' if on else ''
        out += f'<li class="{"on" if on else ""}" style="--s:{col}"{cur}><span aria-hidden="true">{ic}</span> {n}</li>'
    return out + '</ol>'



EXAMPLES = [
    ('Local', 'How did the land around our school become Phú Mỹ Hưng, and why then?', 'Students assume it was always a city', 'A walking tour with then-and-now images'),
    ('National', 'Why did Vietnam’s relationship with the world open up so fast in the 1990s and 2000s?', 'International schools and global brands seem normal and inevitable', 'A timeline exhibition built around family objects'),
    ('Regional', 'What caused the 1997 Asian financial crisis, and how did it reach ordinary families?', 'Students have barely heard of it, though their parents may remember it', 'A decision game as a family or business owner'),
    ('Global to local', 'How did SARS spread in 2003, and why was Vietnam able to contain it quickly?', 'Students think pandemics began for us with COVID', 'An interactive outbreak map'),
    ('Global', 'How did the internet change how people found and trusted information?', 'Students can’t picture life before search', 'A “research it like 1995” challenge'),
]
def examples_table():
    h = '<table class="examples"><caption>Five worked examples</caption><thead><tr><th scope="col">Scale</th><th scope="col">Historical question</th><th scope="col">Likely gap</th><th scope="col">Possible prototype</th></tr></thead><tbody>'
    for sc, q, g, pr in EXAMPLES:
        h += f'<tr><th scope="row" data-label="Scale">{sc}</th><td data-label="Historical question">{q}</td><td data-label="Likely gap">{g}</td><td data-label="Possible prototype">{pr}</td></tr>'
    return h + '</tbody></table>'

L = lambda href, text: f'<a href="{href}">{text}</a>'
EXT = lambda href, text: f'<a href="{href}" target="_blank" rel="noopener">{text}</a>'

SPRINTS = []

# ---------------- Sprint 1 ----------------
SPRINTS.append(dict(
    n=1, slug='sprint1', title='Launch and Focus', icon='🚀', stages=['investigate'], classes='1–2',
    marquee='SPRINT 1 • CLASSES 1–2 • NOTICE • WONDER • WHAT CHANGED? • ASK A REAL QUESTION',
    where='Stage 1 of 7: <strong>INVESTIGATE</strong>, part 1: ask a real question. You start with the past, not with a product.',
    byend=['An approved topic about a change from 1990–2015', 'A research question and 3–4 supporting questions', 'Your first source in NoodleTools'],
    pre='',
    classes_list=[
        dict(n=1, stage='investigate', title='Explore the period',
             goal='Find changes from 1990–2015 that you’re curious about.',
             steps=['Look at the artifacts in class and in the ' + L('../nineties/', '1990–2015 Intro') + '.',
                    'For each one, before reading the caption, write: <em>I notice… I wonder… What changed?</em>',
                    'Circle two or three changes you’d like to investigate: local, national or global.',
                    'Exit note: one change, roughly when, and who lived through it.'],
             save='Your notice/wonder notes and your exit note, in your project document.',
             help=[ul(['📼 ' + L('../nineties/', '1990–2015 Intro') + ': four chapters and topic sparks',
                       '📜 ' + EXT('https://www.loc.gov/programs/teachers/getting-started-with-primary-sources/guides/?reload=no', 'Library of Congress: Primary Source Analysis Tool')], 'res-list')]),
        dict(n=2, stage='investigate', title='Focus the inquiry',
             goal='Turn your curiosity into a question that evidence can answer.',
             steps=['Look at the five worked examples (in Help). Pick a topic, or propose your own for teacher approval.',
                    'Write one research question about a <em>change</em>: what changed, how, why, or for whom.',
                    'Add 3–4 supporting questions that help answer it.',
                    'Start your NoodleTools project and add one source, with a note on what it could tell you.'],
             save='Approved topic, research question, supporting questions, first source.',
             help=[tool('🌏 Five worked examples, local to global', '<p>See how each one goes from a history question to a gap people have to something they can use. Yours can be different.</p>' + examples_table() + '<p class="fine">Your own topic is welcome. Alternatives need teacher approval.</p>'),
                   tool('✔️ Is my question good?', ul(['It’s about a change, not just a topic.', 'Sources could answer it.', 'It isn’t yes/no.', 'It’s narrow: one place, one group, one stretch of time.'])),
                   ul(['📚 ' + EXT('https://my.noodletools.com/', 'NoodleTools'), '❓ ' + L('/moa/rq/', 'MOA Research Question guide'), '🔍 ' + EXT('https://www.inquirygroup.org/history-lessons', 'Reading Like a Historian')], 'res-list')]),
    ],
    after='',
))

# ---------------- Sprint 2 ----------------
SPRINTS.append(dict(
    n=2, slug='sprint2', title='Establish the History', icon='🔎', stages=['investigate'], classes='3–4',
    marquee='SPRINT 2 • CLASSES 3–4 • WHO MADE IT? WHEN? WHY? • DO TWO SOURCES AGREE? • CLAIM + EVIDENCE + REASONING • CHECKPOINT A',
    where='Stage 1 of 7: <strong>INVESTIGATE</strong>, part 2: find the evidence. This is the history your whole project stands on.',
    byend=['3+ checked sources in NoodleTools', 'A claim about your change, backed by evidence', 'Checkpoint A handed in'],
    pre='',
    classes_list=[
        dict(n=3, stage='investigate', title='Find and check sources',
             goal='Find at least three sources and check each one before you trust it.',
             steps=['Search using your supporting questions. Aim for a mix: from the time (primary) and written later (secondary).',
                    'Add every source to NoodleTools as you find it.',
                    'Fill in a source check for your two most useful sources.',
                    'Note the context: what else was happening when each was made?'],
             save='3+ sources in NoodleTools with notes, and two source checks.',
             help=[tool('🔎 Source check card', table('Source check card', [
                        ('Who made it?', 'A person, newspaper, government, company, fan?'),
                        ('When?', 'At the time, or looking back later?'),
                        ('Why?', 'To inform, sell, persuade, remember, entertain?'),
                        ('What can it tell me?', 'What does it show about my change?'),
                        ('What can’t it tell me?', 'Whose view is missing?'),
                        ('Can I trust it for my question?', 'Yes / partly / not really, because…')])),
                   ul(['🔎 ' + L('/moa/sources/', 'MOA Finding Sources guide'), '📚 ' + EXT('https://my.noodletools.com/', 'NoodleTools')], 'res-list')]),
        dict(n=4, stage='investigate', title='Build your claim',
             goal='Decide what your sources let you say about the change, and back it up.',
             steps=['<strong>Corroborate:</strong> compare two sources. Where do they agree or differ, and why?',
                    '<strong>Change and continuity:</strong> fill in the before/after table.',
                    '<strong>Claim:</strong> one sentence that answers your question and someone could argue with.',
                    'Back it up with the claim, evidence, reasoning table.',
                    '<strong>Uncertainty:</strong> note what the evidence doesn’t settle yet.'],
             save='Your explanation draft, both tables, and an up-to-date NoodleTools record.',
             help=[tool('↔️ Before and after', table('Before and after', [
                        ('Before (around 1990 or earlier)', ''), ('After (by 2015)', ''),
                        ('What stayed the same?', ''), ('Who did it change things for, and who not?', '')], blank=True)),
                   tool('🧱 Claim, evidence, reasoning', table('Claim, evidence, reasoning', [
                        ('Claim', 'My answer to the research question, in one sentence.'),
                        ('Evidence 1', 'What a named source shows (quote, number, detail).'),
                        ('Evidence 2', 'A second source that agrees, adds or complicates.'),
                        ('Reasoning', '“This shows… because…”'),
                        ('Still uncertain', 'What I can’t be sure of yet, and what would help.')]))]),
    ],
    after=checkpoint('A', 'Historical Foundations', 4,
                     ['Approved topic, research question and supporting questions',
                      'NoodleTools project with citations and research notes',
                      'A short explanation of the change: context, more than one source or view, a claim you can defend',
                      'A note: what the evidence shows, and what is still uncertain'],
                     ['The claim answers your question; it doesn’t just describe the topic.',
                      'Every point names its source.',
                      'At least two sources are compared, including where they differ.',
                      'You say when the change happened and who it changed things for.',
                      'You’re honest about what you don’t know. Check NoodleTools is complete before you hand in.'],
                     'checkpoint-a'),
))

GATE = '''
      <div class="gate" role="note">
        <h3>🛑 Ask your teacher before contacting anyone outside class</h3>
        <ul>
          <li>Start with people you can reach safely: classmates, other students, your family.</li>
          <li>Anyone beyond school needs teacher approval first.</li>
          <li>Tell people what it’s for. They can say no or stop at any time.</li>
          <li>No recording or photos without permission. Don’t collect names you don’t need.</li>
          <li>Keep to your history topic. Avoid political questions or anything that could put someone at risk.</li>
        </ul>
      </div>'''

# ---------------- Sprint 3 ----------------
SPRINTS.append(dict(
    n=3, slug='sprint3', title='Empathise and Define', icon='👂', stages=['empathise', 'define'], classes='5–6',
    marquee='SPRINT 3 • CLASSES 5–6 • LISTEN • HEARD OR ASSUMED? • WHAT DO THEY NEED? • CHECKPOINT B',
    where='Stages 2–3 of 7: <strong>EMPATHISE</strong> then <strong>DEFINE</strong>. Your history meets real people.',
    byend=['Real evidence about what your audience knows and needs', 'A need statement linked to your history claim', 'Checkpoint B handed in'],
    pre=GATE,
    classes_list=[
        dict(n=5, stage='empathise', title='Listen to your audience',
             goal='Find out what real people know, think and feel about your history.',
             steps=['Choose an audience that makes sense for your topic. Write one sentence on why.',
                    'Plan 5–6 neutral questions, or what you will observe.',
                    'Check the red box above. Get approval if you need it.',
                    'Talk to or watch 2–3 people. Write their words, not your summary.',
                    'Sort your notes: what you heard or saw, and what you only assumed.'],
             save='Audience and reason, your questions, raw notes, sorted notes.',
             help=[tool('🎤 Question bank and tips',
                        '<p><strong>Start easy:</strong> What do you remember about…? Have you heard of…?</p>'
                        '<p><strong>Go deeper:</strong> Tell me about a time when… What was that like? Why do you think that?</p>'
                        '<p><strong>About learning:</strong> How did you learn about this? What would make it interesting to you?</p>'
                        + ul(['Ask “what” and “how”, not “don’t you think…?”', 'Ask one thing at a time.', 'Stay quiet after they answer. They often add more.', 'Say what it’s for and ask before recording.'])),
                   tool('🗂️ Heard/saw vs assumed', table('Sort your notes', [
                        ('I heard or saw', 'Their exact words, or what they did'),
                        ('I assumed', 'What I guessed but didn’t check'),
                        ('I need to check', 'What to ask or watch for next')]))]),
        dict(n=6, stage='define', title='Define the need',
             goal='Turn what you heard into one clear need, connected to your history.',
             steps=['Build a persona from your notes. Every detail must come from evidence.',
                    'Map their journey: how do they meet this history now?',
                    'List their pains and gains.',
                    'Write a need statement and a “How might we…?” question.',
                    'List three success criteria you could observe in a test.'],
             save='Persona, journey map, pains and gains, need statement, HMW question, success criteria.',
             help=[tool('🧑 Persona from evidence', table('Persona', [
                        ('Who', 'Age group, role (no real names)'),
                        ('Knows now', 'What they already know about the history'),
                        ('Feels', 'What they said or showed'),
                        ('Evidence', 'Which interview or observation each point comes from')])),
                   tool('🛤️ Journey map, pains and gains', table('Journey', [
                        ('Before', 'Where might they first meet this history?'),
                        ('During', 'What do they do, read, watch or hear?'),
                        ('After', 'What do they remember or feel?'),
                        ('Pains', 'What gets in the way: boring, confusing, missing?'),
                        ('Gains', 'What would they enjoy or value?')])),
                   tool('🎯 Need, “How might we…?”, success, examples', '<p><strong>Need:</strong> [Audience] need a way to [do or understand something] because [evidence], which matters because [your history claim].</p><p><strong>How might we</strong> help [audience] [experience or understand] [your history]?</p><p><strong>Success criteria:</strong> things you could see in a test, e.g. “they can explain one change in their own words”, “they stay with it for 5 minutes”.</p><p><strong>🌏 Example (local):</strong> Grade 9 students need a way to see the land around our school before Phú Mỹ Hưng, because they assume it was always a city, which matters because the change shows how fast and why the area was built.</p><p><strong>🌏 Example (regional):</strong> How might we help students feel the choices families faced in the 1997 Asian financial crisis?</p>')]),
    ],
    after=checkpoint('B', 'Empathise and Define', 6,
                     ['Your audience and why it fits your topic',
                      'Fieldwork plan and evidence (interview or observation notes), with approval if needed',
                      'A persona built from evidence',
                      'A journey map',
                      'A need statement connected to your history claim',
                      'Possible success criteria'],
                     ['Quotes and observations, not guesses.',
                      'Every persona detail can be traced to your notes.',
                      'The need clearly links to your Checkpoint A claim.',
                      'Your “How might we…?” is open but doable.',
                      'Success criteria are things you could actually see.'],
                     'checkpoint-b'),
))

MENU = tool('🎁 Product ideas (inspiration, not a list to copy)',
            '<p>Your product must invite people to <strong>use it, take part in it, or experience it</strong>. Something people only read or watch isn’t enough on its own.</p>'
            + ul(['A game or quiz challenge', 'A museum-style station or object box with prompts', 'An interactive timeline or map', 'A role-play or simulation', 'A choose-your-path story', 'A podcast with a listener activity', 'A mini-lesson or workshop for younger students'])
            + '<p class="fine">If you pick the same kind of product as another group, show how your audience evidence makes yours different.</p>')

# ---------------- Sprint 4 ----------------
SPRINTS.append(dict(
    n=4, slug='sprint4', title='Ideate and Prototype', icon='💡', stages=['ideate', 'prototype'], classes='7–9',
    marquee='SPRINT 4 • CLASSES 7–9 • LOTS OF IDEAS • REMIX • CHOOSE • MAKE IT ROUGH, MAKE IT TESTABLE',
    where='Stages 4–5 of 7: <strong>IDEATE</strong> then <strong>PROTOTYPE</strong>. Keep your history claim in view.',
    byend=['Lots of ideas, and one chosen with reasons', 'A rough prototype your audience can try', 'Every fact in it backed by your sources'],
    pre='\n      <div class="pre-tools">' + MENU + '</div>',
    classes_list=[
        dict(n=7, stage='ideate', title='Generate and remix ideas',
             goal='Come up with lots of ideas, then combine them into something new.',
             steps=['Warm up for 5 minutes (in Help).',
                    'Quantity first: 10+ ideas in 8 minutes. No judging yet.',
                    'Remix: combine an artifact, a need and a format. Make three combos.',
                    'Share. Pick your top two and say why.'],
             save='Your idea list, three remix combos, top two with reasons.',
             help=[tool('🌀 Warm-up: 30 circles', '<p>Draw 30 circles. In 3 minutes, turn as many as you can into something: a clock, a planet, a CD. Weird is good. Count them. That’s the mindset: quantity before judging.</p>'),
                   tool('🎛️ Remix machine', table('Pick one from each column', [
                        ('A. From your history', 'An artifact, source or finding from Checkpoint A'),
                        ('B. From your audience', 'A pain, need or gain from Checkpoint B'),
                        ('C. A format', 'Something from the product ideas above')]) + '<p><strong>A + B + C = …</strong> Write what the combo would help people understand or experience.</p>'),
                   tool('🌏 Example', '<p>Then-and-now photos of the land around school (A) + students assume it was always a city (B) + a walk (C) = <strong>a walking tour with then-and-now images</strong> at each stop.</p>')]),
        dict(n=8, stage='prototype', title='Choose and start building',
             goal='Choose your best idea on evidence and start a rough version.',
             steps=['Score your top ideas in the selection matrix.',
                    'Choose. Write two sentences: what it helps your audience understand or experience, and which claim and sources it rests on.',
                    'Plan the smallest version someone could try.',
                    'Start building.'],
             save='The matrix, your choice and two sentences, your build plan.',
             help=[tool('📊 Selection matrix', table('Score each idea 1–3', [
                        ('History accuracy', '', '', ''), ('Audience fit', '', '', ''), ('Participation', '', '', ''),
                        ('Feasibility', '', '', ''), ('Testability', '', '', ''), ('Total', '', '', '')], cols=['Criterion', 'Idea 1', 'Idea 2', 'Idea 3'], blank=True)),
                   tool('✂️ Low-fi prototype options', ul(['Paper version or storyboard', 'Cards or a board you can play', 'A script someone can act out', 'Slides or a clickable mock-up', 'A table-top exhibit with sticky-note labels']) + '<p class="fine">Rough is right. You’re building something to test, not to sell.</p>')]),
        dict(n=9, stage='prototype', title='Build a prototype',
             goal='Finish a rough version that someone can actually try.',
             steps=['Build the core: the part your audience uses or does.',
                    'History check: is every fact backed by a source? Add a short source note.',
                    'Try it with a classmate for 2 minutes. Fix the biggest problem.',
                    'Decide what you want to find out when you test it.'],
             save='Photos or files of your prototype, the source note, what you fixed.',
             help=[tool('🤖 Using AI', '<p>AI can help you <strong>make</strong> parts of your prototype. It can’t do the <strong>thinking</strong>: your sources, claim, audience and choices must be yours. Say if and how you used it. Your teacher will confirm the exact rules.</p>'),
                   tool('✔️ History check', ul(['Every date, name and number is in your sources.', 'Your claim from Checkpoint A is visible in the product.', 'You show more than one view where it matters.']))]),
    ],
    after='\n      <p class="fine">No checkpoint in this sprint. Your teacher will give you feedback on your chosen idea and prototype.</p>',
))

# ---------------- Sprint 5 ----------------
SPRINTS.append(dict(
    n=5, slug='sprint5', title='Test and Reflect', icon='📣', stages=['test', 'reflect'], classes='10–11',
    marquee='SPRINT 5 • CLASSES 10–11 • WATCH THEM USE IT • WHAT DID THEY DO? • BEFORE → AFTER → BECAUSE • SHARE IT!',
    where='Stages 6–7 of 7: <strong>TEST</strong> then <strong>REFLECT &amp; SHARE</strong>. The finish line.',
    byend=['Test evidence from real people in your audience', 'One revision, explained with evidence', 'Checkpoint C handed in'],
    pre='',
    classes_list=[
        dict(n=10, stage='test', title='Test with your audience',
             goal='Watch real people from your audience use your prototype.',
             steps=['Fill in the test plan.',
                    'Test with 2–3 people. Say as little as you can, and watch.',
                    'Fill in the feedback table as you go.',
                    'Afterwards, circle the biggest problem and the biggest win.'],
             save='Test plan, feedback table, any photos (with permission).',
             help=[tool('📝 Test plan', table('Test plan', [
                        ('Who will test it?', 'Real members of your audience'),
                        ('What will they do?', 'The task you give them, in one sentence'),
                        ('What do we want to find out?', 'Link to your success criteria'),
                        ('What will we watch for?', 'Where they get stuck, smile, give up, talk')])),
                   tool('👀 Feedback capture', table('During the test', [('Tester 1', '', '', ''), ('Tester 2', '', '', ''), ('Tester 3', '', '', '')], cols=['', 'What they did', 'What they said', 'What we noticed'], blank=True)),
                   '<p class="fine">The red-box rules from Sprint 3 still apply: approval, consent, no recording without permission.</p>']),
        dict(n=11, stage='reflect', title='Revise, share, reflect',
             goal='Improve your prototype from the evidence, share it, and explain what you learned.',
             steps=['Make one revision, or explain why the evidence says don’t change it.',
                    'Share it: let people try it, not just watch.',
                    'Answer the reflection prompts.',
                    'Hand in Checkpoint C.'],
             save='Revision record, final prototype, reflection, AI-use note if you used AI.',
             help=[tool('🔁 Revision record', table('What changed', [('Change 1', '', '', '')], cols=['', 'Before', 'After', 'Because (evidence)'], blank=True)),
                   tool('🎤 Sharing tips', ul(['Hand it over: let people use it.', 'One sentence on the history behind it.', 'Ask one question afterwards: what will you remember?'])),
                   tool('🪞 Reflection prompts', ul(['What is your history claim, and which evidence matters most?', 'What did your audience need, and how do you know?', 'Which design choice came from your history, and which from your audience?', 'What changed after testing, and why?', 'What are you still unsure about?']))]),
    ],
    after=checkpoint('C', 'Prototype, Test and Reflect', 11,
                     ['Idea evidence: alternatives you considered and why you chose this one',
                      'A prototype your audience can use, take part in or experience',
                      'Test plan and evidence: what people did and said',
                      'A revision, or a reasoned explanation of why not',
                      'Your presentation or demo and your reflection',
                      'An AI-use note if you used AI'],
                     ['People do something with your product, not just look at it.',
                      'Your evidence shows what testers did, not just your opinion.',
                      'Your revision points to specific feedback.',
                      'Your reflection links history claim, audience need and design choices.',
                      'The history is accurate and sourced.'],
                     'checkpoint-c') + '\n      <div class="finish-note">🏁 <strong>Finish line.</strong> You turned a piece of history into something people can experience. Share it!</div>',
))


def page(sp):
    s1 = open(os.path.join(ROOT, 'sprint1', 'index.html')).read() if False else None
    prev_link = '<a class="taskbar-link" href="../sprint%d/">← Sprint %d</a>' % (sp['n'] - 1, sp['n'] - 1) if sp['n'] > 1 else '<a class="taskbar-link" href="../nineties/">📼 1990–2015 Intro</a>'
    nxt = f'<a class="btn" href="../sprint{sp["n"]+1}/">Next: Sprint {sp["n"]+1} →</a>' if sp['n'] < 5 else ''
    prv = f'<a class="btn" href="../sprint{sp["n"]-1}/">← Sprint {sp["n"]-1}</a>' if sp['n'] > 1 else ''
    classes = ''.join(klass(c, i == 0) for i, c in enumerate(sp['classes_list']))
    jump = ''.join(f'<a href="#class{c["n"]}">Class {c["n"]}</a>' for c in sp['classes_list'])
    if 'checkpoint-' in sp['after']:
        L_ = 'ABC'[[2, 3, 5].index(sp['n'])]
        jump += f'<a href="#checkpoint-{L_.lower()}">Checkpoint {L_}</a>'
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>MOA26: Sprint {sp['n']} — {sp['title']}</title>
  <link rel="icon" href="../moafav.png">
  <link rel="stylesheet" href="../style.css?v={V}">
</head>
<body>
<div class="taskbar"><span class="taskbar-title">MOA26: Modern Origin Archive</span><a class="taskbar-link" href="../today/">📅 Today</a><a class="taskbar-link" href="../">🗺 Project Map</a>{prev_link}<span id="taskbar-clock" class="taskbar-clock">00:00</span></div>
<div class="marquee-bar"><marquee>{sp['marquee']}</marquee></div>
<div class="badge-strip" aria-label="MOA26 site badges"><span class="pixel-badge badge-pink">MOA26<br>HISTORY WEB</span><span class="pixel-badge badge-blue">MADE OF<br>QUESTIONS</span><span class="pixel-badge badge-yellow">UNDER<br>CONSTRUCTION</span></div>
<div class="layout">
  <aside class="sidebar">
    <div class="sidebar-window"><div class="sidebar-titlebar">MOA26 NAVIGATION</div><div class="site-logo"><strong>MOA26</strong><span>History • people • making</span></div><div id="main-nav"></div><div class="sidebar-extra"><div class="sidebar-extra-title">✦ The 90s Detour</div><div id="cool-links"></div></div><div class="font-control"><span>Text</span><button id="font-smaller" aria-label="Make text smaller">−</button><span id="text-size">16px</span><button id="font-larger" aria-label="Make text larger">+</button></div></div>
  </aside>
  <main class="main-window">
    <div class="main-titlebar">{sp['icon']} SPRINT {sp['n']} — {sp['title'].upper()}</div>
    <div class="content">
      <div class="where"><span class="where-k">Where you are</span> Sprint {sp['n']} of 5 · Classes {sp['classes']} · {sp['where']}</div>
      {strip(sp['stages'])}
      <div class="byend"><h2 class="byend-h">By the end of this sprint you will have…</h2>{ul(sp['byend'])}</div>{sp['pre']}
      <nav class="class-jump" aria-label="Jump to">{jump}</nav>
      <p class="fine open-hint">Click a heading to open or close it.</p>{classes}{sp['after']}
      <p class="nav-btns">{prv}<a class="btn" href="../">🗺 Project Map</a>{nxt}</p>
    </div>
    <div class="page-footer"><span>MOA26 • Sprint {sp['n']}</span><span>{sp['title']}</span><span>Classes {sp['classes']} ✦</span></div>
  </main>
</div>
<script src="../nav.js?v={V}"></script>
</body>
</html>
'''


for sp in SPRINTS:
    d = os.path.join(ROOT, sp['slug'])
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w').write(page(sp))
    print('wrote', d)
