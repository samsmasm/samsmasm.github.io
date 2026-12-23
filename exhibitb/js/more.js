/* The nine supporting cases that have no "know" block in Exhibit A yet: story boxes, three figures and a diagram.
   Every figure is a rounded copy of a sourced one in /exhibita/js/data.js. Logged in /exhibita/FACTCHECK.md, 181 to 207.
   Same shape as "know" there (see /exhibita/CLAUDE.md). If a case gets its own "know" in data.js, that one wins. */
(function (root) {
  "use strict";
  var MORE = {
    "google-market-power": {
      flow: [["One dominant firm", "Most people search with Google, which gives it more data"], ["Barriers to entry", "It paid to be the default on phones and browsers"], ["Regulators act", "Courts in the US and EU ruled against it"]],
      claims: [
        { t: "Google handled about {89%} of general searches in the US in 2020, so it dominated the market.", label: "Google's share of US searches, 2020", num: "89%", of: "of general searches", squares: [89, 100], so: "So it dominated the market" },
        { t: "Google paid more than {$26 billion} in 2021 to be the default search engine on phones and browsers, so rivals found it hard to reach users.", label: "Paid to be the default search engine, 2021", num: "$26 billion", of: "or more", so: "So rivals found it hard to reach users" },
        { t: "Google Services kept about {41%} of its revenue as operating profit in 2025, so it is a very profitable firm.", label: "Operating profit of Google Services, 2025", num: "41%", of: "of revenue", squares: [41, 100], so: "So it is a very profitable firm" }
      ],
      diagram: "monopoly", caption: "The firm produces where MC = MR and charges P, which is above average cost. The shaded area is abnormal profit. It lasts because barriers to entry keep rivals out.",
      best: ["market-power"], time: "About 5 minutes", start: 0
    },
    "berlin-rent-cap": {
      flow: [["The cap", "From 2020, rents on older flats are frozen"], ["The effect", "Rents fall, but far fewer flats are advertised"], ["The end", "A court strikes the law down in 2021"]],
      claims: [
        { t: "In the first month of the cap, advertised rents on capped flats fell by about {7 to 11%} compared with uncapped flats, so tenants who found one paid less.", label: "Fall in advertised rents on capped flats", num: "7 to 11%", of: "compared with uncapped flats", so: "So tenants who found one paid less" },
        { t: "By late 2021, adverts for capped flats on one property portal were about {70%} below their mid 2017 level, so far fewer flats were on offer.", label: "Adverts for capped flats", num: "70%", of: "fall", bars: [["2017", 100, ""], ["2021", 30, ""]], max: 100, key: "On one property portal, immowelt.de", so: "So far fewer flats were on offer" },
        { t: "Only about {1 in 4} adverts kept to the cap, so most landlords who advertised asked for more than it allowed.", label: "Adverts that kept to the cap", num: "1 in 4", of: "adverts", squares: [1, 4], so: "So most landlords who advertised asked for more" }
      ],
      diagram: "ceiling", caption: "A maximum rent below the market rent raises the number of flats people want and cuts the number offered, so there is a shortage.",
      best: ["price-ceilings"], time: "About 5 minutes", start: 0
    },
    "scotland-mup": {
      flow: [["The problem", "Cheap strong alcohol harms the heaviest drinkers"], ["The policy", "A minimum price for each unit of alcohol from 2018"], ["The result", "Fewer deaths, but little change for dependent drinkers"]],
      claims: [
        { t: "Scotland's minimum price for a unit of alcohol rose from {50p} to {65p} in 2024, so the cheapest drinks cost more.", label: "Minimum price for a unit of alcohol", bars: [["2018", 50, "50p"], ["2024", 65, "65p"]], max: 65, so: "So the cheapest drinks cost more" },
        { t: "Alcohol sales per adult fell by about {3%} after minimum pricing began, so people bought only a little less overall.", label: "Fall in alcohol sales per adult", num: "3%", of: "fall", squares: [3, 100], key: "Each square is 1% of sales", so: "So people bought only a little less overall" },
        { t: "Deaths wholly caused by alcohol were an estimated {13%} lower than they would have been, compared with England, so it can be used as a success case.", label: "Estimated cut in deaths caused by alcohol, 2018 to 2020", num: "13%", of: "lower, compared with England", squares: [13, 100], key: "Each square is 1% of the deaths expected without the policy", so: "So it can be used as a success case" }
      ],
      diagram: "floor", caption: "A minimum price above the market price cuts the amount people buy from Q1 to Q2. Sellers keep the higher price, so the government gets no tax from it.",
      best: ["price-floors"], time: "About 5 minutes", start: 0
    },
    "turkey-lira": {
      flow: [["Rates cut", "In 2021 the central bank cuts rates while prices are rising fast"], ["The lira falls", "Imports cost more, so inflation climbs"], ["The U-turn", "From 2023 rates rise sharply and inflation slowly falls"]],
      claims: [
        { t: "Turkey cut its interest rate from {19%} to {14%} in late 2021 while inflation was rising, so it did the opposite of the standard advice.", label: "Turkey's interest rate, late 2021", bars: [["Sept", 19, "19%"], ["Dec", 14, "14%"]], max: 19, so: "So it did the opposite of the standard advice" },
        { t: "The price of a US dollar rose from about {8} to {17} lira between September and December 2021, so the lira lost about half its value.", label: "Lira needed to buy one US dollar, 2021", bars: [["Sept", 8.29, "8"], ["Dec", 17.47, "17"]], max: 17.47, so: "So the lira lost about half its value" },
        { t: "Inflation peaked at about {86%} in October 2022, so it was far above the central bank's {5%} target.", label: "Inflation, October 2022", bars: [["Target", 5, "5%"], ["Peak", 85.51, "86%"]], max: 85.51, so: "So it was far above the central bank's target" }
      ],
      diagram: "lira", caption: "Low interest rates make saving in lira less attractive, so more lira are sold and the value falls.",
      best: ["exchange-fall", "monetary-inflation"], time: "About 5 minutes", start: 0
    },
    "greece-austerity": {
      flow: [["The bailout", "From 2010 lenders ask for spending cuts and tax rises"], ["The cost", "Output falls for years and unemployment soars"], ["The debt", "The deficit closes, but the debt ratio keeps rising"]],
      claims: [
        { t: "By 2013, Greece's real GDP was about {27%} below its 2008 level, so the economy shrank by more than a quarter.", label: "Greece's real GDP", num: "27%", of: "fall", bars: [["2008", 100, ""], ["2013", 73, ""]], max: 100, so: "So the economy shrank by more than a quarter" },
        { t: "Unemployment rose from about {10%} in 2009 to {28%} in 2013, so more than one in four workers had no job.", label: "Unemployment rate", bars: [["2009", 9.8, "10%"], ["2013", 27.8, "28%"]], max: 100, so: "So more than one in four workers had no job" },
        { t: "Government debt rose from about {129%} of GDP in 2009 to {183%} in 2016, so the debt ratio rose even though the deficit was closed.", label: "Government debt as a share of GDP", bars: [["2009", 128.5, "129%"], ["2016", 183.1, "183%"]], max: 183.1, so: "So the debt ratio rose even though the deficit was closed" }
      ],
      diagram: "adleft", caption: "Spending cuts and tax rises shift AD left, so real GDP falls. If GDP falls faster than debt, the debt ratio rises.",
      best: ["fiscal"], time: "About 5 minutes", start: 0
    },
    "us-rescue-plan": {
      flow: [["The package", "In March 2021 the US sends cash payments and aid to states"], ["Jobs", "Unemployment falls quickly"], ["Prices", "Inflation rises, and economists disagree on how much was due to the plan"]],
      claims: [
        { t: "The plan was expected to add about {$1.8 trillion} to the US deficit over 2021 to 2031, so it was a very large fiscal stimulus.", label: "Expected cost to the US budget, 2021 to 2031", num: "$1.8 trillion", of: "added to the deficit", so: "So it was a very large fiscal stimulus" },
        { t: "Unemployment fell from {6.1%} in March 2021 to {3.5%} in July 2022, so it was back to its level before the pandemic.", label: "US unemployment rate", bars: [["2021", 6.1, "6.1%"], ["2022", 3.5, "3.5%"]], max: 6.1, key: "March 2021 and July 2022", so: "So it was back to its level before the pandemic" },
        { t: "Prices rose by {9.1%} in the year to June 2022, so inflation was the highest for about 40 years.", label: "US inflation, year to June 2022", num: "9.1%", of: "in a year", so: "So inflation was the highest for about 40 years" }
      ],
      diagram: "adright", caption: "Payments and government spending shift AD right. Real GDP rises, but so does the price level.",
      best: ["fiscal"], time: "About 5 minutes", start: 0
    },
    "us-china-tariffs": {
      flow: [["US tariffs", "From 2018 the US taxes many Chinese goods"], ["China hits back", "It puts tariffs on US goods such as soybeans"], ["Who pays?", "US buyers pay more, and farmers need support"]],
      claims: [
        { t: "US soybean exports to China fell from about {$12 billion} in 2017 to {$3 billion} in 2018, so US farmers lost sales when China hit back.", label: "US soybean exports to China", bars: [["2017", 12.2, "$12bn"], ["2018", 3.1, "$3bn"]], max: 12.2, so: "So US farmers lost sales when China hit back" },
        { t: "The US government paid farmers about {$23 billion} for 2018 and 2019, so taxpayers covered part of the cost.", label: "Support paid to US farmers, 2018 and 2019", num: "$23 billion", of: "", so: "So taxpayers covered part of the cost" },
        { t: "The total US goods deficit grew from about {$870 billion} in 2018 to {$1,235 billion} in 2025, so it did not shrink even though the deficit with China did.", label: "Total US goods deficit", bars: [["2018", 870, "$870bn"], ["2025", 1235, "$1,235bn"]], max: 1235, so: "So it did not shrink, even though the deficit with China did" }
      ],
      diagram: "ustariff", caption: "A tariff raises the price that buyers pay. Firms at home make more, buyers buy less, and imports fall.",
      best: ["protection"], time: "About 5 minutes", start: 0
    },
    "fed-2008-qe": {
      flow: [["The crisis", "In 2008 the economy sinks and rates are cut to almost zero"], ["The new tool", "The Fed buys bonds on a huge scale (QE)"], ["The result", "Lasting deflation is avoided, but the recovery is slow"]],
      claims: [
        { t: "The Fed kept its interest rate near zero for {7 years}, from December 2008 to December 2015, so it had almost no room to cut further.", label: "Time with interest rates near zero", num: "7 years", of: "from 2008 to 2015", so: "So it had almost no room to cut further" },
        { t: "The Fed's total assets grew from about {$0.9 trillion} in June 2008 to {$4.5 trillion} at the end of 2014, so it bought bonds on a huge scale.", label: "The Fed's total assets", bars: [["2008", 0.9, "$0.9tn"], ["2014", 4.5, "$4.5tn"]], max: 4.5, so: "So it bought bonds on a huge scale" },
        { t: "Unemployment fell from {10%} in October 2009 to {5%} in December 2015, so the economy recovered, but slowly.", label: "US unemployment rate", bars: [["2009", 10, "10%"], ["2015", 5, "5%"]], max: 10, so: "So the economy recovered, but slowly" }
      ],
      diagram: "adright", caption: "QE lowers long-term interest rates, so people and firms borrow and spend more. AD shifts right, which helps to stop prices falling.",
      best: ["monetary-deflation"], time: "About 5 minutes", start: 0
    },
    "nz-supermarkets": {
      flow: [["Two big firms", "Woolworths and Foodstuffs sell most groceries"], ["High barriers", "Rivals struggle to find sites and wholesale supply"], ["New rules", "The government lowers barriers, but change is slow"]],
      claims: [
        { t: "The major retailers had about {82%} of grocery sales in 2025, so the market is close to a duopoly.", label: "Major retailers' share of grocery sales, 2025", num: "82%", of: "of grocery sales", squares: [82, 100], so: "So the market is close to a duopoly" },
        { t: "The major retailers earned returns of about {13%} a year from 2015 to 2019, against a normal return of about {5.5%}, so they made abnormal profit.", label: "Return on capital a year, 2015 to 2019", bars: [["Normal", 5.5, "5.5%"], ["Actual", 12.9, "13%"]], max: 12.9, so: "So they made abnormal profit" },
        { t: "The regulator found about {90} land covenants, and over 100 lease deals, that kept rival supermarkets off sites, so it was hard for new firms to enter.", label: "Land covenants that kept rivals off sites", num: "About 90", of: "and over 100 lease deals", so: "So it was hard for new firms to enter" }
      ],
      diagram: "monopoly", caption: "A simple model of a firm with market power. It charges P, above average cost, and the shaded area is abnormal profit. Barriers to entry stop rivals competing it away.",
      best: ["market-power"], time: "About 5 minutes", start: 0
    }
  };
  root.CASEBANK.examples.forEach(function (e) { e.know = e.know || MORE[e.id]; });

  /* ---------- diagrams Exhibit A does not have. Models, not drawn to data ---------- */
  var INK = "#000", OLD = "#595959", NEW = "#0b3fb8";
  function line(x1, y1, x2, y2, c, w) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (c || INK) + '" stroke-width="' + (w || 2.2) + '"/>'; }
  function dash(x1, y1, x2, y2, c) { return line(x1, y1, x2, y2, c || OLD, 1.2).replace("/>", ' stroke-dasharray="4 4"/>'); }
  function text(x, y, t, c, anchor) { return '<text x="' + x + '" y="' + y + '" fill="' + (c || INK) + '" text-anchor="' + (anchor || "start") + '">' + t + "</text>"; }
  function sub(a, b) { return a + '<tspan dy="4" font-size="10">' + b + "</tspan>"; }
  function arrow(x1, x2, y, c, both) {
    function head(x, d) { return '<path d="M' + x + " " + y + "l" + (-7 * d) + ' -4.5v9z" fill="' + c + '"/>'; }
    return line(x1 + (both ? 5 : 0), y, x2 - 5, y, c) + head(x2, 1) + (both ? head(x1, -1) : "");
  }
  function axes(yl, xl, right, xy) { right = right || 340; return line(45, 20, 45, 240, INK, 1.6) + line(45, 240, right, 240, INK, 1.6) + text(8, 14, yl) + text(right, xy || 274, xl, INK, "end"); }
  function market(d, s) { return line(70, 60, 290, 215) + text(294, 220, d) + line(70, 215, 290, 60) + text(294, 62, s); }
  var DRAW = {
    monopoly: { w: 360, h: 285, alt: "A firm with market power produces Q, where marginal cost equals marginal revenue, and charges price P, above average cost. The gap is abnormal profit.",
      draw: function () {
        return '<path d="M45 109.700H150.500V134.700H45z" fill="#000" opacity=".2"/>' + axes("Price, costs", "Quantity") +
          line(60, 50, 310, 215) + text(306, 232, "D = AR", INK, "middle") + line(60, 59.9, 190, 231.5, OLD) + text(196, 234, "MR", OLD) +
          line(70, 225, 290, 100) + text(294, 100, "MC") + '<path d="M120 125.400Q220 161.500 320 121.700" fill="none" stroke="#000" stroke-width="2.200"/>' + text(324, 124, "AC") +
          dash(45, 109.7, 150.5, 109.7) + dash(45, 134.7, 150.5, 134.7) + dash(150.5, 109.7, 150.5, 240) +
          text(39, 114, "P", NEW, "end") + text(150.5, 256, "Q", NEW, "middle") + text(72, 127, "Profit", INK, "middle");
      } },
    ceiling: { w: 350, h: 300, alt: "Market for flats with a maximum rent below the market rent. The quantity demanded, Qd, is more than the quantity supplied, Qs, so there is a shortage.",
      draw: function () {
        return axes("Rent", "Flats for rent", 340, 292) + market("D", "S") + dash(45, 137.5, 180, 137.5) + text(39, 142, sub("P", 1), INK, "end") +
          line(45, 180, 335, 180, NEW, 3) + text(338, 173, "Maximum rent", NEW, "end") +
          dash(119.7, 180, 119.7, 240) + dash(240.3, 180, 240.3, 240) + text(119.7, 256, "Qs", INK, "middle") + text(240.3, 256, "Qd", INK, "middle") +
          arrow(119.7, 240.3, 226, NEW, 1) + text(180, 220, "Shortage", NEW, "middle");
      } },
    floor: { w: 350, h: 285, alt: "Market for alcohol with a minimum price above the market price. The quantity bought falls from Q1 to Q2.",
      draw: function () {
        return axes("Price", "Quantity of alcohol") + market("D", "S") + dash(45, 137.5, 180, 137.5) + dash(180, 137.5, 180, 240) + text(39, 142, sub("P", 1), INK, "end") + text(180, 256, sub("Q", 1), INK, "middle") +
          line(45, 95, 335, 95, NEW, 3) + text(338, 111, "Minimum price", NEW, "end") + text(39, 99, sub("P", 2), NEW, "end") +
          dash(119.7, 95, 119.7, 240, NEW) + text(119.7, 256, sub("Q", 2), NEW, "middle");
      } },
    lira: { w: 350, h: 285, alt: "Market for lira. Supply shifts right from S1 to S2 and the exchange rate falls from e1 to e2.",
      draw: function () {
        return axes("Value of the lira in US dollars", "Quantity of lira") + dash(45, 137.5, 180, 137.5) + dash(45, 158.6, 210, 158.6) + dash(180, 137.5, 180, 240) + dash(210, 158.6, 210, 240) +
          text(39, 141, sub("e", 1), INK, "end") + text(39, 163, sub("e", 2), INK, "end") + text(178, 256, sub("Q", 1), INK, "middle") + text(212, 256, sub("Q", 2), INK, "middle") +
          line(70, 60, 290, 215) + text(294, 220, "D") + line(70, 215, 290, 60, OLD) + text(286, 52, sub("S", 1), OLD, "middle") +
          line(130, 215, 325, 77.6, NEW, 3) + text(326, 70, sub("S", 2), NEW, "middle") + arrow(260, 308, 88, NEW);
      } },
    adright: { w: 365, h: 285, alt: "Aggregate demand shifts right from AD1 to AD2. Real GDP rises from Y1 to Y2 and the price level rises from P1 to P2.",
      draw: function () {
        return axes("Price level", "Real GDP") + dash(45, 155.1, 165, 155.1) + dash(165, 155.1, 165, 240) + dash(45, 120.4, 220, 120.4) + dash(220, 120.4, 220, 240) +
          text(39, 159, sub("P", 1), INK, "end") + text(39, 124, sub("P", 2), INK, "end") + text(165, 256, sub("Y", 1), INK, "middle") + text(220, 256, sub("Y", 2), INK, "middle") +
          line(70, 215, 300, 70) + text(304, 72, "SRAS") + line(75, 83.1, 260, 231, OLD) + text(265, 234, sub("AD", 1), OLD) +
          line(110, 32.4, 320, 200.4, NEW, 3) + text(324, 205, sub("AD", 2), NEW) + arrow(88, 172, 88, NEW);
      } },
    ustariff: { w: 385, h: 318, alt: "Domestic supply and demand with the world price and a higher price after a tariff. Imports are smaller after the tariff.",
      draw: function () {
        return axes("Price", "Quantity", 375, 312) + line(60, 225, 270, 45) + text(275, 46, "Domestic S") + line(60, 50, 300, 228) + text(305, 236, "D") +
          line(45, 212, 370, 212, OLD) + text(370, 207, "World price", OLD, "end") + line(45, 170, 370, 170, NEW, 3) + text(370, 164, "World price + tariff", NEW, "end") +
          dash(75.2, 212, 75.2, 286) + dash(278.4, 212, 278.4, 286) + dash(124.2, 170, 124.2, 262, NEW) + dash(221.8, 170, 221.8, 262, NEW) +
          arrow(124.2, 221.8, 262, NEW, 1) + text(173, 257, "Imports after", NEW, "middle") + arrow(75.2, 278.4, 286, OLD, 1) + text(284, 290, "Imports before", OLD);
      } }
  };
  var fromA = root.ExhibitDiagram;
  root.ExhibitDiagram = function (name, caption) {
    var d = DRAW[name];
    if (!d) return fromA(name, caption);
    return '<figure class="diagram"><svg viewBox="0 0 ' + d.w + " " + d.h + '" role="img" aria-label="' + d.alt + '">' + d.draw() + "</svg><figcaption>" + caption + "</figcaption></figure>";
  };
})(window);
