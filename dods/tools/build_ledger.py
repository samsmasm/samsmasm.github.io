#!/usr/bin/env python3
"""Builds the cards in ledger.html (between the cards markers) and adds today's figures to data/figures.csv.
1885 side: data/figures.json (Dods's words, checked by the page against diary.json).
Today side: data/today.json (researched December 2026, one entry per figure with source and date).
Run from the dods folder: python3 tools/build_ledger.py"""
import json, csv, html, re
fig = {f['id']: f for f in json.load(open('data/figures.json'))}
today = json.load(open('data/today.json'))
E_ = html.escape

def src(t, u): return f'<a href="{E_(u)}">{E_(t)}</a>'

def card(figs, place, holds, why, table, rows, sources, extra_quotes=()):
    f0 = fig[figs[0]]
    y, m, d = f0['date'].split('-')
    months = 'January February March April May June July August September October November December'.split()
    date = f'{int(d)} {months[int(m)-1]} {y}'
    quotes = ''.join(f'  <p class="quote" data-quote="{E_(fig[i]["quote"], quote=True)}"></p>\n' for i in figs)
    pages = ' and '.join(sorted({f"p. {fig[i]['page']}" for i in figs}, key=lambda x: int(x[3:])))
    out = f'  <div class="m-left"><span class="date">{date}</span><br>{E_(place)}<br>{pages}</div>\n{quotes}'
    out += f'  <div class="m-right"><span class="holds">{holds}</span>{why}</div>\n'
    out += f'  <table class="ledger" aria-label="{E_(table)}, 1885 and today">\n    <colgroup><col><col class="c1885"><col class="cnow"></colgroup>\n'
    out += f'    <thead><tr><th scope="col">{E_(table)}</th><th scope="col">1885</th><th scope="col">Today</th></tr></thead>\n    <tbody>\n'
    for item, isub, then, tsub, now, nsub in rows:
        def cell(v, s, cls):
            if v is None: return f'<td class="fig pending">to come</td>'
            return f'<td class="fig{cls}">{v}' + (f'<span class="sub">{s}</span>' if s else '') + '</td>'
        out += f'      <tr><td class="item">{item}' + (f'<span class="sub">{isub}</span>' if isub else '') + '</td>'
        out += cell(then, tsub, ' c1885') + cell(now, nsub, '') + '</tr>\n'
    out += f'    </tbody>\n  </table>\n  <p class="sources">{sources}</p>\n\n  <div class="gap"></div>\n\n'
    return out

items = []
def add(figs, *a, **k):
    items.append((fig[figs[0]]['page'], card(figs, *a, **k)))
# 1. Rail to Lower Hutt
add(['f05', 'f06'], 'Wellington', 'Rough',
  'The line is the same one, and the distance matches. Fares are the weak point: Dods’s split of “3 &amp; 2d” into first and second class is the transcription’s reading, and modern fares are charged by zone, with no classes. The only zone table found is from July 2024, so $0.52 is a floor.',
  'Wellington to Lower Hutt by rail',
  [('Distance', 'Wellington to Lower Hutt', '9 miles', '14.5 km', '15.5 km', 'to Waterloo, about 9.6 miles'),
   ('Time', '', '<span class="pending">not given</span>', '', 'about 20 minutes', 'trains every 30 minutes'),
   ('Fare per mile', 'first class then, one fare now', '3d', '£0.0125', '$0.52', 'Snapper peak, July 2024'),
   ('Fare per mile', 'second class then', '2d', '£0.0083', '$0.52', 'same fare, no classes')],
  'Today: distance and running time from ' + src('Hutt Valley Line (Wikipedia)', 'https://en.wikipedia.org/wiki/Hutt_Valley_Line') + '. Fare: a four-zone adult Snapper peak fare of $4.97 from ' + src('Metlink tickets and fares', 'https://app.metlink.org.nz/getting-started/tickets-and-fares-2') + ', divided by 15.5 km. Metlink raised fares again in 2026, so today’s true figure is higher.')

