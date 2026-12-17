/*
  Case Bank data. This file is the single source of truth.
  Everything on the site (cards, grid, topic pages, progress) is generated from it.
  Schema and editing rules are in CLAUDE.md.

  STATUS: provisional draft. Every example has verified:false until each data
  point has a source recorded in its "src" field.
*/
window.CASEBANK = {
  meta: {
    title: "Exhibit A",
    subtitle: "Real-world examples for Paper 1 part (b)",
    version: "0.1-draft",
    updated: "2026-12-17"
  },

  roles: {
    success: { letter: "S", label: "Success case", short: "Worked" },
    limit:   { letter: "L", label: "Failure or limit", short: "Fell short" },
    alt:     { letter: "A", label: "Alternative or contrast", short: "Alternative" }
  },

  units: {
    2: "Unit 2: Microeconomics",
    3: "Unit 3: Macroeconomics",
    4: "Unit 4: The global economy"
  },

  /* tier: 1 = most likely tested, 2 = regular, 3 = lower priority. level: "both" or "HL" */
  topics: [
    { id: "price-ceilings",     unit: 2, tier: 1, level: "both", name: "Price ceilings (maximum prices)" },
    { id: "price-floors",       unit: 2, tier: 1, level: "both", name: "Price floors and minimum wages" },
    { id: "market-power",       unit: 2, tier: 1, level: "HL",   name: "Market power and market structures" },
    { id: "externalities-taxes",unit: 2, tier: 2, level: "both", name: "Taxes and charges for negative externalities" },
    { id: "cars",               unit: 2, tier: 2, level: "both", name: "Common access resources" },

    { id: "monetary-inflation", unit: 3, tier: 1, level: "both", name: "Monetary policy and inflation" },
    { id: "monetary-deflation", unit: 3, tier: 1, level: "both", name: "Monetary policy, deflation and recession" },
    { id: "supply-market",      unit: 3, tier: 1, level: "both", name: "Market-based supply-side policies" },
    { id: "supply-interv",      unit: 3, tier: 1, level: "both", name: "Interventionist supply-side policies" },
    { id: "fiscal",             unit: 3, tier: 2, level: "both", name: "Fiscal policy and government debt" },
    { id: "growth-objectives",  unit: 3, tier: 2, level: "both", name: "Growth versus other macro objectives" },
    { id: "inequality",         unit: 3, tier: 2, level: "both", name: "Inequality and redistribution" },

    { id: "dev-govt",           unit: 4, tier: 1, level: "both", name: "Development: government intervention" },
    { id: "dev-market",         unit: 4, tier: 1, level: "both", name: "Development: market-based policies" },
    { id: "dev-fdi",            unit: 4, tier: 1, level: "both", name: "Development: FDI, multinationals and aid" },
    { id: "dev-finance",        unit: 4, tier: 2, level: "both", name: "Development: financial inclusion" },
    { id: "barriers",           unit: 4, tier: 2, level: "both", name: "Barriers: resource dependence and debt" },
    { id: "protection",         unit: 4, tier: 2, level: "both", name: "Trade protection" },
    { id: "exchange-fall",      unit: 4, tier: 2, level: "both", name: "Exchange rate falls" },
    { id: "ca-deficit",         unit: 4, tier: 2, level: "both", name: "Current account deficits" }
  ],

  /*
    resources: [] means "slots to be filled". Add items like:
      { type: "video", title: "Why Japan's economy stalled", url: "https://www.youtube.com/watch?v=XXXXXXXXXXX", note: "5 min" }
    type is one of: video, article, data, audio, slides
  */
  examples: [
    /* ---------------- ANCHORS (serve three or more topics) ---------------- */
    {
      id: "japan-deflation", tier: "anchor", level: "both", verified: false,
      title: "Japan: deflation and the lost decades",
      place: "Japan", period: "1990 to 2024",
      what: [
        "Asset bubble burst around 1990, then weak growth and falling prices on and off for decades",
        "Bank of Japan cut rates to near zero, then tried quantitative easing (2001) and negative rates (2016)",
        "Repeated stimulus packages, many built around public works",
        "Abenomics (2012) mixed easing, stimulus and structural reform",
        "Inflation returned in 2022 and negative rates ended in 2024"
      ],
      data: [
        { t: "Policy interest rate near zero from the mid 1990s", src: "" },
        { t: "Negative policy rate of -0.1% from 2016 to 2024", src: "" },
        { t: "Government debt above 250% of GDP", src: "" },
        { t: "Yen weakened to about 160 per US dollar in 2024, the weakest in decades", src: "" }
      ],
      serves: [
        { topic: "monetary-deflation", role: "limit",   angle: "Rates at zero; QE and negative rates struggled to shift expectations" },
        { topic: "fiscal",             role: "limit",   angle: "Repeated stimulus left debt above 250% of GDP with weak growth" },
        { topic: "supply-interv",      role: "limit",   angle: "1990s public works packages added more debt than growth" },
        { topic: "supply-market",      role: "limit",   angle: "Structural reform arm of Abenomics delivered less than hoped" },
        { topic: "exchange-fall",      role: "success", angle: "Weak yen lifted exporter profits and record tourism" },
        { topic: "exchange-fall",      role: "limit",   angle: "Weak yen raised import costs for households and firms" }
      ],
      resources: [],
      check: {
        q: "Why did cutting interest rates to zero fail to end Japan's deflation?",
        a: "Rates could not fall below zero in practice. People expected prices to keep falling, so they delayed spending and real interest rates stayed high. Weak confidence and weak bank balance sheets limited borrowing."
      }
    },
    {
      id: "uk-us-inflation", tier: "anchor", level: "both", verified: false,
      title: "UK and US: the 2022 inflation surge",
      place: "United Kingdom, United States", period: "2021 to 2024",
      what: [
        "Energy and supply shocks after Covid and the invasion of Ukraine pushed prices up",
        "Central banks raised rates quickly from near zero",
        "UK mini-budget (Sept 2022) hit confidence in sterling and government bonds",
        "Inflation fell back during 2023, but mortgage costs rose"
      ],
      data: [
        { t: "UK CPI inflation peaked at 11.1% (Oct 2022)", src: "" },
        { t: "US CPI inflation peaked at 9.1% (June 2022)", src: "" },
        { t: "US policy rate went from 0 to 0.25% before March 2022 to 5.25 to 5.5% by July 2023", src: "" },
        { t: "Bank of England Bank Rate reached 5.25% in Aug 2023", src: "" },
        { t: "Sterling fell to about $1.04 after the mini-budget (Sept 2022)", src: "" }
      ],
      serves: [
        { topic: "monetary-inflation", role: "success", angle: "Rate rises helped bring inflation down from the peak, with a lag" },
        { topic: "monetary-inflation", role: "limit",   angle: "Cost-push causes such as energy respond less; mortgage holders bore the cost" },
        { topic: "fiscal",             role: "limit",   angle: "Unfunded tax cuts clashed with tight monetary policy and hit confidence" },
        { topic: "fiscal",             role: "alt",     angle: "Monetary tightening, not fiscal action, did the main work on inflation" },
        { topic: "exchange-fall",      role: "limit",   angle: "Weaker sterling raised import prices" }
      ],
      resources: [],
      check: {
        q: "Why might higher interest rates work less well against cost-push inflation than demand-pull inflation?",
        a: "Higher rates reduce aggregate demand but do not lower energy or import costs. They cut inflation mainly by reducing output and employment, so the trade-off with growth and unemployment is larger."
      }
    },
    {
      id: "singapore-model", tier: "anchor", level: "both", verified: false,
      title: "Singapore: a state-led open economy",
      place: "Singapore", period: "1965 to today",
      what: [
        "Government plans infrastructure, skills and housing, but keeps trade and investment open",
        "Economic Development Board courts multinational firms",
        "Public housing built and sold at scale",
        "Congestion pricing on roads",
        "No statutory minimum wage; wage ladders set sector by sector"
      ],
      data: [
        { t: "Electronic Road Pricing in use since 1998", src: "" },
        { t: "Corporate tax rate of 17%", src: "" },
        { t: "SkillsFuture launched in 2015", src: "" },
        { t: "About 80% of residents live in public (HDB) housing", src: "" }
      ],
      serves: [
        { topic: "supply-interv",       role: "success", angle: "Skills credits, infrastructure and targeted planning raised productivity" },
        { topic: "supply-market",       role: "success", angle: "Low corporate tax and open trade attract investment" },
        { topic: "dev-govt",            role: "success", angle: "State planning and strong institutions drove development" },
        { topic: "dev-fdi",             role: "success", angle: "Active courting of multinationals brought capital, jobs and know-how" },
        { topic: "dev-market",          role: "alt",     angle: "State-led model contrasts with purely market-based strategies" },
        { topic: "externalities-taxes", role: "success", angle: "Road pricing cuts congestion by charging for the externality" },
        { topic: "price-ceilings",      role: "alt",     angle: "Public housing supply as an alternative to rent controls" },
        { topic: "price-floors",        role: "alt",     angle: "Progressive Wage Model instead of a statutory minimum wage" }
      ],
      resources: [],
      check: {
        q: "Is Singapore a market economy or a planned one? Give two pieces of evidence.",
        a: "A mix. Market features: open trade, low taxes, price signals. Planning features: public housing, state investment, the Economic Development Board, sector wage ladders."
      }
    },
    {
      id: "india-1991", tier: "anchor", level: "both", verified: true,
      title: "India: the 1991 crisis and liberalisation",
      place: "India", period: "1991 to today",
      what: [
        "Closed, licence-heavy economy with high import barriers before 1991",
        "Balance of payments crisis in 1991: reserves almost gone, gold pledged abroad, IMF support",
        "Rupee devalued and industrial licensing largely abolished",
        "Tariffs and foreign investment rules loosened",
        "Faster growth followed and poverty fell, but gains were uneven"
      ],
      data: [
        { t: "By the end of December 1990, foreign exchange reserves covered only about 3 weeks of imports",
          src: "Reserve Bank of India, Report on Foreign Exchange Reserves, 2008", url: "https://rbi.org.in/scripts/PublicationsView.aspx?id=10286" },
        { t: "In July 1991 the Reserve Bank of India pledged 46.91 tonnes of gold with the Bank of England and the Bank of Japan for a loan of $405 million, repaid by November 1991",
          src: "Ministry of Finance, Rajya Sabha answer 858, July 2021", url: "https://sansad.in/getFile/annex/254/AU858.pdf?source=pqars" },
        { t: "Rupee devalued in two steps on 1 and 3 July 1991. By the RBI's measure the rupee lost about 18% of its value against the US dollar",
          src: "Reserve Bank of India, history 1991 to 2000", url: "https://www.rbi.org.in/History/Brief_Chro1991to2000.html" },
        { t: "Top import tariff was 355% in 1990 to 1991, cut to 85% by 1993 to 1994 and 50% by 1995 to 1996",
          src: "Panagariya, India's Trade Reform, India Policy Forum 2004", url: "https://www.brookings.edu/wp-content/uploads/2016/07/2004_panagariya.pdf" },
        /* Simple means of the World Bank yearly series: 1980 to 1990 inclusive (11 years) and 1992 to 2019 inclusive (28 years),
           stopping before the 2020 Covid fall. Calendar years, so they differ slightly from RBI's fiscal-year figures (5.6% for 1980-81 to 1990-91). */
        { t: "Real GDP growth averaged about 6.4% a year from 1992 to 2019, against about 5.7% from 1980 to 1990. It was 1.1% in 1991",
          src: "World Bank, GDP growth (annual %), indicator NY.GDP.MKTP.KD.ZG", url: "https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG?locations=IN" },
        { t: "Share of people below the World Bank poverty line ($3.00 a day at 2021 PPP prices) fell from 47.5% in 1993 to 27.1% in 2011",
          src: "World Bank, poverty headcount ratio at $3.00 a day (2021 PPP), indicator SI.POV.DDAY", url: "https://data.worldbank.org/indicator/SI.POV.DDAY?locations=IN" },
        { t: "Top 1% share of pre-tax income was 6.1% in 1982, 10.5% in 1990 and 22.6% in 2022. The rise started before 1991",
          src: "World Inequality Lab working paper 2024/09, Bharti, Chancel, Piketty and Somanchi", url: "https://wid.world/document/income-and-wealth-inequality-in-india-1922-2023-the-rise-of-the-billionaire-raj-world-inequality-lab-working-paper-2024-09/" }
      ],
      serves: [
        { topic: "supply-market",     role: "success", angle: "Delicensing and openness lifted growth and productivity" },
        { topic: "supply-market",     role: "limit",   angle: "Gains uneven across states and sectors; informal work stayed large" },
        { topic: "supply-interv",     role: "alt",     angle: "Reform moved from state planning to market-based supply-side policy" },
        { topic: "dev-market",        role: "success", angle: "Liberalisation lifted growth and cut poverty" },
        { topic: "dev-market",        role: "limit",   angle: "Inequality widened and many jobs stayed informal" },
        { topic: "dev-govt",          role: "alt",     angle: "Market-led reform as the alternative to state-led development" },
        { topic: "protection",        role: "limit",   angle: "Pre-1991 import substitution left industry inefficient and growth slow" },
        { topic: "protection",        role: "alt",     angle: "Trade liberalisation as the alternative to protection" },
        { topic: "ca-deficit",        role: "limit",   angle: "A large external deficit and low reserves forced a crisis" },
        { topic: "exchange-fall",     role: "success", angle: "Devaluation helped restore external balance alongside reform" },
        { topic: "inequality",        role: "limit",   angle: "High growth did not reduce inequality evenly" },
        { topic: "growth-objectives", role: "limit",   angle: "Rapid growth came with a rising top income share, a trend that began in the 1980s" }
      ],
      resources: [
        { type: "video", title: "From Licence Raj to liberalisation", url: "https://www.youtube.com/watch?v=cn1dgR1qqhE",
          note: "CNBC International, 3 min. Start here: life under the licence system and what changed in 1991" },
        { type: "video", title: "India's reforms of the 1990s", url: "https://www.youtube.com/watch?v=4yrX7kXrVLA",
          note: "Marginal Revolution University, 5 min. What exactly was reformed and what the payoff was" },
        { type: "video", title: "India: The Next Economic Superpower", url: "https://www.youtube.com/watch?v=P0O8jrbB6xg",
          note: "Economics Explained, 15 min. Longer and very popular: India's growth story before and after 1991" },
        { type: "article", title: "How India averted crisis and liberalized its economy", url: "https://artsandculture.google.com/story/how-india-averted-crisis-and-liberalized-its-economy/2gURxpnXavp7Xg",
          note: "Google Arts and Culture, 5 min read. Illustrated story of the crisis and reforms. It is mostly the success side" },
        { type: "article", title: "Is Modi's India more unequal than under British rule?", url: "https://www.aljazeera.com/economy/2024/4/29/is-modis-india-more-unequal-than-under-british-rule",
          note: "Al Jazeera, 2024. The other side: how the gains were shared. Use it for evaluation" },
        { type: "data", title: "India GDP growth since 1961", url: "https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG?locations=IN",
          note: "World Bank. Find the 1991 dip, then compare growth before and after" }
      ],
      check: {
        q: "What caused the 1991 crisis, and how did the response mix short-run and long-run measures?",
        a: "A large current account deficit and falling reserves. Short run: devaluation and an IMF loan. Long run: liberalising trade, licensing and investment rules."
      }
    },
    {
      id: "bangladesh-garments", tier: "anchor", level: "both", verified: false,
      title: "Bangladesh: garments, wages and microfinance",
      place: "Bangladesh", period: "1990s to today",
      what: [
        "Export-led growth built on ready-made garments",
        "Rana Plaza collapse in 2013 exposed safety and labour standards problems",
        "Garment minimum wage raised in 2023 after strikes",
        "Grameen Bank pioneered microfinance for poor borrowers, many of them women"
      ],
      data: [
        { t: "Garments make up about 80% of export earnings", src: "" },
        { t: "Rana Plaza collapse killed 1,134 people (24 April 2013)", src: "" },
        { t: "Garment minimum wage raised from 8,000 to 12,500 taka (2023)", src: "" },
        { t: "Grameen Bank and Muhammad Yunus won the Nobel Peace Prize (2006)", src: "" }
      ],
      serves: [
        { topic: "dev-market",        role: "success", angle: "Export-led growth created jobs, especially for women" },
        { topic: "dev-market",        role: "limit",   angle: "Dependence on one sector leaves the economy exposed" },
        { topic: "dev-fdi",           role: "success", angle: "Foreign buyers and investment brought orders and know-how" },
        { topic: "dev-fdi",           role: "limit",   angle: "Rana Plaza showed the cost of weak labour and safety standards" },
        { topic: "dev-finance",       role: "success", angle: "Microfinance gave poor households access to credit" },
        { topic: "dev-finance",       role: "limit",   angle: "Poverty effects were modest in studies and some borrowers over-borrowed" },
        { topic: "price-floors",      role: "success", angle: "Higher minimum wage raises incomes of low-paid workers" },
        { topic: "price-floors",      role: "limit",   angle: "Weak enforcement and competitiveness worries limit the gain" },
        { topic: "growth-objectives", role: "success", angle: "Fast growth alongside falling poverty" },
        { topic: "barriers",          role: "success", angle: "Labour-intensive exports helped break into the poverty cycle" }
      ],
      resources: [],
      check: {
        q: "Give one benefit and one cost of a development strategy built on garment exports.",
        a: "Benefit: jobs, foreign exchange and rising incomes for low-skilled workers. Cost: dependence on one sector and on foreign buyers, plus pressure on wages and safety standards."
      }
    },
    {
      id: "botswana-nigeria", tier: "anchor", level: "both", verified: false,
      title: "Botswana and Nigeria: two resource economies",
      place: "Botswana, Nigeria", period: "1966 to today",
      what: [
        "Both rely on a natural resource (diamonds, oil)",
        "Botswana: strong institutions, a savings fund, a partnership with De Beers",
        "Nigeria: heavy reliance on oil revenue, volatile income, weaker institutions",
        "Same kind of resource, very different outcomes"
      ],
      data: [
        { t: "Debswana is a 50/50 joint venture between the Botswana government and De Beers", src: "" },
        { t: "Botswana's Pula Fund is a sovereign wealth fund built from diamond revenue", src: "" },
        { t: "Oil makes up the large majority of Nigeria's export earnings", src: "" },
        { t: "Botswana was among the fastest-growing economies for decades after independence in 1966", src: "" }
      ],
      serves: [
        { topic: "dev-govt", role: "success", angle: "Strong institutions and a savings fund turned diamonds into development" },
        { topic: "dev-govt", role: "limit",   angle: "Nigeria shows resource wealth without strong institutions can be wasted" },
        { topic: "dev-fdi",  role: "alt",     angle: "Botswana kept a state share instead of relying on open FDI" },
        { topic: "barriers", role: "success", angle: "Botswana avoided the resource curse" },
        { topic: "barriers", role: "limit",   angle: "Nigeria's oil dependence exposed it to price swings and Dutch disease" }
      ],
      resources: [],
      check: {
        q: "Why did a similar resource lead to different outcomes in Botswana and Nigeria?",
        a: "Institutions and policy. Botswana saved resource revenue, invested it and kept a state stake in the industry. Nigeria's revenue was volatile and often misused, and the economy stayed undiversified."
      }
    },
    {
      id: "google-market-power", tier: "supporting", level: "HL", verified: false,
      title: "Google and Big Tech: market power",
      place: "United States, European Union", period: "2010s to today",
      what: [
        "Search market dominated by one firm, helped by network effects and data",
        "Services are free to users and paid for by advertisers",
        "Regulators in the US and EU have brought cases against the firm"
      ],
      data: [
        { t: "US court ruled in August 2024 that Google illegally maintained a search monopoly", src: "" },
        { t: "Roughly 90% share of global search queries (varies by source and year)", src: "" },
        { t: "EU fined Google about 4.3 billion euros in 2018 over Android", src: "" }
      ],
      serves: [
        { topic: "market-power", role: "success", angle: "Scale, innovation and free services benefit consumers" },
        { topic: "market-power", role: "limit",   angle: "Barriers to entry, abnormal profit and weaker competition" },
        { topic: "market-power", role: "alt",     angle: "Antitrust action and contestable markets as a check on power" }
      ],
      resources: [],
      check: {
        q: "Why can a firm like Google earn abnormal profit in the long run?",
        a: "Barriers to entry such as network effects, data and default deals stop new firms entering, so the abnormal profit is not competed away."
      }
    },

    /* ---------------- SUPPORTING ---------------- */
    {
      id: "berlin-rent-cap", tier: "supporting", level: "both", verified: false,
      title: "Berlin: the rent cap",
      place: "Germany", period: "2020 to 2021",
      what: [
        "State froze rents for about five years from 2020",
        "Court struck it down in 2021 because the state lacked the power to set rents",
        "Fewer rental homes were offered while the cap applied",
        "Some tenants faced back payments after the ruling"
      ],
      data: [
        { t: "Introduced February 2020; struck down April 2021", src: "" },
        { t: "Rental listings fell while the cap applied", src: "" }
      ],
      serves: [
        { topic: "price-ceilings", role: "success", angle: "Gave tenants short-term security and lower rents" },
        { topic: "price-ceilings", role: "limit",   angle: "Fewer homes offered for rent and a shadow market" }
      ],
      resources: [],
      check: {
        q: "Who gains and who loses from a rent ceiling in the short run and the long run?",
        a: "Short run: existing tenants gain. Landlords lose income. Long run: supply and quality can fall, new renters face shortages and landlords may sell or switch to other uses."
      }
    },
    {
      id: "scotland-mup", tier: "supporting", level: "both", verified: false,
      title: "Scotland: minimum unit pricing for alcohol",
      place: "Scotland", period: "2018 to today",
      what: [
        "Minimum price per unit of alcohol, aimed at cheap strong drinks",
        "Extra revenue goes to retailers, not the government",
        "An evaluation linked it to fewer alcohol deaths"
      ],
      data: [
        { t: "50p per unit from May 2018; 65p from September 2024", src: "" },
        { t: "Public Health Scotland evaluation (2023) estimated about a 13% fall in deaths wholly attributable to alcohol", src: "" }
      ],
      serves: [
        { topic: "price-floors",        role: "success", angle: "Targets cheap strong alcohol and cut harm" },
        { topic: "price-floors",        role: "limit",   angle: "Hits poorer heavy drinkers hardest; revenue goes to retailers" },
        { topic: "externalities-taxes", role: "alt",     angle: "A minimum price instead of a tax: the revenue goes to retailers, not the state" }
      ],
      resources: [],
      check: {
        q: "Why is a minimum price on alcohol different from an indirect tax of the same size?",
        a: "With a minimum price the extra revenue goes to sellers. With a tax the government collects it and can use it, for example for health spending."
      }
    },
    {
      id: "turkey-lira", tier: "supporting", level: "both", verified: false,
      title: "Turkey: cutting rates during high inflation",
      place: "Turkey", period: "2021 to 2024",
      what: [
        "Central bank cut rates in late 2021, against standard advice",
        "Lira fell sharply and imports became dearer",
        "Inflation peaked in 2022; rates were raised sharply later"
      ],
      data: [
        { t: "Policy rate cut from 19% to 14% (Sept to Dec 2021)", src: "" },
        { t: "Annual inflation peaked at about 85% (Oct 2022)", src: "" },
        { t: "Policy rate raised to 50% by early 2024", src: "" }
      ],
      serves: [
        { topic: "monetary-inflation", role: "alt",   angle: "Contrast case: easing during an inflation surge" },
        { topic: "exchange-fall",      role: "limit", angle: "Lira collapse fed imported inflation" }
      ],
      resources: [],
      check: {
        q: "How did a falling lira feed into Turkey's inflation?",
        a: "Imports and imported inputs cost more in lira, so firms raised prices. Higher prices fed wage demands and expectations, which pushed inflation higher still."
      }
    },
    {
      id: "greece-austerity", tier: "supporting", level: "both", verified: false,
      title: "Greece: austerity after 2010",
      place: "Greece", period: "2010 to 2018",
      what: [
        "Bailouts came with large spending cuts and tax rises",
        "Output fell for years",
        "The debt ratio kept rising even as deficits shrank"
      ],
      data: [
        { t: "GDP fell by roughly 25% between 2008 and 2016", src: "" },
        { t: "Unemployment peaked near 27% (2013)", src: "" },
        { t: "Public debt above 170% of GDP by 2016", src: "" }
      ],
      serves: [
        { topic: "fiscal",            role: "limit", angle: "Cuts shrank GDP, so the debt ratio rose (fiscal multiplier)" },
        { topic: "growth-objectives", role: "limit", angle: "Deficit reduction conflicted with growth and employment" }
      ],
      resources: [],
      check: {
        q: "Why can cutting government spending raise the debt-to-GDP ratio?",
        a: "Cuts reduce aggregate demand and GDP (through the multiplier). If GDP falls faster than debt, the ratio rises."
      }
    },
    {
      id: "us-rescue-plan", tier: "supporting", level: "both", verified: false,
      title: "United States: the American Rescue Plan",
      place: "United States", period: "2021",
      what: [
        "Large fiscal package: cash payments, unemployment support, aid to states",
        "Recovery was quick",
        "Debate over whether it added to inflation"
      ],
      data: [
        { t: "Signed March 2021, about $1.9 trillion", src: "" },
        { t: "Unemployment fell from 6.0% (Mar 2021) to 3.5% (mid 2022)", src: "" }
      ],
      serves: [
        { topic: "fiscal",             role: "success", angle: "Fast demand support; unemployment fell quickly" },
        { topic: "monetary-deflation", role: "alt",     angle: "Fiscal stimulus as an alternative when interest rates are already near zero" }
      ],
      resources: [],
      check: {
        q: "Why might fiscal policy be preferred to monetary policy when rates are near zero?",
        a: "Cutting rates further has little room to work, while government spending and transfers add to demand directly."
      }
    },
    {
      id: "south-korea", tier: "supporting", level: "both", verified: false,
      title: "South Korea: protection and export-led growth",
      place: "South Korea", period: "1960s to 1980s",
      what: [
        "State directed credit to chosen industries such as steel, shipbuilding and electronics",
        "Infant industries were protected at home, but firms had to export to keep support",
        "Export targets were set and rewarded"
      ],
      data: [
        { t: "One of the poorest economies in the early 1960s", src: "" },
        { t: "Exports passed US$10 billion in 1977", src: "" }
      ],
      serves: [
        { topic: "protection",   role: "success", angle: "Infant industry protection tied to export discipline" },
        { topic: "dev-govt",     role: "success", angle: "State-directed investment and industrial policy" },
        { topic: "supply-interv",role: "success", angle: "Targeted investment and education raised productivity" },
        { topic: "supply-market",role: "alt",     angle: "Interventionist strategy as the contrast to market-based reform" }
      ],
      resources: [],
      check: {
        q: "What is the infant industry argument, and why did Korea's version avoid its usual weakness?",
        a: "New industries need temporary protection to reach scale. The usual weakness is that firms stay protected and inefficient. Korea made support depend on export performance."
      }
    },
    {
      id: "us-china-tariffs", tier: "supporting", level: "both", verified: false,
      title: "US and China: the tariff war",
      place: "United States, China", period: "2018 to 2020",
      what: [
        "US raised tariffs on a wide range of Chinese goods",
        "China retaliated, for example on soybeans",
        "US paid compensation to farmers"
      ],
      data: [
        { t: "Tariffs of 10 to 25% on hundreds of billions of dollars of imports", src: "" },
        { t: "About $28 billion of US farm aid (2018 and 2019)", src: "" }
      ],
      serves: [
        { topic: "protection", role: "limit", angle: "Retaliation hurt exporters; consumers and firms paid higher prices" },
        { topic: "ca-deficit", role: "alt",   angle: "Tariffs as a tool to cut a deficit, with limited results" }
      ],
      resources: [],
      check: {
        q: "Who gains and who loses from a tariff, and why does retaliation matter?",
        a: "Domestic producers and the government gain. Consumers and importing firms lose. Retaliation cuts export sales, so the net effect on the economy can be negative."
      }
    }
  ],

  /* Practice prompts written in IB style. These are not IB originals. */
  questions: [
    { id: "q-monetary-inflation", level: "both", text: "Using real-world examples, evaluate the effectiveness of monetary policy in reducing inflation.", topics: ["monetary-inflation", "fiscal"] },
    { id: "q-price-floors",       level: "both", text: "Using real-world examples, discuss the view that price floors should never be used.", topics: ["price-floors"] },
    { id: "q-price-ceilings",     level: "both", text: "Using real-world examples, discuss the consequences of a price ceiling for different stakeholders.", topics: ["price-ceilings"] },
    { id: "q-market-dev",         level: "both", text: "Using real-world examples, evaluate the view that growth and development are best achieved through market-based policies.", topics: ["supply-market", "dev-market"] },
    { id: "q-govt-dev",           level: "both", text: "Using real-world examples, discuss the strengths and limitations of government intervention as a development strategy.", topics: ["dev-govt"] },
    { id: "q-protection",         level: "both", text: "Using real-world examples, discuss the view that trade protection is always effective in promoting development.", topics: ["protection", "dev-market"] },
    { id: "q-recession-gap",      level: "both", text: "Using real-world examples, evaluate the effectiveness of monetary policy in closing a recessionary gap.", topics: ["monetary-deflation", "fiscal"] },
    { id: "q-exchange-fall",      level: "both", text: "Using real-world examples, discuss the consequences of a fall in a country's exchange rate.", topics: ["exchange-fall"] },
    { id: "q-fdi",                level: "both", text: "Using real-world examples, discuss the benefits and costs of foreign direct investment for developing countries.", topics: ["dev-fdi"] },
    { id: "q-growth-objectives",  level: "both", text: "Using real-world examples, evaluate the view that high growth can only be achieved at the expense of other macroeconomic objectives.", topics: ["growth-objectives", "inequality"] },
    { id: "q-market-power",       level: "HL",   text: "Using real-world examples, discuss the view that market power is always undesirable.", topics: ["market-power"] }
  ]
};
