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
    updated: "2026-12-21"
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
      id: "japan-deflation", tier: "anchor", level: "both", verified: true,
      title: "Japan: deflation and the lost decades",
      place: "Japan", period: "1990 to 2024",
      overview: {
        text: [
          "Japan had a huge stock market and property bubble in the late 1980s. When it burst around 1990, banks were left with bad loans, firms and households cut back, and the economy entered a long period of weak growth. Prices fell in many years, which is deflation.",
          "The Bank of Japan cut interest rates to zero, then tried quantitative easing and later a negative interest rate. The government spent heavily on stimulus, much of it public works, and government debt rose a long way. The core idea is that when people expect prices to keep falling, they delay spending, so real interest rates stay high even when the nominal rate is zero. Monetary policy loses much of its power in this situation."
        ],
        further: "Add data on rates, prices and debt, explain why expectations made easing weak, and weigh the costs of the weak yen against its benefits. Start with the Bloomberg video, then the IMF blog on Abenomics."
      },
      /* learning version: rounded wording of the sourced figures in data below. {braces} in t mark what students recall; the rest draws the figure card */
      know: {
        /* panels cut from one image Sam made in Gemini, 2026-12-22 */
        comic: [
          ["images/japan-deflation-1.webp", "A shopkeeper floats in a shiny bubble full of buildings and coins as a bird is about to pop it", "Late 1980s: Japan has a huge share and property bubble."],
          ["images/japan-deflation-2.webp", "The bubble bursts and he changes the price on a toaster while customers fold their arms", "It bursts. Prices start to slip, and people wait to spend."],
          ["images/japan-deflation-3.webp", "A frantic central banker sprays money from a hose while customers put it in piggy banks", "The central bank cuts rates to zero and adds money, but spending stays weak."],
          ["images/japan-deflation-4.webp", "Price tags climb a staircase while a giant boulder looms over the worried shopkeeper", "Prices rise at last, but government debt is now huge."]
        ],
        claims: [
          { t: "Consumer prices fell in {14} of the 27 years from 1995 to 2021, so Japan had deflation on and off for decades.", label: "Years of falling prices, 1995 to 2021", num: "14", of: "of 27 years", squares: [14, 27], key: "Each square is one year", so: "So Japan had deflation on and off for decades" },
          { t: "Growth averaged about {4.4%} a year in the 1980s but only {0.9%} from 1992 to 2019, so the economy stayed weak for a generation.", label: "Average real GDP growth a year", bars: [["1980 to 90", 4.4, "4.4%"], ["1992 to 2019", 0.9, "0.9%"]], max: 4.4, so: "So the economy stayed weak for a generation" },
          { t: "Government debt rose from about {55%} of GDP in 1990 to about {230%} in 2020, so debt grew far faster than the economy.", label: "Government debt as a share of GDP", bars: [["1990", 55, "55%"], ["2020", 229, "230%"]], max: 229, so: "So debt grew far faster than the economy" }
        ],
        best: ["monetary-deflation", "fiscal"],
        time: "About 15 minutes, including writing a paragraph"
      },
      use: {
        question: "q-recession-gap",
        diagram: "recgap", caption: "People expect lower prices and wait to spend, so AD rises only a little and the gap stays open.",
        para: [
          ["Point", "Monetary policy can struggle to close a recessionary gap when people expect prices to fall."],
          ["Case", "After its bubble burst around 1990, Japan cut interest rates to zero in 1999 and began quantitative easing in 2001. Even so, consumer prices fell in 14 of the 27 years from 1995 to 2021."],
          ["Theory", "When people expect prices to fall, they delay spending. Real interest rates also stay high, even when the nominal rate is zero. AD rises only a little, so the recessionary gap stays open."],
          ["Link", "Growth averaged only about 0.9% a year from 1992 to 2019, so Japan can be used to show the limits of monetary policy in closing a recessionary gap."]
        ],
        missing: "This paragraph has no evaluation, so it would not reach the top band. One article in \"Watch and read\" argues that Japan did better than these figures suggest. Find its main reason, then write two sentences that use it.",
        own: {
          question: "q-exchange-fall",
          prompt: "Use Japan again, but for this question. Write one paragraph with a point, the case, the theory and a link back to the question.",
          diagram: "forex",
          caption: "Low interest rates make saving in yen less attractive, so more yen are sold and the value falls.",
          hint: "Think about who gains when the yen is weak, such as exporters and hotels. Then think about who pays more."
        }
      },
      what: [
        "Asset bubble burst around 1990, then weak growth and falling prices on and off for decades",
        "Bank of Japan cut rates to near zero, then tried quantitative easing (2001) and negative rates (2016)",
        "Repeated stimulus packages, many built around public works",
        "Abenomics (2012) mixed easing, stimulus and structural reform",
        "Inflation returned in 2022 and negative rates ended in 2024"
      ],
      data: [
        { t: "The Bank of Japan cut its official discount rate to 0.5% in September 1995, then set a zero interest rate policy from February 1999 to August 2000 and quantitative easing from March 2001 to March 2006",
          src: "Federal Reserve Bank of San Francisco, Economic Letter, August 1996 (1995 cut); Bank of Japan, outline of unconventional monetary policy measures (1999 to 2006)", url: "https://www.boj.or.jp/en/mopo/outline/bpreview/ref.htm" },
        { t: "In January 2016 the Bank of Japan decided to charge minus 0.1% on part of the money banks hold at the central bank, applied from 16 February 2016. It ended this in March 2024, guiding the overnight rate to 0 to 0.1% from 21 March 2024",
          src: "Bank of Japan, Statement on Monetary Policy, 29 January 2016 and 19 March 2024; Bank of Japan, reference page on QQE with a negative interest rate", url: "https://www.boj.or.jp/en/mopo/mpmdeci/state_2024/k240319a.htm" },
        /* Counted calendar years with a negative value, 1995 to 2021: 1995, 1999 to 2003, 2005, 2009 to 2012, 2016, 2020, 2021. 2004 was -0.01%, treated as flat */
        { t: "Consumer prices fell in 14 of the 27 years from 1995 to 2021 and were flat in another (2004). Inflation then reached 2.5% in 2022 and 3.3% in 2023",
          src: "World Bank, Inflation, consumer prices (annual %), FP.CPI.TOTL.ZG", url: "https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=JP" },
        /* Simple means of calendar-year figures: 1980 to 1990 = 4.38%; 1992 to 2019 = 0.86% */
        { t: "Real GDP growth averaged about 4.4% a year from 1980 to 1990, but only about 0.9% a year from 1992 to 2019",
          src: "World Bank, GDP growth (annual %), NY.GDP.MKTP.KD.ZG", url: "https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG?locations=JP" },
        { t: "General government gross debt rose from about 55% of GDP in 1990 to a peak of about 229% in 2020. It was about 214% in 2024",
          src: "IMF, World Economic Outlook, General government gross debt (% of GDP), GGXWDG_NGDP", url: "https://www.imf.org/external/datamapper/GGXWDG_NGDP@WEO/JPN" },
        /* H.10 daily tables checked (dat89_ja, dat96_ja, dat00_ja, table dated 14 Dec 2026): 161.73 on 2024-07-10; no value at or above 160 from 1986-12-26 to 2024-06-25 (1987 to 2023 high 159.90 on 1990-04-17).
           2026 high 163.86 on 2026-07-29; the last higher value was 163.95 on 1986-12-16 */
        { t: "The yen fell to 161.73 per US dollar on 10 July 2024, then its weakest level since December 1986, and weakened further to 163.86 on 29 July 2026",
          src: "Federal Reserve Board, H.10 foreign exchange rates, historical noon buying rates, Japanese yen to one US dollar (also FRED series DEXJPUS)", url: "https://www.federalreserve.gov/releases/h10/hist/dat00_ja.htm" },
        { t: "A record 36.9 million foreign visitors came to Japan in 2024, up from the previous record of 31.9 million in 2019",
          src: "Japan National Tourism Organization (JNTO), visitor arrivals press release, 15 January 2025", url: "https://www.jnto.go.jp/news/press/20250115_monthly.html" }
      ],
      serves: [
        { topic: "monetary-deflation", role: "limit",   angle: "Rates at zero; QE and negative rates struggled to shift expectations" },
        { topic: "fiscal",             role: "limit",   angle: "Debt rose from about 55% to over 200% of GDP through repeated stimulus, yet growth stayed weak" },
        { topic: "supply-interv",      role: "limit",   angle: "Large 1990s public works packages were followed by little growth, raising questions about their value" },
        { topic: "supply-market",      role: "limit",   angle: "Structural reform arm of Abenomics delivered less than hoped" },
        { topic: "exchange-fall",      role: "success", angle: "Weak yen helped bring record tourist numbers in 2024 and boosted exporters' yen earnings" },
        { topic: "exchange-fall",      role: "limit",   angle: "Weak yen raised import costs for households and firms" }
      ],
      resources: [
        { type: "video", title: "Japan's Massive Money Experiment Is Over. Now What?", url: "https://www.youtube.com/watch?v=HFYv-rk4v9Y",
          note: "Bloomberg Originals, 9 min. Start here: zero rates, QE, negative rates and why it took so long to end them" },
        { type: "video", title: "Why Japan's Weak Yen Is So Hard to Fix", url: "https://www.youtube.com/watch?v=0dD6-vPX4JQ",
          note: "CNBC International, 7 min. The weak yen: who wins, who loses, and why raising rates is risky" },
        { type: "video", title: "Japan survived its lost decades: can it handle inflation?", url: "https://www.youtube.com/watch?v=GJo5CWv064E",
          note: "South China Morning Post, 5 min. Where the story is now: inflation back and wages under pressure" },
        { type: "article", title: "Japan's recovery is the greatest economic success story never told", url: "https://www.weforum.org/stories/2018/06/japan-s-recovery-is-the-greatest-economic-success-story-never-told/",
          note: "Matt O'Brien, Washington Post, republished by World Economic Forum, June 2018, about 1,100 words. The other side: per working-age adult, Japan's growth was not so bad" },
        { type: "article", title: "Can Abenomics Succeed? Overcoming the Legacy of the Lost Decades", url: "https://www.imf.org/en/Blogs/Articles/2015/04/01/can-abenomics-succeed-overcoming-the-legacy-of-the-lost-decades",
          note: "IMF Blog, April 2015, about 900 words, a bit technical. Why easing alone was not enough: the three arrows and structural limits" },
        { type: "data", title: "General government gross debt, Japan (IMF DataMapper)", url: "https://www.imf.org/external/datamapper/GGXWDG_NGDP@WEO/JPN",
          note: "IMF, interactive chart. Japan's debt ratio from 1990 to today" }
      ],
      check: {
        q: "Why did cutting interest rates to zero fail to end Japan's deflation?",
        a: "Rates could not fall below zero in practice. People expected prices to keep falling, so they delayed spending and real interest rates stayed high. Weak confidence and weak bank balance sheets limited borrowing."
      }
    },
    {
      id: "uk-us-inflation", tier: "anchor", level: "both", verified: true,
      title: "UK and US: the 2022 inflation surge",
      place: "United Kingdom, United States", period: "2021 to 2024",
      overview: {
        text: [
          "After Covid, demand recovered fast while supply chains were still tangled. Then the invasion of Ukraine in 2022 pushed energy and food prices up sharply. Inflation in the UK and the US rose to its highest level in about 40 years.",
          "Both central banks raised interest rates quickly from close to zero. Higher rates make borrowing more expensive, which reduces consumption and investment and so lowers aggregate demand. In the UK, the September 2022 mini-budget promised unfunded tax cuts while the Bank of England was tightening, and the pound and government bonds fell sharply. Inflation fell back during 2023, but people with mortgages faced much higher payments."
        ],
        further: "Separate demand-pull from cost-push causes, use the inflation and interest rate data, and judge how much of the fall was due to rate rises. Start with The Economist video, then read the Brookings article for the other side."
      },
      /* learning version: rounded wording of the sourced figures in data below. {braces} in t mark what students recall; the rest draws the figure card */
      know: {
        /* panels cut from one image Sam made in Gemini, 2026-12-22 */
        comic: [
          ["images/uk-us-inflation-1.webp", "Groceries float out of a trolley and lift a shocked shopper into the air", "Prices rise at their fastest rate for about 40 years."],
          ["images/uk-us-inflation-2.webp", "A central banker heaves a giant red lever upwards", "Central banks raise interest rates again and again."],
          ["images/uk-us-inflation-3.webp", "A family opens a letter so long that it runs out of the door and down the street", "Families with new mortgages face much bigger payments."],
          ["images/uk-us-inflation-4.webp", "The groceries now sit on a high shelf, and the shopper and the banker look worn out", "Inflation falls, but prices stay high. What did it cost?"]
        ],
        claims: [
          { t: "In 2022 inflation peaked at about {11%} in the UK and {9%} in the US, so prices were rising at their fastest rate for about 40 years.", label: "Peak inflation, 2022", bars: [["UK", 11.1, "11%"], ["US", 9.1, "9%"]], max: 11.1, so: "So prices were rising at their fastest rate for about 40 years" },
          { t: "The Bank of England raised its interest rate from {0.1%} in December 2021 to {5.25%} in August 2023, so borrowing became much more expensive.", label: "Bank of England interest rate", bars: [["2021", 0.1, "0.1%"], ["2023", 5.25, "5.25%"]], max: 5.25, so: "So borrowing became much more expensive" },
          { t: "The average rate on new UK mortgages rose from about {1.6%} to {5%} between December 2021 and September 2023, so new home buyers faced much bigger payments.", label: "Average rate on new UK mortgages", bars: [["2021", 1.58, "1.6%"], ["2023", 5.01, "5%"]], max: 5.25, so: "So new home buyers faced much bigger payments" }
        ],
        best: ["monetary-inflation"],
        time: "About 15 minutes, including writing a paragraph"
      },
      use: {
        question: "q-monetary-inflation",
        diagram: "adleft", caption: "Higher interest rates cut consumption and investment, so AD shifts left and there is less pressure on prices.",
        para: [
          ["Point", "Raising interest rates can reduce inflation by lowering aggregate demand."],
          ["Case", "UK inflation reached 11.1% in October 2022. The Bank of England raised its interest rate 14 times, from 0.1% in December 2021 to 5.25% in August 2023."],
          ["Theory", "Higher interest rates make loans and mortgages more expensive and saving more attractive, so consumption and investment fall. AD shifts left, which reduces the pressure on prices."],
          ["Link", "UK inflation was back to 2.0% by May 2024, so this case can be used to support the view that monetary policy can reduce inflation."]
        ],
        missing: "This paragraph has no evaluation, so it would not reach the top band. It never says who paid for lower inflation. One figure in \"Know this\" shows this. Use it to write two sentences that weigh the cost against the benefit.",
        own: {
          question: "q-monetary-inflation",
          prompt: "Use the US this time, for the same question. Write one paragraph about a limit of monetary policy, with a point, the case, the theory and a link back to the question.",
          diagram: "costpush",
          caption: "Higher energy and import costs shift SRAS left, so prices rise and output falls.",
          hint: "Think about what pushed prices up in 2022. Can higher interest rates fix that cause?"
        }
      },
      what: [
        "Energy and supply shocks after Covid and the invasion of Ukraine pushed prices up",
        "Central banks raised rates quickly from near zero",
        "UK mini-budget (Sept 2022) hit confidence in sterling and government bonds",
        "Inflation fell back during 2023, but mortgage costs rose"
      ],
      data: [
        { t: "UK CPI inflation peaked at 11.1% in the 12 months to October 2022, the highest since October 1981 (ONS modelled estimate). It was back to 2.0% by May 2024",
          src: "ONS, CPI annual rate, all items (D7G7); Consumer price inflation bulletins October 2022 and May 2024", url: "https://www.ons.gov.uk/economy/inflationandpriceindices/bulletins/consumerpriceinflation/october2022" },
        { t: "US CPI inflation peaked at 9.1% in the 12 months to June 2022, the largest rise since November 1981. A year later, in June 2023, it was 3.0%",
          src: "US Bureau of Labor Statistics, CPI for All Urban Consumers (CPI-U), all items, 12-month change", url: "https://www.bls.gov/opub/ted/2022/consumer-prices-up-9-1-percent-over-the-year-ended-june-2022-largest-increase-in-40-years.htm" },
        { t: "The US Federal Reserve's target range for the federal funds rate was 0 to 0.25% from March 2020. It raised it 11 times from March 2022 to 5.25 to 5.5% in July 2023",
          src: "Federal Reserve, Open Market Operations: federal funds target range history", url: "https://www.federalreserve.gov/monetarypolicy/openmarket.htm" },
        { t: "The Bank of England raised Bank Rate 14 times, from 0.1% in December 2021 to 5.25% in August 2023, and held it there until August 2024",
          src: "Bank of England, Bank Rate history", url: "https://www.bankofengland.co.uk/boeapps/database/Bank-Rate.asp" },
        { t: "After the mini-budget on 23 September 2022, sterling's daily rate fell from $1.127 (22 September) to $1.075 (28 September). In early trading on 26 September it briefly touched $1.03, its lowest ever",
          src: "Bank of England, daily spot exchange rate US$ into sterling (XUDLUSS, 4pm London); intraday low ($1.0327) from Reuters, 'Sterling hits all-time low versus broadly stronger dollar', 26 September 2022", url: "https://www.bankofengland.co.uk/boeapps/database/fromshowcolumns.asp?Travel=NIxAZxSUx&FromSeries=1&ToSeries=50&DAT=RNG&FD=19&FM=Sep&FY=2022&TD=30&TM=Sep&TY=2022&FNY=Y&CSVF=TT&html.x=66&html.y=26&SeriesCodes=XUDLUSS&UsingCodes=Y&Filter=N&title=XUDLUSS&VPD=Y" },
        { t: "The average interest rate on new UK mortgages rose from 1.58% in December 2021 to 5.01% in September 2023",
          src: "Bank of England, Money and Credit, effective interest rate on newly drawn mortgages (December 2021 and September 2023 releases)", url: "https://www.bankofengland.co.uk/statistics/money-and-credit/2023/september-2023" }
      ],
      serves: [
        { topic: "monetary-inflation", role: "success", angle: "Inflation fell back after rate rises, with a lag; how much was due to rates rather than falling energy prices is debated" },
        { topic: "monetary-inflation", role: "limit",   angle: "Cost-push causes such as energy respond less; mortgage holders bore the cost" },
        { topic: "fiscal",             role: "limit",   angle: "Unfunded tax cuts clashed with tight monetary policy and hit confidence" },
        { topic: "fiscal",             role: "alt",     angle: "Monetary tightening, not fiscal action, did the main work on inflation" },
        { topic: "exchange-fall",      role: "limit",   angle: "Weaker sterling raised import prices" }
      ],
      resources: [
        { type: "video", title: "How does raising interest rates control inflation?", url: "https://www.youtube.com/watch?v=R8VBRCs2jTU",
          note: "The Economist, 8 min. Start here: how a rate rise passes through mortgages, house prices and jobs to inflation, and what it costs" },
        { type: "video", title: "INFLATION, Explained in 6 Minutes", url: "https://www.youtube.com/watch?v=zIbNJCSCEjk",
          note: "Johnny Harris, 9 min (June 2022). Why prices were rising in 2022: demand after Covid, supply chains, energy, and the Fed's response" },
        { type: "video", title: "Why Is The Pound Falling?", url: "https://www.youtube.com/watch?v=ebwQZMiJmlk",
          note: "Patrick Boyle, 14 min (26 Sept 2022). The mini-budget, the pound's slide and why markets lost confidence; recorded on the day of the low" },
        { type: "article", title: "Kwarteng and Truss show the perils of disregarding economic institutions", url: "https://instituteforgovernment.org.uk/blog/kwarteng-truss-economic-institutions",
          note: "Institute for Government, Thomas Pope, 29 Sept 2022. Short read: why unfunded tax cuts without OBR forecasts shook markets (fiscal limit)" },
        { type: "article", title: "What caused the U.S. pandemic-era inflation?", url: "https://www.brookings.edu/articles/what-caused-the-u-s-pandemic-era-inflation/",
          note: "Brookings, Bernanke and Blanchard, June 2023. The other side: most of the surge came from energy, food and supply shocks, not overheating, so rates were not the main cure at first" },
        { type: "data", title: "CPI annual rate 00: all items 2015=100 (D7G7)", url: "https://www.ons.gov.uk/economy/inflationandpriceindices/timeseries/d7g7/mm23",
          note: "ONS, official data. Monthly UK CPI inflation; see the rise to the October 2022 peak and the fall back to 2% in 2024" }
      ],
      check: {
        q: "Why might higher interest rates work less well against cost-push inflation than demand-pull inflation?",
        a: "Higher rates reduce aggregate demand but do not lower energy or import costs. They cut inflation mainly by reducing output and employment, so the trade-off with growth and unemployment is larger."
      }
    },
    {
      id: "singapore-model", tier: "anchor", level: "both", verified: true,
      title: "Singapore: a state-led open economy",
      place: "Singapore", period: "1965 to today",
      overview: {
        text: [
          "Singapore became independent in 1965 as a small port with no natural resources. It grew into one of the richest countries in the world by combining open markets with a very active government.",
          "On the market side, it keeps trade open, sets a low corporate tax and courts multinational firms through the Economic Development Board. On the government side, it builds and sells public housing at scale, funds training through SkillsFuture, charges drivers for congestion with electronic road pricing, and sets wage ladders for low-paid jobs in place of a minimum wage. The core idea is that a government can use planning and markets together, rather than choosing one or the other."
        ],
        further: "Use data on trade, investment and housing, and ask whether the model works only because Singapore is small and well run. Start with the Bloomberg video on how Singapore got rich, then the article on the Progressive Wage Model."
      },
      /* learning version: rounded wording of the sourced figures in data below. {braces} in t mark what students recall; the rest draws the figure card */
      know: {
        /* panels cut from one image Sam made in Gemini, 2026-12-22 */
        comic: [
          ["images/singapore-model-1.webp", "A planner with empty pockets stands on a tiny island and has a bright idea", "1965: a small island with no natural resources."],
          ["images/singapore-model-2.webp", "He rolls out a red carpet at the harbour as ships, planes and business people arrive", "It opens up to trade and foreign investment."],
          ["images/singapore-model-3.webp", "He stacks blocks of flats like toy bricks beside a training class", "The government builds homes and pays for training."],
          ["images/singapore-model-4.webp", "In a modern city he holds up scales with trade on one side and a helping hand on the other", "Was it open markets, the government, or both?"]
        ],
        claims: [
          { t: "Trade was worth about {3 times} Singapore's GDP in 2024, so its economy is very open.", label: "Exports plus imports, 2024", num: "3 times", of: "the size of GDP", bars: [["GDP", 100, ""], ["Trade", 313, ""]], max: 313, so: "So its economy is very open" },
          { t: "Foreign direct investment was worth about {24%} of GDP in 2024, so multinational firms matter a lot.", label: "Foreign direct investment, 2024", num: "24%", of: "of GDP", squares: [24, 100], so: "So multinational firms matter a lot" },
          { t: "About {76%} of residents live in public flats, so the government plays a very big role too.", label: "Residents living in public (HDB) flats, 2026", num: "76%", of: "of residents", squares: [76, 100], so: "So the government plays a very big role too" }
        ],
        best: ["dev-fdi", "dev-govt"],
        time: "About 15 minutes, including writing a paragraph"
      },
      use: {
        question: "q-fdi",
        diagram: "fdi", caption: "Foreign investment adds to AD now and to productive capacity (LRAS) later.",
        para: [
          ["Point", "Foreign direct investment can speed up development by bringing in capital, jobs and know-how."],
          ["Case", "Singapore became independent in 1965 as a small port with no natural resources. It kept trade open, set a low corporate tax and used its Economic Development Board to attract multinational firms. FDI inflows were between 20% and 32% of GDP in every year from 2015 to 2024."],
          ["Theory", "FDI is a form of investment, so it raises AD. New factories, technology and skills also raise productive capacity, so LRAS shifts right and the economy can grow in the long run."],
          ["Link", "Singapore grew into one of the richest countries in the world, so it can be used to show the benefits of FDI for a developing country."]
        ],
        missing: "This paragraph has no evaluation, so it would not reach the top band. It gives FDI all the credit. One figure in \"Know this\" shows that something else mattered too. Use it to write two sentences that question the last line.",
        own: {
          question: "q-price-ceilings",
          prompt: "Use Singapore as the alternative here: it builds homes instead of capping rents. Write one paragraph with a point, the case, the theory and a link back to the question.",
          diagram: "housing",
          caption: "Building more homes shifts supply right, so the price falls and more homes are available.",
          hint: "Think about what a rent cap does to the number of flats for rent. Then think about what happens when the government adds to supply instead."
        }
      },
      what: [
        "Government plans infrastructure, skills and housing, but keeps trade and investment open",
        "Economic Development Board courts multinational firms",
        "Public housing built and sold at scale",
        "Congestion pricing on roads",
        "No statutory minimum wage; wage ladders set sector by sector"
      ],
      data: [
        { t: "Electronic Road Pricing (ERP) has been used to manage road congestion since 1998. It replaced the Area Licensing Scheme, a flat daily charge to enter the city centre that began in 1975",
          src: "Land Transport Authority, Roads page; Land Transport Masterplan 2008 (ERP replaced the Area Licensing Scheme in 1998)", url: "https://lta.gov.sg/content/ltagov/en/who_we_are/our_work/road.html" },
        { t: "Companies pay a flat corporate income tax rate of 17% on chargeable income, the same for local and foreign firms (rate in force since Year of Assessment 2010)",
          src: "IRAS, Corporate Income Tax Rates", url: "https://iras.gov.sg/quick-links/tax-rates/corporate-income-tax-rates" },
        { t: "SkillsFuture Credit was announced in the 2015 Budget and paid from January 2016: every Singapore citizen aged 25 and over gets an opening credit of S$500 to spend on approved training courses",
          src: "Ministry of Education, parliamentary reply 'Unutilised SkillsFuture Credits', 12 January 2026; amount and eligibility also on MySkillsFuture, SkillsFuture Credit", url: "https://www.moe.gov.sg/news/parliamentary-replies/20260112-unutilised-skillsfuture-credits-and-transfer-options-to-immediate-family-members-especially-elderly-or-ones-with-debilitating-illnesses-or-disabilities" },
        { t: "About 76% of Singapore residents lived in HDB (public) flats at end March 2026 (75.7%), and 72.7% lived in HDB flats that households had bought rather than rented",
          src: "HDB Key Statistics, Annual Report 2025/2026 (data from Singapore Department of Statistics, end March 2026)", url: "https://hdb.gov.sg/-/media/hdb-pulse/reports/annual-reports-and-financial-statements/HDB-KeyStats-2026.pdf" },
        { t: "Progressive Wage Model: employers in covered sectors (such as cleaning, security, landscape, waste management, retail and food services) must pay at least the PWM wage for each job level and meet training requirements. Wage ladders are set by tripartite committees of unions, employers and government",
          src: "Ministry of Manpower, What is the Progressive Wage Model", url: "https://mom.gov.sg/employment-practices/progressive-wage-model/what-is-pwm" },
        { t: "Foreign direct investment inflows were between 20% and 32% of GDP every year from 2015 to 2024 (23.6% in 2024)",
          src: "World Bank, Foreign direct investment, net inflows (% of GDP), BX.KLT.DINV.WD.GD.ZS", url: "https://data.worldbank.org/indicator/BX.KLT.DINV.WD.GD.ZS?locations=SG" },
        { t: "Trade (exports plus imports) was worth 313% of GDP in 2024",
          src: "World Bank, Trade (% of GDP), NE.TRD.GNFS.ZS", url: "https://data.worldbank.org/indicator/NE.TRD.GNFS.ZS?locations=SG" }
      ],
      serves: [
        { topic: "supply-interv",       role: "success", angle: "Skills credits, infrastructure and targeted planning aim to raise productivity" },
        { topic: "supply-market",       role: "success", angle: "Low corporate tax and open trade attract investment" },
        { topic: "dev-govt",            role: "success", angle: "State planning and strong institutions are widely credited with Singapore's development" },
        { topic: "dev-fdi",             role: "success", angle: "Active courting of multinationals brought capital, jobs and know-how" },
        { topic: "dev-market",          role: "alt",     angle: "State-led model contrasts with purely market-based strategies" },
        { topic: "externalities-taxes", role: "success", angle: "Road pricing charges drivers for the congestion they cause, with rates adjusted to keep traffic moving" },
        { topic: "price-ceilings",      role: "alt",     angle: "Public housing supply as an alternative to rent controls" },
        { topic: "price-floors",        role: "alt",     angle: "Progressive Wage Model instead of a statutory minimum wage" }
      ],
      resources: [
        { type: "video", title: "How Singapore Got So Crazy Rich", url: "https://www.youtube.com/watch?v=YSMWN8VpY6A",
          note: "Bloomberg Originals, 7 min. Start here: how a trading port became a rich, open, state-guided economy" },
        { type: "video", title: "How Singapore Solved Housing", url: "https://www.youtube.com/watch?v=3dBaEo4QplQ",
          note: "PolyMatter, 14 min. How HDB built and sold flats at scale, and why it is an alternative to rent controls" },
        { type: "video", title: "Singapore’s Family-Focused Public Housing is Getting Complicated", url: "https://www.youtube.com/watch?v=UtOu893PYQY",
          note: "Bloomberg Originals, 11 min. The other side: limited supply, rising prices and who misses out" },
        { type: "article", title: "What is the Progressive Wage Model and is it better than a minimum wage?", url: "https://lkyspp.nus.edu.sg/gia/article/what-is-the-progressive-wage-model-and-is-it-better-than-a-minimum-wage",
          note: "Lee Kuan Yew School of Public Policy (Global-is-Asian), short read, 2020. Both sides of the minimum wage debate: government versus opposition case" },
        { type: "article", title: "Taking Charge of traffic congestion: Singapore, a pioneer in taming traffic", url: "https://www.edf.org/sites/default/files/6116_SingaporeTraffic_Factsheet.pdf",
          note: "Environmental Defense Fund, two page factsheet, 2006. How the 1975 Area Licensing Scheme and the 1998 ERP worked and what changed" },
        { type: "data", title: "HDB Key Statistics, Annual Report 2025/2026", url: "https://hdb.gov.sg/-/media/hdb-pulse/reports/annual-reports-and-financial-statements/HDB-KeyStats-2026.pdf",
          note: "Housing and Development Board, PDF. Official figures on flats built and share of residents in HDB flats" }
      ],
      check: {
        q: "Is Singapore a market economy or a planned one? Give two pieces of evidence.",
        a: "A mix. Market features: open trade, low taxes, price signals. Planning features: public housing, state investment, the Economic Development Board, sector wage ladders."
      }
    },
    {
      id: "india-1991", tier: "anchor", level: "both", verified: true,
      title: "India: the 1991 crisis and liberalisation",
      place: "India", period: "1991 to today",
      overview: {
        text: [
          "Before 1991, India had a closed economy. Firms needed government licences to produce or expand (the Licence Raj), and high tariffs protected industry from imports. In 1991 India ran short of foreign currency to pay for imports and faced a balance of payments crisis.",
          "The government devalued the rupee, borrowed from the IMF and pledged gold to raise loans. It then cut tariffs, abolished most industrial licensing and opened up to foreign investment. These are market-based supply-side policies. Growth was faster in the following decades and poverty fell, but the gains were not shared evenly."
        ],
        further: "Use data on reserves, tariffs, growth and poverty, and ask how much of the growth came from the reforms, given growth was already rising in the 1980s. Start with the CNBC video, then the Al Jazeera article on inequality."
      },
      /* learning version: rounded wording of the sourced figures in data below. {braces} in t mark what students recall; the rest draws the figure card */
      know: {
        /* panels cut from one image Sam made in Gemini, 2026-12-22 */
        comic: [
          ["images/india-1991-1.webp?v=2", "An economist stands worried in a bank vault with almost empty shelves", "1991: a closed economy almost runs out of foreign currency."],
          ["images/india-1991-2.webp?v=2", "Crates of gold bars are loaded onto a plane at night while she watches", "India pledges gold abroad to raise emergency loans."],
          ["images/india-1991-3.webp?v=2", "She cuts red tape off a factory gate as a barrier lifts for a container truck", "It devalues the rupee, ends most licences and cuts tariffs."],
          ["images/india-1991-4.webp?v=2", "Years later she stands between a growing city with stacked containers and small farms", "Growth is faster and poverty falls, but does everyone gain equally?"]
        ],
        claims: [
          { t: "By the end of 1990, India's reserves covered only about {3 weeks} of imports, so it faced a balance of payments crisis.",
            label: "Reserves, end of 1990", num: "3 weeks", of: "of imports", squares: [3, 52], key: "Each square is one week of imports, for a year",
            so: "So India faced a balance of payments crisis" },
          { t: "The top import tariff was cut from about {350%} to {50%} in five years, so Indian firms faced much more foreign competition.",
            label: "Top import tariff", bars: [["1990", 355, "350%"], ["1995", 50, "50%"]], max: 355,
            so: "So Indian firms faced much more foreign competition" },
          { t: "The share of people below the World Bank's poverty line fell from about {48%} in 1993 to {27%} in 2011, so poverty fell in the years after the reforms.",
            label: "People below the poverty line", bars: [["1993", 47.5, "48%"], ["2011", 27.1, "27%"]], max: 100,
            so: "So poverty fell in the years after the reforms" }
        ],
        best: ["supply-market", "dev-market"],
        time: "About 15 minutes, including writing a paragraph"
      },
      use: {
        question: "q-market-dev",
        diagram: "lras", caption: "More competition raises productivity, so the economy can produce more.",
        para: [
          ["Point", "Market-based supply-side policies can raise long-run growth by making firms compete."],
          ["Case", "Before 1991, Indian firms needed government licences to produce or expand, and high tariffs protected them from imports. After a balance of payments crisis in 1991, India abolished most industrial licensing and cut its top import tariff from about 350% to 50% in five years."],
          ["Theory", "Firms could expand more freely and faced more competition from imports, so they had to cut costs and raise productivity. Higher productivity increases productive capacity, shown by LRAS shifting right."],
          ["Link", "Growth averaged about 6.4% a year from 1992 to 2019 and poverty fell, so India can be used to support the view that market-based policies promote growth and development."]
        ],
        missing: "This paragraph has no evaluation, so it would not reach the top band. One figure in \"More data\" below makes its last sentence look too confident. Find it, then write two sentences that use it.",
        own: {
          question: "q-protection",
          prompt: "Use India again, but for this question. Write one paragraph with a point, the case, the theory and a link back to the question.",
          diagram: "tariff", caption: "Tariffs kept imports out. Cutting them let more imports in.",
          hint: "Think about Indian industry before 1991, when tariffs were high. Then think about what changed when they were cut."
        }
      },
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
           stopping before the 2020 Covid fall. The World Bank series for India is fiscal-year based (April to March), so "1991" is 1991-92. RBI's own average for 1980-81 to 1990-91 is 5.6%. */
        { t: "Real GDP growth averaged about 6.4% a year from 1992 to 2019, against about 5.7% from 1980 to 1990. It was 1.1% in 1991",
          src: "World Bank, GDP growth (annual %), indicator NY.GDP.MKTP.KD.ZG", url: "https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG?locations=IN" },
        { t: "Share of people below the World Bank poverty line ($3.00 a day at 2021 PPP prices) fell from 47.5% in 1993 to 27.1% in 2011",
          src: "World Bank, poverty headcount ratio at $3.00 a day (2021 PPP), indicator SI.POV.DDAY", url: "https://data.worldbank.org/indicator/SI.POV.DDAY?locations=IN" },
        { t: "Top 1% share of pre-tax income was 6.1% in 1982, 10.5% in 1990 and 22.6% in 2022. The rise started before 1991. These are research estimates from tax, survey and national accounts data. The authors say India's data are poor, so the true figures may be higher. The government instead points to the World Bank's Gini index of 25.5 for 2022, which measures spending, not income",
          src: "World Inequality Lab working paper 2024/09, Bharti, Chancel, Piketty and Somanchi; Press Information Bureau (Government of India), India's Story on Bridging Inequality, 5 July 2025 (Gini 25.5)", url: "https://wid.world/document/income-and-wealth-inequality-in-india-1922-2023-the-rise-of-the-billionaire-raj-world-inequality-lab-working-paper-2024-09/" }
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
      id: "bangladesh-garments", tier: "anchor", level: "both", verified: true,
      title: "Bangladesh: garments, wages and microfinance",
      place: "Bangladesh", period: "1990s to today",
      overview: {
        text: [
          "Bangladesh built its growth on making ready-made clothes for export. Garment factories gave millions of low-skilled workers, many of them women, a cash wage, and clothing became by far the country's largest export. Poverty fell sharply over the same decades.",
          "The industry also shows the costs. The Rana Plaza factory collapse in 2013 killed more than a thousand workers and exposed weak safety standards. Wages are low, and the minimum wage was raised in 2023 after strikes and protests. Bangladesh is also the home of microfinance: Grameen Bank made small loans to poor borrowers. The core idea is export-led growth using a country's comparative advantage in cheap labour."
        ],
        further: "Use export, wage and poverty data, and weigh the jobs against the dependence on one industry and the working conditions. Start with the Al Jazeera video, then the Bloomberg video on Rana Plaza ten years on."
      },
      /* learning version: rounded wording of the sourced figures in data below. {braces} in t mark what students recall; the rest draws the figure card */
      know: {
        /* panels cut from one image Sam made in Gemini, 2026-12-22 */
        comic: [
          ["images/bangladesh-garments-1.webp", "A young garment worker walks from her village towards a city and a mountain of T-shirts", "Garment factories bring millions of new jobs."],
          ["images/bangladesh-garments-2.webp", "She sews in a busy factory while a conveyor belt carries clothes to a container ship", "Clothes become by far the largest export."],
          ["images/bangladesh-garments-3.webp", "She and her workmates hold up a pay packet in front of a shocked factory boss", "Workers push for better pay."],
          ["images/bangladesh-garments-4.webp", "Her village hangs from a cloth that has started to unravel, and she grabs the loose thread", "Poverty falls, but is it risky to rely on one industry?"]
        ],
        claims: [
          { t: "Clothes earn about {80%} of Bangladesh's goods exports, so the country depends heavily on one industry.", label: "Share of goods exports earned by clothes", num: "80%", of: "of goods exports", squares: [81, 100], so: "So the country depends heavily on one industry" },
          { t: "The share of people living on less than $3 a day fell from about {51%} in 1991 to {6%} in 2022, so poverty fell sharply in the garment years.", label: "People living on less than $3 a day", bars: [["1991", 51.2, "51%"], ["2022", 5.9, "6%"]], max: 100, so: "So poverty fell sharply in the garment years" },
          { t: "The minimum wage for garment workers rose from {8,000} to {12,500} taka a month in December 2023, so the lowest-paid workers got a rise of more than half.", label: "Garment minimum wage, taka a month", bars: [["2018", 8000, "8,000"], ["2023", 12500, "12,500"]], max: 12500, so: "So the lowest-paid workers got a rise of more than half" }
        ],
        best: ["dev-market", "price-floors"],
        time: "About 15 minutes, including writing a paragraph"
      },
      use: {
        question: "q-price-floors",
        diagram: "minwage", caption: "The minimum wage W2 is set above the market wage W1. Compare Qd with Qs.",
        para: [
          ["Point", "A minimum wage is a price floor that can protect workers whose pay would otherwise be very low."],
          ["Case", "In Bangladesh's garment factories, the entry-level minimum wage rose from 8,000 to 12,500 taka a month in December 2023, after strikes and protests."],
          ["Theory", "A price floor set above the market wage raises pay from W1 to W2, so workers who keep their jobs earn more. Higher incomes can improve living standards for low-paid workers."],
          ["Link", "That was a rise of about 56% for some of the country's lowest-paid workers, so Bangladesh can be used to argue against the view that price floors should never be used."]
        ],
        missing: "This paragraph has no evaluation, so it would not reach the top band. The diagram shows a possible cost that it never mentions. Name it, then use one figure from this page to say why it could matter so much in Bangladesh.",
        own: {
          question: "q-market-dev",
          prompt: "Use Bangladesh again, but for this question. Write one paragraph with a point, the case, the theory and a link back to the question.",
          diagram: "exports",
          caption: "The world price is above the price at home, so firms make more clothes and export the extra.",
          hint: "Think about what Bangladesh can make cheaply and who buys it. Then think about jobs and poverty."
        }
      },
      what: [
        "Export-led growth built on ready-made garments",
        "Rana Plaza collapse in 2013 exposed safety and labour standards problems",
        "Garment minimum wage raised in 2023 after strikes and protests",
        "Grameen Bank pioneered microfinance for poor borrowers, many of them women"
      ],
      data: [
        /* Annexure 1, revised series (after the 2024 export data correction): FY21 81.16%, FY22 81.82%, FY23 82.11%, FY24 81.24%, FY25 81.46%, FY26 38,969.72 / 48,383.45 = 80.54% ($ million) */
        { t: "Ready-made garments earned about 81% of Bangladesh's goods export earnings in the 2025 to 2026 financial year ($39.0 billion of $48.4 billion). The share was between 80% and 82% in every year from 2020 to 2021 onwards",
          src: "Bangladesh Bank, Quarterly Review on RMG, April to June FY26, Annexure 1 (Statistics Department, revised export data)", url: "https://www.bb.org.bd/pub/quaterly/rmg/rmg%20april-june%20fy26.pdf" },
        { t: "The Rana Plaza building collapse on 24 April 2013 killed more than 1,100 people and injured more than 2,500",
          src: "ILO, Rana Plaza: Never again", url: "https://www.ilo.org/resource/rana-plaza-never-again-0" },
        /* Rise = 12,500 / 8,000 - 1 = 56% */
        { t: "The entry-level minimum wage for garment workers rose from 8,000 taka a month (set in 2018) to 12,500 taka a month from 1 December 2023, a rise of about 56%",
          src: "Ministry of Labour and Employment gazette, 2023, as reported by The Financial Express (Dhaka), 20 December 2023; WageIndicator", url: "https://thefinancialexpress.com.bd/economy/minimum-wage-for-workers-gazetted" },
        /* Rise = 17,000 / 12,500 - 1 = 36%. Board vote 4 to 2 in a meeting that ended at 2am on 25 November 2026. Draft gazette 12 December 2026 with 14 days for objections. Update when the final order is published */
        { t: "On 25 November 2026 a new wage board voted to raise the entry-level wage to 17,000 taka a month, a rise of 36%. The draft order was published on 12 December 2026 for objections, and the final order was still to come",
          src: "The Daily Star (Dhaka), 25 November 2026 (wage board vote); The Financial Express (Dhaka), 12 December 2026 (draft gazette)", url: "https://thefinancialexpress.com.bd/trade/draft-recommendations-propose-tk-17000-minimum-wage-for-rmg-workers" },
        { t: "Muhammad Yunus and Grameen Bank jointly won the Nobel Peace Prize in 2006 \"for their efforts to create economic and social development from below\"",
          src: "Nobel Prize, The Nobel Peace Prize 2006, summary", url: "https://www.nobelprize.org/prizes/peace/2006/summary/" },
        { t: "The share of people living on less than $3.00 a day (2021 PPP) fell from 51.2% in 1991 to 19.5% in 2016 and 5.9% in 2022",
          src: "World Bank, Poverty headcount ratio at $3.00 a day (2021 PPP) (% of population), SI.POV.DDAY", url: "https://data.worldbank.org/indicator/SI.POV.DDAY?locations=BD" },
        /* Simple means of the World Bank yearly figures, 1990 to 1999 and 2010 to 2019. The series for Bangladesh is fiscal-year based (July to June), not calendar years */
        { t: "Real GDP growth averaged about 4.7% a year from 1990 to 1999 and about 6.6% a year from 2010 to 2019. It slowed to 4.2% in 2024",
          src: "World Bank, GDP growth (annual %), NY.GDP.MKTP.KD.ZG", url: "https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG?locations=BD" }
      ],
      serves: [
        { topic: "dev-market",        role: "success", angle: "Export-led growth created jobs, especially for women" },
        { topic: "dev-market",        role: "limit",   angle: "Dependence on one sector leaves the economy exposed" },
        { topic: "dev-fdi",           role: "success", angle: "Foreign buyers and investment brought orders and know-how" },
        { topic: "dev-fdi",           role: "limit",   angle: "Rana Plaza showed the cost of weak labour and safety standards" },
        { topic: "dev-finance",       role: "success", angle: "Microfinance gave poor households access to credit" },
        { topic: "dev-finance",       role: "limit",   angle: "Six randomised trials in other countries found modestly positive but not transformative effects, and some borrowers over-borrowed" },
        { topic: "price-floors",      role: "success", angle: "Higher minimum wage raises incomes of low-paid workers" },
        { topic: "price-floors",      role: "limit",   angle: "Weak enforcement and competitiveness worries limit the gain" },
        { topic: "growth-objectives", role: "success", angle: "Fast growth alongside falling poverty" },
        { topic: "barriers",          role: "success", angle: "Labour-intensive garment jobs offered low-skilled workers, many of them women, a cash wage; poverty fell sharply over the same decades" }
      ],
      resources: [
        { type: "video", title: "Why are clothing brands shifting production to Bangladesh?", url: "https://www.youtube.com/watch?v=Q6ttXFcFO0Q",
          note: "Al Jazeera English, 3 min (2019). Start here: why buyers move orders to Bangladesh and how much the economy depends on garments" },
        { type: "video", title: "Will Bangladesh be the Next China? A Story of Bangladesh's Economy (2020)", url: "https://www.youtube.com/watch?v=L7OTDHyUnBw",
          note: "Alt Simplified, 15 min (2020), over 1 million views. The big picture: garments, growth, poverty and the push to diversify" },
        { type: "video", title: "Garment Workers Still Exploited 10 Years After Rana Plaza Collapse", url: "https://www.youtube.com/watch?v=o3SFwj3tFno",
          note: "Bloomberg News, 2 min (2023). The other side: wages and conditions ten years after Rana Plaza" },
        { type: "video", title: "What’s the best way to lift people out of poverty?", url: "https://www.youtube.com/watch?v=_gTgloPR0Aw",
          note: "TED-Ed, 6 min (2025). Why microfinance disappointed in trials and how it compares with cash transfers" },
        { type: "article", title: "The Final Word on Microcredit?", url: "https://www.cgdev.org/blog/final-word-microcredit",
          note: "Center for Global Development blog, Justin Sandefur, 2015, short read. The limit: six randomised trials found no significant effect on household income, though credit access widened choices" },
        { type: "data", title: "Poverty headcount ratio at $3.00 a day (2021 PPP) (% of population) - Bangladesh", url: "https://data.worldbank.org/indicator/SI.POV.DDAY?locations=BD",
          note: "World Bank data page. The poverty fall from 1991 to 2022" }
      ],
      check: {
        q: "Give one benefit and one cost of a development strategy built on garment exports.",
        a: "Benefit: jobs, foreign exchange and rising incomes for low-skilled workers. Cost: dependence on one sector and on foreign buyers, plus pressure on wages and safety standards."
      }
    },
    {
      id: "botswana-nigeria", tier: "anchor", level: "both", verified: true,
      title: "Botswana and Nigeria: two resource economies",
      place: "Botswana, Nigeria", period: "1966 to today",
      overview: {
        text: [
          "Botswana and Nigeria both have a valuable natural resource: diamonds in Botswana and oil in Nigeria. Their results have been very different.",
          "Botswana runs its diamond mines through an equal partnership with De Beers, so a large share of the income stays with the government, and it saves part of its earnings in the Pula Fund. It has grown from one of the poorest countries in Africa to an upper-middle-income one. Nigeria depends on oil for almost all of its goods exports, so its earnings rise and fall with the oil price, and incomes per person have grown far more slowly. The core idea is the resource curse: natural resources can help or hold back development, depending on institutions and how the income is used."
        ],
        further: "Compare income data for both countries, explain why institutions matter, and note Botswana's own risk of depending on diamonds. Start with the VisualEconomik video, then the Al Jazeera video on Nigeria's oil money."
      },
      /* learning version: rounded wording of the sourced figures in data below. {braces} in t mark what students recall; the rest draws the figure card */
      know: {
        /* panels cut from one image Sam made in Gemini, 2026-12-22 */
        comic: [
          ["images/botswana-nigeria-1.webp", "Two treasurers dig: she finds a diamond and he strikes oil", "Botswana has diamonds and Nigeria has oil."],
          ["images/botswana-nigeria-2.webp", "She feeds diamonds into a machine that makes a road, a school and savings", "Botswana keeps a large share of its diamond income and saves part of it."],
          ["images/botswana-nigeria-3.webp", "He runs with a leaking bucket as the oil fountain sputters", "Nigeria's export income rises and falls with the oil price."],
          ["images/botswana-nigeria-4.webp", "She holds a full piggy bank but worries about a small diamond, while he patches his bucket", "Botswana grows far faster, but what if demand for diamonds falls?"]
        ],
        claims: [
          { t: "By 2024, real GDP per person was about {14 times} its 1966 level in Botswana but only {1.5 times} in Nigeria, so having natural resources does not decide the result.", label: "Real GDP per person in 2024, compared with 1966", bars: [["Botswana", 13.6, "14 times"], ["Nigeria", 1.5, "1.5 times"]], max: 13.6, so: "So having natural resources does not decide the result" },
          { t: "The government owns {50%} of Botswana's main diamond miner, so more of the diamond income stays in the country.", label: "Government share of Botswana's main diamond miner", num: "50%", of: "the rest is De Beers", squares: [50, 100], so: "So more of the diamond income stays in the country" },
          { t: "Fuel makes up nearly {90%} of Nigeria's goods exports, so its export earnings rise and fall with the oil price.", label: "Fuel's share of Nigeria's goods exports, 2024", num: "Nearly 90%", of: "", squares: [89, 100], so: "So its export earnings rise and fall with the oil price" }
        ],
        best: ["barriers", "dev-govt"],
        time: "About 15 minutes, including writing a paragraph"
      },
      use: {
        question: "q-govt-dev",
        diagram: "ppc", caption: "Investment in roads, schools and health raises productive capacity, so the PPC shifts outwards.",
        para: [
          ["Point", "Government intervention can support development when the state manages natural resource income well."],
          ["Case", "Botswana's government owns half of Debswana, its main diamond miner, in partnership with De Beers. Since 1994 it has saved part of its diamond income in the Pula Fund for future generations."],
          ["Theory", "A state share of the income can pay for infrastructure, education and health care. These raise productive capacity, shown by the PPC shifting outwards. Savings can also support government spending when diamond income falls."],
          ["Link", "By 2024, Botswana's real GDP per person was about 14 times its 1966 level, so it can be used to show the strengths of government intervention as a development strategy."]
        ],
        missing: "This paragraph has no evaluation, so it would not reach the top band. One fact in \"More data\" shows a risk in Botswana's strategy that has grown since 2007. Find it, then write two sentences that use it.",
        own: {
          question: "q-govt-dev",
          prompt: "Use Nigeria this time, for the same question. Write one paragraph about a limitation, with a point, the case, the theory and a link back to the question.",
          diagram: "oil",
          caption: "When world demand for oil falls, the price drops a lot, because supply is price inelastic.",
          hint: "Think about what happens to Nigeria's export earnings when the oil price falls. Then think about what that does to long-term plans."
        }
      },
      what: [
        "Both rely on a natural resource (diamonds, oil)",
        "Botswana: stable institutions, a savings fund, a 50/50 mining partnership with De Beers",
        "Nigeria: heavy reliance on oil exports, volatile income, weaker institutions",
        "Same kind of resource, very different outcomes"
      ],
      data: [
        { t: "Debswana, Botswana's main diamond miner, is a 50:50 joint venture between the Government of Botswana and De Beers. In 2025 its mining licences were extended from 2029 to 2054",
          src: "Anglo American (De Beers' parent), press release, 25 February 2025", url: "https://www.angloamerican.com/media/press-releases/2025/25-02-2025" },
        { t: "The Pula Fund, Botswana's sovereign wealth fund, was set up by the Bank of Botswana in 1994 to preserve part of the income from diamond exports for future generations",
          src: "Bank of Botswana, Pula Fund page", url: "https://bankofbotswana.bw/content/pula-fund" },
        { t: "At the end of 2023 the Pula Fund held assets worth about 20% of Botswana's GDP. Government revenue fell from more than 40% of GDP in 2007 to 28% in 2023, partly because diamond output declined",
          src: "IMF, Botswana: Selected Issues, Country Report No. 24/7 (2024)", url: "https://www.imf.org/-/media/files/publications/cr/2024/english/1bwaea2024007-print-pdf.pdf" },
        { t: "Fuel made up 88.6% of Nigeria's merchandise (goods) exports in 2024, and over 84% in every year from 2000 to 2024 with data",
          src: "World Bank, Fuel exports (% of merchandise exports), TX.VAL.FUEL.ZS.UN", url: "https://data.worldbank.org/indicator/TX.VAL.FUEL.ZS.UN?locations=NG" },
        /* Compound annual growth rate: (5,063 / 508)^(1/34) minus 1 = 7.0% */
        { t: "Real GDP per person in Botswana grew by about 7% a year from 1966 to 2000",
          src: "World Bank, GDP per capita (constant 2015 US$), NY.GDP.PCAP.KD", url: "https://data.worldbank.org/indicator/NY.GDP.PCAP.KD?locations=BW-NG" },
        /* Ratio of 2024 to 1966 values: Botswana 6,952 / 508 = 13.7; Nigeria 2,325 / 1,529 = 1.5 */
        { t: "In 1966 real GDP per person was about $510 in Botswana and $1,530 in Nigeria. By 2024 it was about $6,950 in Botswana (around 14 times higher) and $2,320 in Nigeria (around 1.5 times higher). Figures in constant 2015 US dollars",
          src: "World Bank, GDP per capita (constant 2015 US$), NY.GDP.PCAP.KD", url: "https://data.worldbank.org/indicator/NY.GDP.PCAP.KD?locations=BW-NG" },
        /* (1,390 / 2,177) minus 1 = minus 36% */
        { t: "Nigeria's real GDP per person fell from about $2,180 in 1980 to $1,390 in 1999, a fall of about 36%",
          src: "World Bank, GDP per capita (constant 2015 US$), NY.GDP.PCAP.KD", url: "https://data.worldbank.org/indicator/NY.GDP.PCAP.KD?locations=BW-NG" }
      ],
      serves: [
        { topic: "dev-govt", role: "success", angle: "Strong institutions and a savings fund turned diamonds into development" },
        { topic: "dev-govt", role: "limit",   angle: "Nigeria is often given as an example of oil wealth that did not turn into rising incomes: real GDP per person was lower in 1999 than in 1980" },
        { topic: "dev-fdi",  role: "alt",     angle: "Botswana used foreign investment (De Beers) but negotiated a 50% state stake in the mines, so more of the diamond income stayed at home" },
        { topic: "barriers", role: "success", angle: "Botswana is widely seen as avoiding the resource curse, though it still depends heavily on diamonds" },
        { topic: "barriers", role: "limit",   angle: "With fuel about 9 in every 10 dollars of goods exports, Nigeria's export earnings rise and fall with the oil price" }
      ],
      resources: [
        { type: "video", title: "Why Is BOTSWANA the Most Prosperous Country in AFRICA? @visualeconomiken", url: "https://www.youtube.com/watch?v=LGdfHVNRP78",
          note: "VisualEconomik EN, 13 min. Start here: how Botswana turned diamonds into growth" },
        { type: "video", title: "Nigerian Oil and the Disappearing Money | Start Here", url: "https://www.youtube.com/watch?v=SnqLPSCWads",
          note: "Al Jazeera English, 8 min (2020). The Nigeria side: where the oil money went" },
        { type: "video", title: "Diamond Demand Slump Threatens Botswana's Economy", url: "https://www.youtube.com/watch?v=gHag7LrSQiw",
          note: "Bloomberg Television, 3 min. The limit: Botswana still depends on diamonds, and lab-grown gems hit demand" },
        { type: "article", title: "Turning diamonds into development", url: "https://futures.issafrica.org/blog/2025/Turning-diamonds-into-development",
          note: "Institute for Security Studies (African Futures), September 2025, 6 min read. Why governance and fiscal rules mattered, and why diversification is the next test" },
        { type: "article", title: "Botswana diamond slump hits miners living on the edge of survival", url: "https://www.aljazeera.com/news/2026/6/9/botswana-diamond-slump-hits-miners-living-on-the-edge-of-survival",
          note: "Al Jazeera, June 2026, short read. The other side: what the diamond slump means for jobs" },
        { type: "data", title: "GDP per capita (constant 2015 US$): Botswana and Nigeria", url: "https://data.worldbank.org/indicator/NY.GDP.PCAP.KD?locations=BW-NG",
          note: "World Bank. Compare the two lines from 1966 to today" }
      ],
      check: {
        q: "Why did a similar resource lead to different outcomes in Botswana and Nigeria?",
        a: "Institutions and policy. Botswana saved resource revenue, invested it and kept a state stake in the industry. Nigeria's revenue was volatile and often misused, and the economy stayed undiversified."
      }
    },
    {
      id: "google-market-power", tier: "supporting", level: "HL", verified: true,
      title: "Google and Big Tech: market power",
      place: "United States, European Union", period: "2010s to today",
      what: [
        "Search market dominated by one firm, helped by network effects and data",
        "Services are free to users and paid for by advertisers",
        "Regulators in the US and EU have brought cases against the firm"
      ],
      data: [
        { t: "In August 2024 a US federal judge ruled that Google is a monopolist and broke US antitrust law to keep its monopoly in general search. He found it had 89.2% of US general search queries in 2020 (94.9% on mobile) and paid more than $26 billion in 2021 to be the default search engine on phones and browsers",
          src: "US District Court for the District of Columbia, United States v. Google LLC, No. 20-cv-3010, Memorandum Opinion, 5 August 2024 (Document 1033), court copy via CourtListener", url: "https://storage.courtlistener.com/recap/gov.uscourts.dcd.223205/gov.uscourts.dcd.223205.1033.0.pdf" },
        { t: "Worldwide, Google had 91.1% of search engine use in November 2026. Bing was next with 4.7%",
          src: "StatCounter Global Stats, Search engine market share worldwide, November 2026 (share of page views referred by search engines, not of queries)", url: "https://gs.statcounter.com/search-engine-market-share" },
        { t: "In September 2025 the court did not make Google sell Chrome or Android. It banned exclusive deals to make Google the default and ordered Google to share some search data with rivals. Google and the US government both appealed, and the appeal court had not ruled by December 2026. Arguments in the appeal are set for 28 January 2027",
          src: "US Department of Justice, press release 25-902, 2 September 2025 (remedies); Courthouse News, 29 July 2026 (appeal briefs); US Court of Appeals for the D.C. Circuit, order of 20 November 2026 in No. 26-5023 (argument date)", url: "https://www.justice.gov/opa/pr/department-justice-wins-significant-remedies-against-google" },
        { t: "In 2018 the European Commission fined Google about 4.34 billion euros for abusing its dominance through Android. The EU General Court cut the fine to 4.125 billion euros, and the EU Court of Justice upheld that on 2 July 2026",
          src: "Court of Justice of the European Union, Press release 93/26, judgment in Case C-738/22 P, Google and Alphabet v Commission, 2 July 2026", url: "https://curia.europa.eu/site/upload/docs/application/pdf/2026-07/cp260093en.pdf" },
        /* Advertising share = 294,691 / 402,836 = 73.2%. Margin = Google Services operating income 139,404 / Google Services revenue 342,721 = 40.7% (US$ millions). Figures seen in the filing's XBRL tables R32.htm and R42.htm in the same filing folder */
        { t: "In 2025 Alphabet earned $402.8 billion in revenue, of which $294.7 billion (about 73%) came from advertising. Google Services made an operating profit of $139.4 billion on $342.7 billion of revenue, a margin of about 41%",
          src: "Alphabet Inc., Form 10-K for the year ended 31 December 2025, revenue by type and segment tables", url: "https://www.sec.gov/Archives/edgar/data/1652044/000165204426000018/goog-20251231.htm" }
      ],
      serves: [
        { topic: "market-power", role: "success", angle: "Scale, innovation and free services benefit consumers" },
        { topic: "market-power", role: "limit",   angle: "Barriers to entry, abnormal profit and weaker competition" },
        { topic: "market-power", role: "alt",     angle: "Antitrust action as a check on power, though courts have chosen rules on conduct and fines over breaking the firm up" }
      ],
      resources: [
        { type: "video", title: "Will The U.S. Break Up Google?", url: "https://www.youtube.com/watch?v=WaEdUjfs4xI",
          note: "CNBC, 13 min. Start here: how default deals and data built Google's lead, and the case for and against a break up (made October 2024, before the remedies ruling)" },
        { type: "article", title: "Why we're appealing the DOJ Search distribution case", url: "https://blog.google/company-news/outreach-and-initiatives/public-policy/why-were-appealing-the-doj-search-distribution-case/",
          note: "Google (Lee-Anne Mulholland, VP Regulatory Affairs), 16 January 2026, about 2 min read. The other side: Google says people choose it because it is better and that the market is competitive. Read it critically, it is the firm's own case" },
        { type: "data", title: "Search Engine Market Share Worldwide", url: "https://gs.statcounter.com/search-engine-market-share",
          note: "StatCounter Global Stats, interactive chart. Use it to see Google's share over time and by country (for example, compare with Bing, Baidu and Yandex)" }
      ],
      check: {
        q: "Why can a firm like Google earn abnormal profit in the long run?",
        a: "Barriers to entry such as network effects, data and default deals stop new firms entering, so the abnormal profit is not competed away."
      }
    },

    /* ---------------- SUPPORTING ---------------- */
    {
      id: "berlin-rent-cap", tier: "supporting", level: "both", verified: true,
      title: "Berlin: the rent cap",
      place: "Germany", period: "2020 to 2021",
      what: [
        "Berlin capped rents for five years from February 2020, freezing most at their June 2019 level",
        "Court struck it down in 2021 because the state lacked the power to set rents",
        "Far fewer flats were advertised for rent while the cap applied",
        "Some tenants faced back payments after the ruling"
      ],
      data: [
        { t: "The cap came into force on 23 February 2020. Rents on flats built before 2014 were frozen at their 18 June 2019 level until the end of 2021, then could rise by up to 1.3% a year. The law was meant to last five years",
          src: "Federal Constitutional Court, press release 28/2021 (freeze date, start date, new build exemption); Berliner Mieterverein, rules of the rent cap law (end 2021 freeze, 1.3% a year, five years)", url: "https://www.bundesverfassungsgericht.de/SharedDocs/Pressemitteilungen/EN/2021/bvg21-028.html" },
        /* The DIW study covers only adverts up to 21 March 2020, about one month after the cap began on 23 February 2020 (press release; Wochenbericht 8/2021: "in direkter Folge") */
        { t: "In the first month of the cap, advertised rents on capped flats fell by about 7 to 11% compared with uncapped flats, but the number of flats advertised for rent more than halved. Only about a quarter of adverts kept to the cap",
          src: "DIW Berlin, press release 24 February 2021, and DIW Wochenbericht 8/2021, Hahn, Kholodilin and Waltl (rental adverts up to 21 March 2020, capped against uncapped flats)", url: "https://diw.de/de/diw_01.c.811428.de/berliner_mietendeckel__sinkende_preise__aber_auch_weniger_angebote.html" },
        { t: "On one property portal (immowelt.de), adverts for capped flats fell by up to 60% after the cap began and stayed low after it ended. By late 2021 they were about 70% below their mid 2017 level, while the 13 next largest German cities stayed roughly level",
          src: "ifo Institute, Arlia, Dolls, Fuest et al., ifo Schnelldienst 4/2022, 13 April 2022 (immowelt.de listings)", url: "https://www.ifo.de/DocDL/sd-2022-04-arlia-dolls-etal-mietendeckel-update.pdf" },
        /* End 2019 = 1,968,315 (1,982,825 minus 14,510, press release 152/2021); end 2021 = 1,998,155 (press release 142/2022). Figures from before the 2022 census revision */
        { t: "Adverts are not homes: Berlin's housing stock kept growing, from about 1.97 million flats at the end of 2019 to about 2.00 million at the end of 2021",
          src: "Amt für Statistik Berlin-Brandenburg, press releases 152/2021 and 142/2022 (housing stock at year end)", url: "https://statistik-berlin-brandenburg.de/142-2022" },
        { t: "The Federal Constitutional Court ruled the law void from the start (order of 25 March 2021, published 15 April 2021), because federal law already sets the rules on rents, leaving no room for a state law",
          src: "Federal Constitutional Court, press release 28/2021, order 2 BvF 1/20", url: "https://www.bundesverfassungsgericht.de/SharedDocs/Pressemitteilungen/EN/2021/bvg21-028.html" },
        { t: "In April 2021 the Berlin Senate set up a 'Sicher-Wohnen-Hilfe' for tenants who could not afford back payments of 100 euros or more. The help had to be paid back within 12 months",
          src: "Berlin Senate, press release 26 April 2021", url: "https://www.berlin.de/rbmskzl/aktuelles/pressemitteilungen/2021/pressemitteilung.1078953.php" }
      ],
      serves: [
        { topic: "price-ceilings", role: "success", angle: "Cut rents on capped flats, by up to about 11% against uncapped flats, while it lasted" },
        { topic: "price-ceilings", role: "limit",   angle: "Far fewer flats advertised for rent, and only about a quarter of adverts kept to the cap" }
      ],
      resources: [
        { type: "video", title: "Price Ceilings: Rent Controls", url: "https://www.youtube.com/watch?v=hMkvmZK3AJ4",
          note: "Marginal Revolution University, 10 min. The textbook case against rent ceilings: shortages, lower quality, misallocation. Not about Berlin specifically" },
        { type: "article", title: "Berlin's rent cap, though defeated in court, shows how to cool overheated markets", url: "https://www.theguardian.com/commentisfree/2021/apr/23/berlin-rent-cap-defeated-landlords-empty",
          note: "The Guardian (opinion, David Madden and Alexander Vasudevan), 23 April 2021, about 5 min read. The other side: a defence of rent regulation, and the back payments tenants faced" },
        { type: "data", title: "Berliner Mietendeckel: Sinkende Preise, aber auch weniger Angebote", url: "https://diw.de/de/diw_01.c.811428.de/berliner_mietendeckel__sinkende_preise__aber_auch_weniger_angebote.html",
          note: "DIW Berlin press release, 24 February 2021, short (German; use browser translate). The evidence: rents down, adverts halved, Potsdam rents up" }
      ],
      check: {
        q: "Who gains and who loses from a rent ceiling in the short run and the long run?",
        a: "Short run: existing tenants gain. Landlords lose income. Long run: supply and quality can fall, new renters face shortages and landlords may sell or switch to other uses."
      }
    },
    {
      id: "scotland-mup", tier: "supporting", level: "both", verified: true,
      title: "Scotland: minimum unit pricing for alcohol",
      place: "Scotland", period: "2018 to today",
      what: [
        "Minimum price per unit of alcohol, aimed at cheap strong drinks",
        "Extra revenue goes to retailers, not the government",
        "An evaluation linked it to fewer alcohol deaths"
      ],
      data: [
        { t: "A minimum price of 50p per unit of alcohol started on 1 May 2018. It rose to 65p per unit on 30 September 2024",
          src: "Scottish Government, news release 'Minimum Unit Price rises', 30 September 2024; Scottish Parliament SPICe briefing SB/2024/17, 12 April 2024 (1 May 2018 start)", url: "https://www.gov.scot/news/minimum-unit-price-rises/" },
        { t: "In November 2017 the UK Supreme Court unanimously ruled the policy lawful. It said a tax rise would hit all drinkers, while a minimum price targets cheap alcohol drunk by the heaviest drinkers",
          src: "UK Supreme Court, Scotch Whisky Association and others v The Lord Advocate [2017] UKSC 76, press summary, 15 November 2017", url: "https://supremecourt.uk/uploads/uksc_2017_0025_press_summary_3ade488937.pdf" },
        { t: "Alcohol sales per adult fell by about 3% after minimum pricing began, mostly cheap cider and spirits from shops and supermarkets",
          src: "Public Health Scotland, MUP evaluation final report news release, 27 June 2023", url: "https://publichealthscotland.scot/news/2023/june/minimum-unit-pricing-reduces-alcohol-related-harm-to-health" },
        { t: "Compared with England, deaths wholly caused by alcohol were an estimated 13.4% lower (about 156 deaths a year) in the first 32 months, May 2018 to December 2020. The biggest falls were in the poorest 40% of areas",
          src: "Wyper et al., The Lancet, vol. 401, 2023 (Public Health Scotland and University of Glasgow), controlled interrupted time series study", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10154457" },
        { t: "There was little evidence that people dependent on alcohol drank less. Some on low incomes said they cut spending on food to keep buying alcohol",
          src: "Public Health Scotland, MUP evaluation final report news release, 27 June 2023; Scottish Parliament SPICe briefing SB/2024/17, 12 April 2024", url: "https://publichealthscotland.scot/news/2023/june/minimum-unit-pricing-reduces-alcohol-related-harm-to-health" },
        { t: "Before the policy, modelling for the Scottish Government estimated retailers would gain about £125 million a year. A 2022 study for the Institute of Economic Affairs, a free-market think tank critical of minimum pricing, estimated that drinkers paid about £270 million more over the first four years. The Scottish Parliament's research service counts this as extra revenue for retailers",
          src: "Scottish Parliament SPICe briefing SB/2024/17, 12 April 2024, citing Sheffield modelling (2012); Duffy, Snowdon and Tovey, The Hangover: The cost of minimum alcohol pricing in Scotland, Institute of Economic Affairs, May 2022", url: "https://www.parliament.scot/chamber-and-committees/research-prepared-for-parliament/research-briefings/2024/4/12/2417/changing-the-unit-price" }
      ],
      serves: [
        { topic: "price-floors",        role: "success", angle: "Targets cheap strong alcohol; a study estimated about 13% fewer alcohol deaths than expected" },
        { topic: "price-floors",        role: "limit",   angle: "Did little for dependent drinkers, some of whom cut food spending; extra revenue goes to retailers" },
        { topic: "externalities-taxes", role: "alt",     angle: "A minimum price instead of a tax: the revenue goes to retailers, not the state" }
      ],
      resources: [
        { type: "video", title: "Minimum alcohol unit price increases by 30% in Scotland", url: "https://www.youtube.com/watch?v=No5v1ccBVsM",
          note: "Sky News, 2 min. Start here: the rise from 50p to 65p and why" },
        { type: "article", title: "Minimum unit pricing reduces alcohol-related harm to health", url: "https://publichealthscotland.scot/news/2023/june/minimum-unit-pricing-reduces-alcohol-related-harm-to-health",
          note: "Public Health Scotland, short official summary, June 2023. The evaluation's verdict: fewer deaths and lower sales, but limited effect on dependent drinkers" },
        { type: "article", title: "Heavy drinkers (The Alcohol (Minimum Pricing) (Scotland) Act 2012 (Continuation) Order 2024, SPICe briefing)", url: "https://www.parliament.scot/chamber-and-committees/research-prepared-for-parliament/research-briefings/2024/4/12/2417/key-issue--a-targeted-intervention/heavy-drinkers",
          note: "Scottish Parliament Information Centre, April 2024, one section of a longer briefing. The other side: does a price floor reach the heaviest drinkers? Sets out supporters' and critics' views" }
      ],
      check: {
        q: "Why is a minimum price on alcohol different from an indirect tax of the same size?",
        a: "With a minimum price the extra revenue goes to sellers. With a tax the government collects it and can use it, for example for health spending."
      }
    },
    {
      id: "turkey-lira", tier: "supporting", level: "both", verified: true,
      title: "Turkey: cutting rates during high inflation",
      place: "Turkey", period: "2021 to 2026",
      what: [
        "Central bank cut rates in late 2021, against standard advice",
        "Lira fell sharply and imports became dearer",
        "Inflation peaked at 85.5% in October 2022, yet rates were cut further into early 2023",
        "From June 2023 rates were raised sharply, to 50% by March 2024",
        "Inflation fell to about 30% by late 2026, still far above the 5% target"
      ],
      data: [
        { t: "The central bank cut its policy rate (one-week repo rate) from 19% to 14% in four steps between 23 September and 16 December 2021. Annual CPI inflation was 19.6% in September 2021 and 36.1% by December 2021",
          src: "Central Bank of the Republic of Turkey (CBRT), MPC press releases 2021-42 and 2021-59; TurkStat CPI annual change, as published on the CBRT Consumer Prices page", url: "https://www.tcmb.gov.tr/wps/wcm/connect/EN/TCMB+EN/MPC/MPC+Meeting+Decisions/ANO2021-59" },
        /* 8.2876 / 17.4731 = 0.474, so one lira bought about 47% as many dollars (a fall of about 53%). The 1 September figure is at https://www.tcmb.gov.tr/kurlar/202109/01092021.xml. The lira partly recovered to 13.33 by 31 December 2021 after a government deposit scheme was announced on 20 December */
        { t: "The lira fell from 8.29 per US dollar on 1 September 2021 to 17.47 on 20 December 2021, losing about half its dollar value in under four months",
          src: "CBRT, indicative exchange rates, US dollar forex buying rate, 1 September 2021 and 20 December 2021 bulletins", url: "https://www.tcmb.gov.tr/kurlar/202112/20122021.xml" },
        { t: "Annual CPI inflation peaked at 85.51% in October 2022. The central bank still cut rates again, from 14% in August 2022 to 8.5% in February 2023",
          src: "TurkStat, CPI annual change (October 2022 release, via Ministry of Treasury and Finance and the CBRT Consumer Prices page); CBRT MPC press releases 2022-35 and 2023-10", url: "https://www.tcmb.gov.tr/wps/wcm/connect/EN/TCMB+EN/Main+Menu/Statistics/Inflation+Data" },
        { t: "After a change of central bank governor, the policy rate was raised from 8.5% to 15% in June 2023 and reached 50% in March 2024. Inflation kept rising at first, peaking at 75.45% in May 2024, then fell to 44.4% by December 2024",
          src: "CBRT, MPC press releases 2023-22 (22 June 2023) and 2024-14 (21 March 2024); TurkStat CPI annual change, via the CBRT Consumer Prices page", url: "https://www.tcmb.gov.tr/wps/wcm/connect/EN/TCMB+EN/MPC/MPC+Meeting+Decisions/ANO2023-22" },
        /* Exchange rates from https://www.tcmb.gov.tr/kurlar/202306/01062023.xml (20.7529) and https://www.tcmb.gov.tr/kurlar/202612/16122026.xml (51.1883) */
        { t: "By late 2026 the policy rate was 36% (held on 10 December 2026) and annual inflation was 30.1% (November 2026), still six times the 5% target. The lira kept falling more slowly, from 20.75 per dollar on 1 June 2023 to 51.19 on 16 December 2026",
          src: "CBRT, MPC press release 2026-53; TurkStat CPI annual change via the CBRT Consumer Prices page; CBRT indicative exchange rates, US dollar forex buying rate", url: "https://www.tcmb.gov.tr/wps/wcm/connect/EN/TCMB+EN/MPC/MPC+Meeting+Decisions/ANO2026-53" }
      ],
      serves: [
        { topic: "monetary-inflation", role: "alt",   angle: "Contrast case: easing during an inflation surge" },
        { topic: "exchange-fall",      role: "limit", angle: "Lira collapse fed imported inflation" }
      ],
      resources: [
        { type: "video", title: "Why Turkey's Currency Just Collapsed: The Lira Economic Crisis - TLDR News", url: "https://www.youtube.com/watch?v=H7zr5Z-sAdc",
          note: "TLDR News Global, 9 min, November 2021. Start here: why cutting rates while inflation was high sank the lira" },
        { type: "article", title: "Turkish lira: What is Erdogan's new economic model for Turkey?", url: "https://www.middleeasteye.net/news/turkey-lira-erdogan-new-economic-model-what",
          note: "Middle East Eye, Ragip Soylu, 18 December 2021, about 1,000 words. The other side: the government's case that low rates and a cheap lira would boost exports, jobs and the current account, with critics' replies on prices and wages" },
        { type: "video", title: "Why Turkey’s Economic Crisis is Still Getting Worse", url: "https://www.youtube.com/watch?v=kS-O3IX88s8",
          note: "TLDR News Global, 9 min, October 2026. What came after: the 2023 U-turn to high rates, and why inflation is still around 30%" }
      ],
      check: {
        q: "How did a falling lira feed into Turkey's inflation?",
        a: "Imports and imported inputs cost more in lira, so firms raised prices. Higher prices fed wage demands and expectations, which pushed inflation higher still."
      }
    },
    {
      id: "greece-austerity", tier: "supporting", level: "both", verified: true,
      title: "Greece: austerity after 2010",
      place: "Greece", period: "2010 to 2018",
      what: [
        "Bailouts from 2010 came with large spending cuts and tax rises",
        "Output fell for years",
        "The debt ratio kept rising even as deficits shrank"
      ],
      data: [
        /* Eurostat API, Greece B1GQ CLV10_MEUR: 2008 = 247,276; 2013 = 180,522 (minus 27.0%); 2016 = 181,479 (minus 26.6%). Fetched Dec 2026 via https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nama_10_gdp?geo=EL&unit=CLV10_MEUR&na_item=B1GQ&sinceTimePeriod=2007 */
        { t: "Real GDP in 2013 was about 27% below its 2008 level, and in 2016 it was still about 27% below",
          src: "Eurostat, GDP at market prices, chain linked volumes (2010), million euro, nama_10_gdp", url: "https://ec.europa.eu/eurostat/databrowser/view/nama_10_gdp/default/table" },
        { t: "Unemployment peaked at 27.8% in 2013, up from 9.8% in 2009",
          src: "Eurostat, unemployment rate, annual, ages 15 to 74, % of labour force, une_rt_a", url: "https://ec.europa.eu/eurostat/databrowser/view/une_rt_a/default/table" },
        /* Debt dipped in 2012 (164.1%) because private bondholders took a write-down (the PSI restructuring), then rose again. The 2013 deficit (13.6%) was swollen by one-off bank rescue costs. */
        { t: "The government deficit went from 15.4% of GDP in 2009 to a small surplus of 0.2% in 2016. Over the same years, government debt rose from 128.5% to 183.1% of GDP",
          src: "Eurostat, government deficit/surplus (B9) and consolidated gross debt (GD), general government, % of GDP, gov_10dd_edpt1", url: "https://ec.europa.eu/eurostat/databrowser/view/gov_10dd_edpt1/default/table" },
        { t: "The IMF later found the 2010 programme assumed a fiscal multiplier of only 0.5; later versions assumed about twice that. Real GDP in 2012 was 17% below 2009, against a projected fall of 5.5%, and unemployment was 25%, against a projection of 15%",
          src: "IMF, Greece: Ex Post Evaluation of Exceptional Access under the 2010 Stand-By Arrangement, Country Report 13/156, May 2013", url: "https://www.imf.org/external/pubs/ft/scr/2013/cr13156.pdf" },
        { t: "The same IMF report found the primary deficit was cut by 8 percentage points of GDP in 2010 to 2011, slightly above target, and counted strong fiscal consolidation as a success",
          src: "IMF, Country Report 13/156, May 2013, paragraph 23 and executive summary", url: "https://www.imf.org/external/pubs/ft/scr/2013/cr13156.pdf" }
      ],
      serves: [
        { topic: "fiscal",            role: "limit", angle: "The IMF admitted it underestimated the multiplier: cuts shrank GDP far more than planned, so the debt ratio rose even as deficits fell" },
        { topic: "growth-objectives", role: "limit", angle: "Deficit reduction conflicted with growth and employment" }
      ],
      resources: [
        { type: "video", title: "The Greek Debt Crisis Explained in Four Minutes", url: "https://www.youtube.com/watch?v=mEVqeaFHsHE",
          note: "vlogbrothers (John Green), 4 min, April 2010. Start here: why Greece needed a bailout and what lenders asked for. Made before the cuts, so it shows the setup, not the results" },
        { type: "article", title: "Greek economy surges after decade of pain", url: "https://swissinfo.ch/eng/greek-economy-surges-after-decade-of-pain/75962213",
          note: "Reuters (via Swissinfo), 5 min read, April 2024. The other side: growth back and borrowing costs below Italy's, but average pay still 20% lower than 15 years earlier and unemployment above 10%" },
        { type: "article", title: "Greece: Ex Post Evaluation of Exceptional Access under the 2010 Stand-By Arrangement", url: "https://www.imf.org/external/pubs/ft/scr/2013/cr13156.pdf",
          note: "IMF, 2013, long PDF: read the executive summary (page 1) and paragraph 41. The lender's own verdict: notable successes and notable failures, including a multiplier set too low" }
      ],
      check: {
        q: "Why can cutting government spending raise the debt-to-GDP ratio?",
        a: "Cuts reduce aggregate demand and GDP (through the multiplier). If GDP falls faster than debt, the ratio rises."
      }
    },
    {
      id: "us-rescue-plan", tier: "supporting", level: "both", verified: true,
      title: "United States: the American Rescue Plan",
      place: "United States", period: "2021",
      what: [
        "Large fiscal package signed in March 2021: cash payments, extra unemployment support, aid to states and local governments",
        "Recovery in jobs was quick",
        "Debate over how much it added to the inflation of 2021 to 2022"
      ],
      data: [
        /* CBO table, effect on the deficit: $1,844,112 million for 2021 to 2031; $1,163,526 million for fiscal year 2021. The House passed the Senate version unchanged */
        { t: "Signed into law on 11 March 2021. The Congressional Budget Office estimated it would add about $1.84 trillion to the federal deficit over 2021 to 2031, about $1.16 trillion of it in the 2021 fiscal year",
          src: "Congressional Budget Office, Estimated Budgetary Effects of H.R. 1319, American Rescue Plan Act of 2021, as passed by the Senate, 10 March 2021 (signing date: Congressional Research Service, R46680)", url: "https://www.cbo.gov/publication/57056" },
        { t: "It included payments of $1,400 per eligible person ($2,800 for married couples), plus $1,400 per eligible dependant",
          src: "Congressional Research Service, The American Rescue Plan Act of 2021 (ARPA; H.R. 1319): Tax Provisions, R46680", url: "https://www.everycrsreport.com/reports/R46680.html" },
        { t: "The Federal Reserve had cut its policy rate to a range of 0 to 0.25% on 15 March 2020 and kept it there until 16 March 2022",
          src: "Federal Reserve Board, FOMC statements, 15 March 2020 and 16 March 2022", url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20200315a.htm" },
        /* Current revised monthly values. The rate first published for March 2021 was 6.0%; revisions moved it to 6.1% */
        { t: "Unemployment was 6.1% in March 2021 and fell to 3.5% by July 2022, back to its February 2020 level (3.5%)",
          src: "US Bureau of Labor Statistics, unemployment rate, seasonally adjusted (LNS14000000, via FRED UNRATE)", url: "https://fred.stlouisfed.org/series/UNRATE" },
        { t: "Consumer prices rose 9.1% in the 12 months to June 2022, the largest 12 month rise since November 1981",
          src: "US Bureau of Labor Statistics, CPI for All Urban Consumers (CPI-U), not seasonally adjusted, The Economics Daily, 18 July 2022", url: "https://www.bls.gov/opub/ted/2022/consumer-prices-up-9-1-percent-over-the-year-ended-june-2022-largest-increase-in-40-years.htm" },
        { t: "Estimates of the inflation effect differ. San Francisco Fed economists estimated in October 2021 that the Rescue Plan would add about 0.3 percentage points a year to core PCE inflation in 2021 and 2022. A later San Francisco Fed study (March 2022) estimated that all US pandemic fiscal support together raised core CPI inflation by about 3 percentage points by the end of 2021",
          src: "Federal Reserve Bank of San Francisco, Economic Letter 2021-27 (Barnichon, Oliveira and Shapiro, core PCE inflation); Economic Letter 2022-07 (Jordà, Liu, Nechio and Rivera-Reyes, core CPI)", url: "https://www.frbsf.org/research-and-insights/publications/economic-letter/2022/03/why-is-us-inflation-higher-than-in-other-countries/" }
      ],
      serves: [
        { topic: "fiscal",             role: "success", angle: "Fast demand support; unemployment fell quickly afterwards, though vaccines and reopening also helped and inflation rose" },
        { topic: "monetary-deflation", role: "alt",     angle: "Fiscal stimulus as an alternative when interest rates are already near zero" }
      ],
      resources: [
        { type: "video", title: "Stimulus Checks Alone May Not Spur Inflation. Here's What Could | WSJ", url: "https://www.youtube.com/watch?v=xKNf106zqq8",
          note: "The Wall Street Journal, 7 min, March 2021. Start here: what the stimulus payments were and why some economists thought they would not cause much inflation (made before inflation rose)" },
        { type: "article", title: "Why Is U.S. Inflation Higher than in Other Countries?", url: "https://www.frbsf.org/research-and-insights/publications/economic-letter/2022/03/why-is-us-inflation-higher-than-in-other-countries/",
          note: "Federal Reserve Bank of San Francisco, Economic Letter, March 2022, short read. The other side: US fiscal support may have added about 3 percentage points to inflation, with caveats" },
        { type: "data", title: "Unemployment Rate (UNRATE)", url: "https://fred.stlouisfed.org/series/UNRATE",
          note: "FRED (St. Louis Fed), BLS data. Interactive chart: see how fast unemployment fell after March 2021" }
      ],
      check: {
        q: "Why might fiscal policy be preferred to monetary policy when rates are near zero?",
        a: "Cutting rates further has little room to work, while government spending and transfers add to demand directly."
      }
    },
    {
      id: "south-korea", tier: "supporting", level: "both", verified: true,
      title: "South Korea: protection and export-led growth",
      place: "South Korea", period: "1960s to 1980s",
      /* learning version: rounded wording of the sourced figures in data below. {braces} in t mark what students recall; the rest draws the figure card */
      know: {
        /* panels cut from one image Sam made in Gemini, 2026-12-22 */
        comic: [
          ["images/south-korea-1.webp", "A government hand holds an umbrella over a tiny workshop as foreign goods rain down", "South Korea protects its young industries from foreign rivals."],
          ["images/south-korea-2.webp", "One hand gives the boss a sack of money while the other points to a finish line of containers", "Firms get cheap loans, but they must meet export targets."],
          ["images/south-korea-3.webp", "The workshop grows legs and sprints along carrying ships and cars", "Exports soar and incomes climb."],
          ["images/south-korea-4.webp", "The boss scratches her head beside a giant factory with a tiny umbrella on its chimney", "Was it the protection that worked, or the pressure to export?"]
        ],
        claims: [
          { t: "Exports rose from about {4%} of GDP in 1962 to {28%} in 1980, so the economy became far more export-led.", label: "Exports as a share of GDP", bars: [["1962", 3.9, "4%"], ["1980", 27.7, "28%"]], max: 27.7, so: "So the economy became far more export-led" },
          { t: "From 1973 to 1979, exports from industries the government targeted grew by about {39%} a year, against {25%} for others, so the chosen industries grew fastest.", label: "Export growth a year, 1973 to 1979", bars: [["Targeted", 39, "39%"], ["Others", 25, "25%"]], max: 39, so: "So the chosen industries grew fastest" },
          { t: "GDP per person rose from about {$100} in the early 1960s to about {$36,000} in 2024, so South Korea went from poor to rich.", label: "GDP per person", bars: [["1960s", 100, "$100"], ["2024", 36239, "$36,000"]], max: 36239, key: "Current US dollars, so part of the rise is inflation", so: "So South Korea went from poor to rich" }
        ],
        diagram: "infant", caption: "A young firm's costs start above the world price. Protection gives it time to grow, so its average cost can fall. Korean firms also had to export to keep their support.",
        best: ["protection", "dev-govt"],
        time: "About 5 minutes, plus a 7 minute video",
        start: 0
      },
      what: [
        "State directed credit to chosen industries such as steel, shipbuilding and electronics",
        "Infant industries were protected at home, but firms had to export to keep support",
        "Export targets were set and rewarded"
      ],
      data: [
        { t: "GDP per head was about US$100 in the early 1960s (US$94 in 1961, US$107 in 1962) and US$36,239 in 2024, in current US dollars",
          src: "World Bank, GDP per capita (current US$), NY.GDP.PCAP.CD", url: "https://data.worldbank.org/indicator/NY.GDP.PCAP.CD?locations=KR" },
        { t: "Exports of goods and services rose from 3.9% of GDP in 1962 to 27.7% in 1980",
          src: "World Bank, Exports of goods and services (% of GDP), NE.EXP.GNFS.ZS", url: "https://data.worldbank.org/indicator/NE.EXP.GNFS.ZS?locations=KR" },
        { t: "Merchandise exports grew from US$33 million in 1960 to US$835 million in 1970 and US$5.1 billion in 1975 (current US dollars)",
          src: "Westphal, Korea's Experience with Export-Led Industrial Development, World Bank Staff Working Paper 249, 1977, Table 7", url: "https://documents1.worldbank.org/curated/en/346251468739299894/pdf/Koreas-exerience-with-export-led-industrial-development.pdf" },
        { t: "In the 1960s and early 1970s exporters got subsidised credit, a 50% cut in direct tax on export income (abolished in 1973) and tariff-free imported inputs. The government set annual export targets by product, market and firm",
          src: "Westphal, Korea's Experience with Export-Led Industrial Development, World Bank Staff Working Paper 249, 1977; Kwang Suk Kim, The Role of Trade and Exchange Rate Policy in Korea's Growth, NBER (end of the export tax cut in 1973)", url: "https://documents1.worldbank.org/curated/en/346251468739299894/pdf/Koreas-exerience-with-export-led-industrial-development.pdf" },
        { t: "In the Heavy and Chemical Industry Drive (1973 to 1979), exports of targeted industries grew by about 39% a year in dollar terms, against about 25% for other industries, and the US$10 billion annual export goal was reached in 1977. Plants in targeted industries became more productive, but because resources were misallocated, total factor productivity at the industry level did not rise relative to other industries",
          src: "Kim, Lee and Shin, The Plant-Level View of an Industrial Policy: The Korean Heavy Industry Drive of 1973, NBER Working Paper 29252, 2021", url: "https://www.nber.org/system/files/working_papers/w29252/w29252.pdf" }
      ],
      serves: [
        { topic: "protection",   role: "success", angle: "Infant industry protection tied to export discipline" },
        { topic: "dev-govt",     role: "success", angle: "State-directed investment and industrial policy" },
        { topic: "supply-interv",role: "success", angle: "Targeted investment grew chosen industries fast, though evidence on productivity gains is mixed" },
        { topic: "supply-market",role: "alt",     angle: "Interventionist strategy as the contrast to market-based reform" }
      ],
      resources: [
        { type: "video", title: "South Korea and Industrial Policy", url: "https://www.youtube.com/watch?v=xr1TAvLqLI0",
          note: "Marginal Revolution University, 7 min. Start here: how export-led industrial policy worked, and why South overtook North" },
        { type: "video", title: "The Economy of South Korea", url: "https://www.youtube.com/watch?v=jRzysFhyZ8Y",
          note: "Economics Explained, 16 min (very popular, 2020). The whole story from war to chaebol, with today's problems" },
        { type: "article", title: "Industrial Policy: Did it work in Korea 50 years ago?", url: "https://keia.org/analysis/industrial-policy-did-it-work-in-korea-50-years-ago",
          note: "Korea Economic Institute of America, 4 min read (Munseob Lee, May 2023). The other side: the 1973 drive grew chosen industries but raised concentration and did not raise industry-wide productivity" }
      ],
      check: {
        q: "What is the infant industry argument, and why did Korea's version avoid its usual weakness?",
        a: "New industries need temporary protection to reach scale. The usual weakness is that firms stay protected and inefficient. Korea made support depend on export performance."
      }
    },
    {
      id: "us-china-tariffs", tier: "supporting", level: "both", verified: true,
      title: "US and China: the tariff war",
      place: "United States, China", period: "2018 to 2020",
      what: [
        "US raised tariffs on a wide range of Chinese goods in 2018 and 2019",
        "China retaliated, for example on soybeans",
        "US paid compensation to farmers",
        "Tariffs on China rose again from 2025; the 2018 tariffs of about 25% were still in place in late 2026"
      ],
      data: [
        { t: "Under the Phase One deal of December 2019, the US kept 25% tariffs on about $250 billion of Chinese imports a year and 7.5% tariffs on about $120 billion",
          src: "Office of the US Trade Representative, press release 'United States and China Reach Phase One Trade Agreement', 13 December 2019", url: "https://ustr.gov/about-us/policy-offices/press-office/press-releases/2019/december/united-states-and-china-reach" },
        { t: "US soybean exports to China fell from $12.2 billion in 2017 to $3.1 billion in 2018, the year China put tariffs on US soybeans. They were $8.0 billion in 2019",
          src: "US Department of Agriculture, Foreign Agricultural Service, Soybeans 2019 Export Highlights", url: "https://www.fas.usda.gov/soybeans-2019-export-highlights" },
        { t: "The US Department of Agriculture paid farmers about $23 billion under its Market Facilitation Program for 2018 and 2019, to offset lost export sales caused by trade disruptions",
          src: "US Government Accountability Office, GAO-22-104259, USDA Market Facilitation Program, 2022", url: "https://gao.gov/products/gao-22-104259" },
        { t: "Prices of imports hit by the 2018 US tariffs did not fall, so US buyers paid the full tariff. Losses to US consumers and firms that buy imports were about $51 billion (0.27% of GDP). After counting tariff revenue and gains to US producers, the net loss was about $7.2 billion (0.04% of GDP)",
          src: "Fajgelbaum, Goldberg, Kennedy and Khandelwal, 'The Return to Protectionism', Quarterly Journal of Economics 135(1), 2020 (NBER Working Paper 25638)", url: "https://www.nber.org/papers/w25638" },
        /* Read off annual totals. China: 2018 -418,232.9, 2025 -202,674.1 ($ million, not seasonally adjusted). World goods (https://www.census.gov/foreign-trade/balance/c0004.html): 2018 -870,358.4, 2025 -1,234,619.1 (seasonally adjusted). Current account (https://apps.bea.gov/scb/issues/2026/07-july/0726-annual-international-economic-accounts.htm): 2018 -419.4bn, 2025 -1,177.1bn (revised July 2026) */
        { t: "The US goods trade deficit with China fell from $418 billion in 2018 to $203 billion in 2025. Over the same years the total US goods deficit grew from $870 billion to $1,235 billion, and the current account deficit from $419 billion to $1,177 billion",
          src: "US Census Bureau, Trade in Goods with China (c5700) and with World (c0004); BEA, 2026 Annual Update of the US International Economic Accounts, Table A, balance on current account", url: "https://www.census.gov/foreign-trade/balance/c5700.html" }
      ],
      serves: [
        { topic: "protection", role: "limit", angle: "Studies found US buyers paid almost all of the tariff, and China's retaliation cut US farm exports" },
        { topic: "ca-deficit", role: "alt",   angle: "The goods deficit with China shrank, but the overall US goods and current account deficits kept growing" }
      ],
      resources: [
        { type: "video", title: "America v China: why the trade war won't end soon", url: "https://www.youtube.com/watch?v=ErwIlvQ_RVk",
          note: "The Economist, 9 min. Start here: why the 2018 to 2019 trade war began and why a deal would not end it" },
        { type: "video", title: "What Economists Got Wrong on Tariffs", url: "https://www.youtube.com/watch?v=dn7sWfDo3go",
          note: "Bloomberg Originals, 9 min, November 2025. The other side: the 2025 tariffs did less damage than most economists predicted, and why" },
        { type: "data", title: "Trade in Goods with China", url: "https://www.census.gov/foreign-trade/balance/c5700.html",
          note: "US Census Bureau, official data. Yearly US exports, imports and balance with China since 1985: see the deficit fall after 2018 and again in 2025" }
      ],
      check: {
        q: "Who gains and who loses from a tariff, and why does retaliation matter?",
        a: "Domestic producers and the government gain. Consumers and importing firms lose. Retaliation cuts export sales, so the net effect on the economy can be negative."
      }
    },
    /* ---------------- GAP FILLERS (added 2026-12-17) ---------------- */
    {
      id: "fisheries-quotas", tier: "supporting", level: "both", verified: true,
      title: "Fisheries: the Newfoundland cod collapse and New Zealand's fishing quotas",
      place: "Canada (Newfoundland and Labrador) and New Zealand", period: "1986 to 2025",
      /* learning version: rounded wording of the sourced figures in data below. {braces} in t mark what students recall; the rest draws the figure card */
      know: {
        flow: [
          ["Shared resource", "Nobody owns the fish, so each boat takes more"],
          ["Canada", "Limits set too high, the cod collapsed, fishing banned in 1992"],
          ["New Zealand", "Catches capped from 1986, with shares fishers can trade"]
        ],
        compare: true, /* the last two boxes are alternatives, not steps */
        claims: [
          /* 110,000 / 1,600,000 = 6.9% left at most, so a fall of at least 93% */
          { t: "Canada's northern cod breeding stock fell by more than {90%} between the early 1960s and 1992, so its catch limits had failed to protect a shared resource.",
            label: "Canada's cod breeding stock", num: "Over 90%", of: "fall", bars: [["1960s", 1600, ""], ["1992", 110, ""]], max: 1600,
            so: "So its catch limits had failed" },
          /* 30,000 is about 12% of the province's labour force, or about 1 in 8 */
          { t: "After Canada banned northern cod fishing in 1992, about {30,000} people lost their work, so the collapse was a human disaster as well as an environmental one.",
            label: "Jobs lost in Newfoundland", num: "30,000", of: "people", people: [1, 8], key: "About 1 in 8 workers",
            so: "So it was a human disaster too" },
          { t: "In 2025, about {87%} of the New Zealand fish stocks with a known status were above the overfished limit, so tradable quotas can be used as a success case.",
            label: "New Zealand stocks above the overfished limit, 2025", num: "87%", of: "of stocks with a known status", squares: [87, 100],
            so: "So tradable quotas can be used as a success case" }
        ],
        diagram: "fishing", caption: "With no limit, boats ignore the cost to everyone else and catch too much. The shaded area is the welfare loss. A catch limit cuts the catch back.",
        best: ["cars"],
        time: "About 5 minutes, plus an 11 minute video",
        start: 0
      },
      what: [
        "Northern cod off Newfoundland was overfished for decades; catch limits were set too high on over-optimistic stock estimates",
        "In July 1992 Canada banned northern cod fishing; tens of thousands lost work and the ban lasted 32 years",
        "In 1986 New Zealand set a total catch limit for each fish stock and gave fishers tradable shares of it (individual transferable quotas)",
        "Most assessed New Zealand stocks are now above official limits, but quota has become concentrated in a few large owners",
        "A 2016 study estimated far more fish were caught than reported, partly through dumping; the government and industry disputed it"
      ],
      data: [
        { t: "On 2 July 1992 Canada announced a two year moratorium on northern cod fishing. About 19,000 fishers and fish plant workers were directly affected",
          src: "Library of Parliament (Canada), Background Paper BP-313E 'The Northern Cod Crisis', October 1992", url: "https://publications.gc.ca/Collection-R/LoPBdP/BP/bp313-e.htm" },
        { t: "The spawning stock of northern cod fell from about 1.6 million tonnes in the early 1960s to between 72,000 and 110,000 tonnes in 1992. Causes given include catch limits set above sustainable levels, weak stock estimates and foreign overfishing, as well as cold water",
          src: "Library of Parliament (Canada), Background Paper BP-313E 'The Northern Cod Crisis', October 1992", url: "https://publications.gc.ca/Collection-R/LoPBdP/BP/bp313-e.htm" },
        /* Population on 1 July: 580,109 (1992) to 519,411 (2002), -10.5%. Labour force 1992: 243,600, so 30,000 = 12.3%. Cashin report: 27,000 from the 1992 northern cod moratorium; about 30,000 includes later groundfish closures */
        { t: "Overall about 30,000 people in Newfoundland and Labrador lost their work, about 12% of the province's labour force. The province's population fell by about 10% in the ten years after the moratorium",
          src: "Newfoundland and Labrador Heritage Web Site (Memorial University), 'Economic Impacts of the Cod Moratorium'; Task Force on Incomes and Adjustment in the Atlantic Fishery (Cashin report), Fisheries and Oceans Canada, November 1993 (12,000 fishers and 15,000 plant workers); Newfoundland and Labrador Statistics Agency, Statistics Canada population and Labour Force Survey estimates", url: "https://www.heritage.nf.ca/articles/economy/moratorium-impacts.php" },
        { t: "New Zealand's Quota Management System began in 1986. It now covers 98 species or species groups split into 642 stocks. Each stock has a yearly catch limit, and quota owners get a matching yearly right to catch, which they can trade",
          src: "Ministry for Primary Industries (Fisheries New Zealand), 'Quota Management System'", url: "https://www.mpi.govt.nz/fishing-aquaculture/fisheries-management/quota-management-system" },
        { t: "In 2025, 130 of the 149 stocks with a known status (87.2%) were above the soft limit, the level below which a stock counts as overfished. These stocks gave 97.0% of the landings of assessed stocks by weight. Most of the 642 stocks have no formal assessment",
          src: "Ministry for Primary Industries (Fisheries New Zealand), 'How we assess fish stocks', 2025 stock status update", url: "https://www.mpi.govt.nz/fishing-aquaculture/fisheries-management/fish-stock-status/" },
        { t: "The number of inshore quota owners fell from 1,749 at the first allocation to 963 by 1998. In 1998 the ten largest owners held about 90% of mid-depth quota and 92% of deep-water quota",
          src: "FAO, Connor, 'Changes in fleet capacity and ownership of harvesting rights in New Zealand fisheries', in Case Studies on the Effects of Transferable Fishing Rights (Table 6)", url: "https://www.fao.org/4/y2498e/y2498e0e.htm" },
        { t: "In the 1992 Treaty of Waitangi fisheries settlement the Crown paid NZ$150 million, used to buy half of the fishing company Sealord, and promised Maori 20% of quota for any new species added to the system. In return Maori commercial fishing claims were ended",
          src: "New Zealand Government, Fisheries Deed of Settlement, 23 September 1992 (clauses 1.1.17, 2.1.3, 3.2, 5.1)", url: "https://www.govt.nz/assets/Documents/OTS/Fisheries-settlement/Fisheries-Deed-of-Settlement-23-Sept-1992.pdf" },
        { t: "A 2016 University of Auckland and Sea Around Us study estimated New Zealand's total marine catch from 1950 to 2010 at 38.1 million tonnes, about 2.7 times the 14 million tonnes reported. Since 1986 it put the catch at about 2.1 times reported, mostly unreported commercial catch and dumped fish. The Ministry, NIWA and the industry said its methods were flawed",
          src: "Simmons et al., 'Reconstruction of marine fisheries catches for New Zealand (1950 to 2010)', University of Auckland / Sea Around Us working paper, 2016; criticism reported by the Science Media Centre NZ, 16 May 2016", url: "https://researchspace.auckland.ac.nz/handle/2292/29190" }
      ],
      serves: [
        { topic: "cars", role: "limit", angle: "Canada's northern cod: catch limits set too high on a shared stock, collapse and a 32 year ban" },
        { topic: "cars", role: "success", angle: "New Zealand's tradable quotas: a catch cap with ownership; most assessed stocks above limits" },
        { topic: "cars", role: "limit", angle: "Quotas concentrated ownership and may encourage dumping and misreporting; many stocks unassessed" }
      ],
      resources: [
        { type: "video", title: "The Tragedy of the Commons", url: "https://www.youtube.com/watch?v=bs2P0wRod8U",
          note: "Marginal Revolution University, 11 min. Start here: why open fisheries get overfished and how tradable quotas (ITQs) give fishers a reason to conserve" },
        { type: "video", title: "How N.L. lost much more than a fishing industry: Reflecting on the cod moratorium, 30 years later", url: "https://www.youtube.com/watch?v=M9VYRnB7mdg",
          note: "CBC News NL, 4 min. The human cost of the 1992 cod collapse, told by people who lived through it" },
        { type: "article", title: "New Zealand Fishery Catch Estimated at 2.7 times More Than Reported", url: "https://ecomagazine.com/news/policy/new-zealand-fishery-catch-estimated-at-2-7-times-more-than-reported/",
          note: "Environmental Coastal and Offshore (ECO) magazine, May 2016, short read. The other side: the study arguing New Zealand's quota system encourages dumping and misreporting" },
        { type: "data", title: "How we assess fish stocks", url: "https://www.mpi.govt.nz/fishing-aquaculture/fisheries-management/fish-stock-status/",
          note: "Fisheries New Zealand (Ministry for Primary Industries). Official yearly stock status: share of assessed stocks above and below the limits" }
      ],
      check: {
        q: "Using a real-world example, evaluate the use of tradable quotas to prevent the overuse of common access resources. [15]",
        a: "Fish in open seas are rivalrous and non-excludable, so each fisher overfishes, as when Canada's northern cod collapsed and a 1992 ban left about 30,000 people out of work. New Zealand's 1986 quota system caps the total catch and gives owners a tradable, lasting share, so they gain from conserving the stock, and in 2025 about 87% of stocks with a known status were above the overfished limit. But quotas only work if the cap is set well and catches are monitored: ownership has concentrated in a few large firms, many stocks are unassessed, and a 2016 study (disputed by the government) suggested heavy dumping and misreporting."
      }
    },
    {
      id: "fed-2008-qe", tier: "supporting", level: "both", verified: true,
      title: "US Federal Reserve after 2008: zero rates and quantitative easing",
      place: "United States", period: "2008 to 2015",
      what: [
        "After the 2008 financial crisis the Federal Reserve cut its policy rate to a range of 0 to 0.25% in December 2008",
        "With rates unable to fall further, it bought trillions of dollars of government bonds and mortgage-backed securities (quantitative easing, QE) in three main rounds",
        "Consumer prices fell for several months in 2009, but the US avoided lasting deflation",
        "Unemployment peaked at 10% in October 2009 and fell slowly; rates stayed near zero until December 2015",
        "Critics argue QE pushed up share and house prices, which mostly benefit wealthier households"
      ],
      data: [
        { t: "On 16 December 2008 the Federal Reserve set a target range for the federal funds rate of 0 to 0.25%. It first raised it, to 0.25 to 0.5%, on 16 December 2015",
          src: "Federal Reserve Board, FOMC statements, 16 December 2008 and 16 December 2015", url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20081216b.htm" },
        { t: "QE came in rounds. In November 2008 the Fed announced purchases of up to $500 billion of mortgage-backed securities, raised to $1.25 trillion in March 2009 alongside $300 billion of Treasury bonds. A further $600 billion of Treasury bonds followed in November 2010. From September 2012 it bought $40 billion a month of mortgage-backed securities, and from December 2012 another $45 billion a month of Treasury bonds, $85 billion a month in all. Purchases ended in October 2014",
          src: "Federal Reserve Board, press release 25 November 2008; FOMC statements, 18 March 2009, 3 November 2010, 13 September 2012, 12 December 2012 and 29 October 2014", url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20101103a.htm" },
        /* Last weekly value of each quarter: $892.7 billion (end June 2008), $4,497.7 billion (end December 2014). Part of the early jump (to $2.2 trillion by end 2008) was emergency lending, not QE */
        { t: "The Federal Reserve's total assets grew from about $0.9 trillion in June 2008 to about $4.5 trillion at the end of 2014",
          src: "Federal Reserve Board, H.4.1 Factors Affecting Reserve Balances, total assets (WALCL, via FRED)", url: "https://fred.stlouisfed.org/series/WALCL" },
        /* Return above zero: CPIAUCSL November 2009 (217.234) against November 2008 (213.153), about +1.9%; October 2009 was about -0.2% */
        { t: "Consumer prices fell 2.1% in the 12 months to July 2009, as energy prices fell 28.1% from their July 2008 peak. Prices excluding food and energy still rose 1.5%. The 12 month rate was back above zero by November 2009",
          src: "US Bureau of Labor Statistics, Consumer Price Index news release, July 2009 (CPI-U, not seasonally adjusted); return above zero from CPI-U seasonally adjusted (CPIAUCSL, via FRED)", url: "https://stats.bls.gov/news.release/archives/cpi_08142009.htm" },
        { t: "Unemployment peaked at 10.0% in October 2009, was still 9.0% or above throughout 2010 and most of 2011, and fell to 5.0% by December 2015",
          src: "US Bureau of Labor Statistics, unemployment rate, seasonally adjusted (LNS14000000, via FRED UNRATE)", url: "https://fred.stlouisfed.org/series/UNRATE" },
        { t: "New York Fed economists found the purchases led to meaningful and long-lasting falls in longer-term interest rates, including on bonds the Fed did not buy",
          src: "Gagnon, Raskin, Remache and Sack, Large-Scale Asset Purchases by the Federal Reserve: Did They Work?, Federal Reserve Bank of New York Staff Report 441, March 2010", url: "https://www.newyorkfed.org/research/staff_reports/sr441.html" },
        { t: "A New York Fed model study of 2009 to 2015 found QE and forward guidance gave gains to households across the wealth distribution: the poorest gained mainly through lower unemployment, while higher profits and share prices benefited the richest most",
          src: "Donggyu Lee, Quantitative Easing and Inequality, Federal Reserve Bank of New York Staff Report 1108", url: "https://www.newyorkfed.org/research/staff_reports/sr1108" }
      ],
      serves: [
        { topic: "monetary-deflation", role: "success", angle: "Zero rates and QE lowered long-term interest rates; prices fell only briefly in 2009 and lasting deflation was avoided" },
        { topic: "monetary-deflation", role: "limit", angle: "Recovery was slow: unemployment stayed above 9% into late 2011, rates sat at zero for seven years and inflation ran below the 2% target" },
        { topic: "inequality", role: "limit", angle: "QE works partly by raising share and house prices, which mostly benefit wealthier households; researchers disagree on the overall effect" }
      ],
      resources: [
        { type: "video", title: "How the Federal Reserve Works: After the Great Recession", url: "https://www.youtube.com/watch?v=dTivWJvGYtI",
          note: "Marginal Revolution University, 7 min, 2018. Start here: what QE and the Fed's other new tools after 2008 were and how they work" },
        { type: "video", title: "Kevin Warsh, Don Kohn on quantitative easing and inequality", url: "https://www.youtube.com/watch?v=AggsvII90eQ",
          note: "Brookings Institution, 3 min, 2015. Two former Fed officials disagree on whether QE widened inequality" },
        { type: "article", title: "Monetary policy and inequality", url: "https://www.brookings.edu/articles/monetary-policy-and-inequality/",
          note: "Brookings, Ben Bernanke, June 2015, 8 min read. The Fed chair who ran QE sets out the inequality critique and answers it: use it to weigh both sides" },
        { type: "data", title: "Assets: Total Assets: Total Assets (Less Eliminations from Consolidation): Wednesday Level (WALCL)", url: "https://fred.stlouisfed.org/series/WALCL",
          note: "FRED (St. Louis Fed), Federal Reserve H.4.1 data. Interactive chart: see the balance sheet jump in 2008 and climb through each QE round" }
      ],
      check: {
        q: "Using a real-world example, evaluate the effectiveness of monetary policy in preventing deflation during a recession.",
        a: "After 2008 the Federal Reserve cut rates to 0 to 0.25% and used QE, growing its balance sheet from about $0.9 trillion to $4.5 trillion, which lowered long-term interest rates. Prices fell only briefly in 2009 and the US avoided lasting deflation, unlike Japan. However, recovery was slow, with unemployment above 9% into late 2011 and inflation below target for years, and higher asset prices may have benefited wealthier households most."
      }
    },
    {
      id: "nz-supermarkets", tier: "supporting", level: "HL", verified: true,
      title: "New Zealand supermarkets: a duopoly",
      place: "New Zealand", period: "2020 to today",
      what: [
        "Two firms, Woolworths NZ and Foodstuffs (Pak'nSave, New World, Four Square), sell most of the country's groceries",
        "In 2022 the Commerce Commission found competition was not working well: profits looked high and rivals struggled to find sites and wholesale supply",
        "The government banned restrictive land covenants, passed the Grocery Industry Competition Act 2023, appointed a Grocery Commissioner and made big stores show unit prices",
        "By 2026 the big two still had over 80% of the market, no big new chain had arrived, and splitting Foodstuffs became an election promise"
      ],
      data: [
        { t: "The Commerce Commission's 2022 market study found that most yearly estimates of the two major retailers' combined share of grocery sales were between 80% and 90%",
          src: "MBIE, Regulatory Impact Statement on the Commerce Commission's grocery market study recommendations, May 2022, para 40 (reporting the Commission's final report of 8 March 2022)", url: "https://www.regulation.govt.nz/assets/RIS-Documents/ria-mbie-grcc-may22.pdf" },
        /* Per day figure: $365m / 365 days = $1.0m; $430m / 365 = $1.18m */
        { t: "From 2015 to 2019 the three major grocery retailers earned returns on capital of about 12.7% to 13.1% a year, against a normal return of about 5.5%. With normal returns, their profits would have been $365 million to $430 million a year lower (roughly $1 million a day)",
          src: "MBIE, Regulatory Impact Statement, May 2022, paras 19 and 21 (Commerce Commission estimates of return on average capital employed and WACC)", url: "https://www.regulation.govt.nz/assets/RIS-Documents/ria-mbie-grcc-may22.pdf" },
        { t: "The Commission found about 90 restrictive land covenants and over 100 lease exclusivity covenants that kept rival supermarkets off sites. A law in force from 30 June 2022 treats such covenants held by the big retailers as anti-competitive, and by August 2023 93 land and 26 lease covenants had been removed",
          src: "MBIE, Regulatory Impact Statement, May 2022, para 79; Commerce (Grocery Sector Covenants) Amendment Act 2022, s 28A; Commerce Commission, Annual Grocery Report 2024, Executive Summary, 4 September 2024", url: "https://legislation.govt.nz/act/public/2022/35/en/latest/" },
        { t: "The Grocery Industry Competition Act 2023 (assent 26 June 2023) aims to promote competition 'for the long-term benefit of consumers'. Pierre van Heerden became the first Grocery Commissioner on 13 July 2023, and stores of 1,000 square metres or more had to show unit prices from 31 August 2024",
          src: "Grocery Industry Competition Act 2023, s 3; Commerce Commission, Grocery regulation page; Consumer Information Standards (Unit Pricing for Grocery Products) Regulations 2023", url: "https://legislation.govt.nz/act/public/2023/31/en/latest/" },
        { t: "Food prices were 12.5% higher in April 2023 than a year earlier",
          src: "Stats NZ, Food price index, April 2023 (annual change)", url: "https://www.stats.govt.nz/news/annual-food-prices-increase-12-5-percent/" },
        { t: "In October 2024 the Commerce Commission refused to let Foodstuffs North Island and Foodstuffs South Island merge, as it could not rule out a substantial lessening of competition",
          src: "Commerce Commission, media release, 1 October 2024", url: "https://www.comcom.govt.nz/news-and-media/news-and-events/2024/commerce-commission-declines-clearance-for-the-proposed-foodstuffs-merger/" },
        { t: "On 15 December 2026 the High Court found errors in the Commission's decision and sent the application back to it to reconsider. The court did not approve the merger",
          src: "High Court of New Zealand, Foodstuffs North Island Ltd v Commerce Commission [2026] NZHC 3938, judgment 15 December 2026 (released for publication 18 December 2026)", url: "https://courtsofnz.govt.nz/assets/cases/2026/2026-NZHC-3938.pdf" },
        { t: "In 2025 the major retailers still had 82% of grocery sales and the national HHI was 3,585. The Commission said competition 'remains weak, with only very early signs of potential change'",
          src: "Commerce Commission, Annual Grocery Report 2025, 2 June 2026 (HHI = Herfindahl-Hirschman Index of market concentration)", url: "https://www.comcom.govt.nz/assets/Uploads/Annual-Grocery-Report-2025-2-June-2026.pdf" }
      ],
      serves: [
        { topic: "market-power", role: "success", angle: "Regulators can chip away at barriers: covenant ban, supply code, unit pricing and a blocked merger" },
        { topic: "market-power", role: "limit", angle: "Duopoly with high barriers (land, wholesale supply) keeps abnormal profit; reforms slow to bite" },
        { topic: "market-power", role: "alt", angle: "Break up Foodstuffs? Possible lower prices against lost economies of scale" }
      ],
      resources: [
        { type: "video", title: "The Commerce Commission releases long-awaited report addressing supermarket 'duopoly' | Newshub", url: "https://www.youtube.com/watch?v=ZCQC5R3kWzI",
          note: "Newshub, 4 min. Start here: what the 2022 market study found and recommended" },
        { type: "video", title: "Supermarket boss hits back at 'populist' grocery break-up policies", url: "https://www.youtube.com/watch?v=PMqrrSPzMXw",
          note: "TVNZ Q+A with Jack Tame, 15 min, October 2026. The other side: a supermarket boss argues against breaking up the big chains" },
        { type: "article", title: "Why New Zealand can't get a third supermarket chain", url: "https://thespinoff.co.nz/politics/28-04-2026/why-new-zealand-cant-get-a-third-supermarket-chain",
          note: "The Spinoff (Joel MacManus), 28 April 2026, about 5 min read. Why no big rival has entered: land and zoning as a barrier to entry, and why a break up may cost more than it saves" },
        { type: "data", title: "ComCom releases state of grocery competition report", url: "https://www.comcom.govt.nz/news-and-media/news-and-events/2026/comcom-releases-state-of-grocery-competition-report/",
          note: "Commerce Commission, 2 June 2026. The Grocery Commissioner's yearly check on market share, margins and new entry, with a link to the full Annual Grocery Report 2025" }
      ],
      check: {
        q: "Using the example of New Zealand supermarkets, explain why abnormal profits in an oligopoly may not be competed away in the long run.",
        a: "Two firms hold over 80% of the market, and the Commerce Commission estimated returns of about 13% against a normal 5.5%. High barriers to entry, such as a shortage of sites (made worse by restrictive land covenants) and difficulty getting wholesale supply, stop new firms entering. So the abnormal profit is not competed away, which is why the government has tried to lower barriers and is debating breaking up Foodstuffs."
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