# 2. Butter
items.append((14, '''  <div class="m-left"><span class="date">24 January 1885</span><br>Wellington<br>p. 14</div>
  <p class="quote" data-quote="He keeps 12 cows &amp; a pony and has a man to milk and deliver butter in Wellington to private consumers at 1/- [p lb?]."></p>
  <div class="m-right"><span class="holds">Close</span>A pound of butter is much the same thing in both years. His was farm butter delivered to the door; today's figure is the cheapest brand on a supermarket shelf. The unit is itself a best guess: Dods's "[p lb?]" is hard to read.</div>
  <table class="ledger" aria-label="Butter in Wellington, 1885 and today">
    <colgroup><col><col class="c1885"><col class="cnow"></colgroup>
    <thead><tr><th scope="col">Butter</th><th scope="col">1885</th><th scope="col">Today</th></tr></thead>
    <tbody>
      <tr><td class="item">Per pound<span class="sub">delivered in Wellington</span></td><td class="fig c1885">1s 0d<span class="sub">£0.050</span></td><td class="fig">$7.52<span class="sub">June 2026</span></td></tr>
      <tr><td class="item">Per 500 grams<span class="sub">converted</span></td><td class="fig c1885">1s 1¼d<span class="sub">£0.055</span></td><td class="fig">$8.29<span class="sub">June 2026</span></td></tr>
    </tbody>
  </table>
  <p class="sources">Today: Stats NZ, Food Price Index, selected monthly weighted average prices, salted butter (cheapest available), 500 g, New Zealand, June 2026, including GST (via <a href="https://figure.nz/chart/WNZOpEoBKRyz4hBh-K8zPq11jO3mc5J7u">Figure.NZ</a>). Per pound worked out at 453.6 g.</p>

  <div class="gap"></div>

'''))
# 3. Mortgages
add(['f10'], 'Wellington', 'Rough',
  'Both are the cost of borrowing against land, but Dods was told about farm mortgages in a young colony, and the Reserve Bank’s rates are for new home loans. Farm lending today is priced differently again.',
  'Interest on mortgages',
  [('Interest a year', 'farm mortgages then, home loans now', '8% and 10%', '', '6.15%', 'floating, May 2026<br>5.26% fixed one year')],
  'Today: Reserve Bank of New Zealand, ' + src('new residential mortgage standard interest rates', 'https://www.rbnz.govt.nz/statistics/series/exchange-and-interest-rates/new-residential-mortgage-standard-interest-rates') + ', May 2026. Dods does not say “a year”; it is assumed.')

# 4. Wellington price list
add(['f18', 'f15'], 'Wellington', 'Rough',
  'Dods gives prices without units. A pound of meat, a four-pound loaf and a quart of milk are the usual units of the time but are assumptions. Today’s beef is blade steak, the mutton column is roasting lamb or hogget because no mutton price is published, and the loaf is scaled up from a 600 g sliced loaf. His hotel charge included meals; the modern figure is the room alone.',
  'Wellington prices',
  [('Beef', 'unit not given, probably per lb', '4d', '£0.017', '$13.68', 'per lb, blade steak<br>mince $10.94'),
   ('Mutton', 'unit not given, probably per lb', '5d', '£0.021', '$11.98', 'per lb, roasting lamb<br>chops $10.85'),
   ('Bread', 'Dods’s own “(?)”', '8d', '£0.033', '$6.99', 'per 4 lb loaf<br>$2.33 a 600 g loaf'),
   ('Milk', 'unit not given', '4d', '£0.017', '$2.87', 'per quart<br>$2.52 a litre'),
   ('Hotel, per day', '“a deduction when away from meals”', '10s 0d', '£0.500', '$195', 'room only, a night<br>Wellington average')],
  'Today: Stats NZ Food Price Index, selected monthly weighted average prices, June 2026 (via Figure.NZ: ' + src('beef', 'https://figure.nz/chart/WNZOpEoBKRyz4hBh-eZu4kYAVvsbqjOd9') + ', ' + src('lamb', 'https://figure.nz/chart/WNZOpEoBKRyz4hBh-VD9ATIKtQ6J6LAZ7') + ', ' + src('bread', 'https://figure.nz/chart/WNZOpEoBKRyz4hBh-Ow4Mp0dOZx5SWc7O') + ', ' + src('milk', 'https://figure.nz/chart/WNZOpEoBKRyz4hBh-BvNCsdPdoTSMl2Pc') + '), converted from kilograms and litres at 453.6 g to the pound and 1.137 litres to the quart. Hotel: ' + src('CBRE, New Zealand hotel figures', 'https://mktgdocs.cbre.com/2299/00b347f4-dd7f-438f-89bd-4ef4eaa57ee7-1931267845/New_Zealand_Hotels_Figures___H.pdf') + ', average room rate, Wellington, year ending December 2025.')

# 5. Populations
add(['f28'], 'Invercargill', 'Rough',
  'Dods writes “forty thousand” for Dunedin, Christchurch and Auckland alike, so treat it as a round guess. Today’s figures are for each town’s urban area, the nearest modern idea of “the town”, and the 2025 ones are provisional.',
  'Population of the towns',
  [('Dunedin', 'p. 20', '40,000', 'Dods’s estimate', '104,000', 'June 2025'),
   ('Christchurch', 'p. 44', '40,000', 'Dods’s estimate', '407,800', 'June 2025'),
   ('Auckland', 'p. 52', '40,000', 'Dods’s estimate', '1,547,200', 'June 2025'),
   ('Invercargill', 'p. 30, “a fourth of that”', '10,000', 'implied', '51,200', 'June 2025'),
   ('Mercury Bay', 'p. 65, now Whitianga', '300', '“perhaps”', '6,140', 'June 2023')],
  'Today: Stats NZ urban area population estimates, read from ' + src('City Population', 'https://www.citypopulation.de/en/newzealand/cities/') + ', which reproduces them; Whitianga from the same site’s New Zealand tables. Dunedin, Christchurch and Auckland also match the figures in ' + src('Wikipedia’s list of urban areas', 'https://en.wikipedia.org/wiki/List_of_populated_places_in_New_Zealand') + '.')

# 6. Oamaru, Timaru, Christchurch
add(['f44', 'f45'], 'Oamaru to Christchurch', 'Close',
  'The distances are almost the same, which says the road follows the old railway’s route. The difference is that Dods took the train and there is no regular passenger train on this stretch now; the road times are for a car.',
  'The south Canterbury coast',
  [('Oamaru to Timaru', '', '50 miles', '', '53 miles', '85 km, about 1 h 3 by road'),
   ('Timaru to Christchurch', '', '100 miles', '', '101 miles', '163 km, about 2 h 20 by road')],
  'Today: road distances and times from ' + src('Rome2rio', 'https://www.rome2rio.com/s/Oamaru/Timaru') + ' and ' + src('DistanceFrom', 'https://distancefrom.co/distance/christchurch-to-timaru/') + '. No regular passenger train found: ' + src('Scoop, November 2025', 'https://www.scoop.co.nz/stories/BU2511/S00458/passenger-rail-to-reconnect-christchurch-dunedin-and-invercargill.htm') + ' and ' + src('Great Journeys NZ', 'https://www.greatjourneysnz.com/short-breaks-and-packages/the-southerner-returns/') + ' describe only special runs.')

# 7. Wages
add(['f54', 'f73'], 'Kinloch and Mercury Bay', 'Rough',
  'These are not like for like. The 15s was piece-rate earnings for cutting and bagging seed, so it varied with the crop; Dods’s 48s is “from”, the bottom of a range, and he does not say whether it is a week. The modern figures are the legal minimum for an adult, with the median wage beside it.',
  'What a man could earn',
  [('A day cutting cocksfoot', 'piece-rate, p. 49', '15s 0d', '£0.75', '$191.60', 'minimum wage, 8 hours<br>$23.95 an hour'),
   ('Timber worker', '“from 48/-”, a week presumed, p. 66', '48s 0d', '£2.40', '$958', 'minimum wage, 40 hours<br>median $1,280 to $1,538')],
  'Today: ' + src('Employment New Zealand, minimum wage from 1 April 2026', 'https://www.employment.govt.nz/news-and-updates/minimum-wage-is-increasing-on-1-april-2026') + '; the daily and weekly sums are the hourly rate times 8 and 40. Median weekly pay for women and men, Stats NZ Household Labour Force Survey, June 2026 (via ' + src('Figure.NZ', 'https://figure.nz/chart/tsPtbVNvycc0iL4w-tZPxwbEKXYxHJu9S') + '). All before tax.')

# 8. Auckland, Cambridge, Rotorua
add(['f56', 'f57'], 'Auckland to Rotorua', 'Rough',
  'The Cambridge to Rotorua distance matches almost exactly. Auckland to Cambridge does not: Dods’s 56 miles is well short of the road, and the railway’s own length has not been checked, so it may be his slip or a different starting point. The modern times are by car and exclude Auckland traffic.',
  'Auckland, Cambridge and Rotorua',
  [('Auckland to Cambridge', 'by rail then', '56 miles', '', '91 miles', '147 km, about 1 h 58 by road'),
   ('Cambridge to Ohinemutu', 'by coach then, now Rotorua', '52 miles', '', '52 miles', '83 km, about 1 h 6 by road')],
  'Today: distances and drive times from ' + src('Cambridge NZ, location', 'https://cambridge.co.nz/about-cambridge/location') + '.')

# 9. Waiwera
add(['f63'], 'Auckland to Waiwera', 'Rough',
  'A steamer on a rough day against a car on a motorway: it shows how much faster the journey is, but the two trips are not the same route. The distance calculator is a secondary source, so check the time on a map before you quote it.',
  'To Waiwera',
  [('Auckland to Waiwera', 'steamer then, car now', '5 hours', 'rough passage', '37 minutes', '42.6 km by road')],
  'Today: ' + src('Himmera distance calculator', 'https://distancecalculator.himmera.com/distance-auckland-waiwera-8339.html') + '.')

# 10. Plymouth
add(['f01'], 'Manchester to Plymouth', 'Close',
  'The same two cities, with the same single change of train. Dods’s time comes from his own start and finish, 12.10 to 9 p.m. Today’s is the fastest on a sample of departures; the average on the same page is about the same as his.',
  'Manchester to Plymouth by train',
  [('Journey time', 'with one change', '8 h 50 min', 'change at Bristol', '5 h 17 min', 'fastest, one change')],
  'Today: ' + src('Trainline, Manchester to Plymouth', 'https://www.thetrainline.com/en-us/train-times/manchester-to-plymouth') + ', sample departures on 1 December 2026.')

# 11. Ship speed
add(['f83'], 'South Atlantic', 'Rough',
  'Dods writes “miles”, and a ship’s speed is normally in nautical miles an hour, so his 15 may be 15 knots, about a quarter faster than the 13 knots shown here. Either way, today’s ships are well ahead.',
  'Speed of a ship',
  [('Ship speed', 'on the voyage home', '15 miles an hour', 'about 13 knots', '16 to 25 knots', 'cruise ships 20 to 25,<br>container ships 16 to 24')],
  'Today: ' + src('Marine Insight, speed of a ship at sea', 'https://www.marineinsight.com/speed-of-a-ship-at-sea/') + ' and ' + src('CruiseMapper', 'https://www.cruisemapper.com/wiki/762-cruise-ship-cruising-speed') + '. A statute mile is 1.609344 km and a knot 1.852 km an hour.')

C = ''.join(h for _, h in sorted(items, key=lambda x: x[0]))
p = 'ledger.html'; s = open(p).read()
a = s.index('<!-- cards:start -->') + len('<!-- cards:start -->\n'); b = s.index('  <!-- cards:end -->')
s = s[:a] + C + s[b:]
open(p, 'w').write(s)

# CSV: add today's columns
by = {}
for t in today:
    by.setdefault(t['id'], []).append(t)
rows = list(csv.DictReader(open('data/figures.csv')))
cols = list(rows[0].keys())
new = ['today_value', 'today_unit', 'today_as_of', 'today_source']
cols = [c for c in cols if c not in new] + new
with open('data/figures.csv', 'w', newline='') as fh:
    w = csv.DictWriter(fh, fieldnames=cols); w.writeheader()
    for r in rows:
        ts = [t for t in by.get(r['id'], []) if t.get('today_value')]
        r['today_value'] = ' | '.join(f"{t.get('label','')+': ' if t.get('label') else ''}{t['today_value']}" for t in ts)
        r['today_unit'] = ' | '.join(t['today_unit'] for t in ts)
        r['today_as_of'] = ' | '.join(t['as_of'] for t in ts)
        r['today_source'] = ' | '.join(sorted({t['source_url'] for t in ts}))
        w.writerow(r)
print('ok', len(C))
