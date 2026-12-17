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
        { t: "From January 2016 the Bank of Japan charged minus 0.1% on part of the money banks hold at the central bank. It ended this in March 2024, guiding the overnight rate to 0 to 0.1% from 21 March 2024",
          src: "Bank of Japan, Statement on Monetary Policy, 19 March 2024; Bank of Japan, reference page on QQE with a negative interest rate", url: "https://www.boj.or.jp/en/mopo/mpmdeci/state_2024/k240319a.htm" },
        /* Counted calendar years with a negative value, 1995 to 2021: 1995, 1999 to 2003, 2005, 2009 to 2012, 2016, 2020, 2021. 2004 was -0.01%, treated as flat */
        { t: "Consumer prices fell in 14 of the 27 years from 1995 to 2021 and were flat in another (2004). Inflation then reached 2.5% in 2022 and 3.3% in 2023",
          src: "World Bank, Inflation, consumer prices (annual %), FP.CPI.TOTL.ZG", url: "https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=JP" },
        /* Simple means of calendar-year figures: 1980 to 1990 = 4.38%; 1992 to 2019 = 0.86% */
        { t: "Real GDP growth averaged about 4.4% a year from 1980 to 1990, but only about 0.9% a year from 1992 to 2019",
          src: "World Bank, GDP growth (annual %), NY.GDP.MKTP.KD.ZG", url: "https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG?locations=JP" },
        { t: "General government gross debt rose from about 55% of GDP in 1990 to a peak of about 229% in 2020. It was about 214% in 2024",
          src: "IMF, World Economic Outlook, General government gross debt (% of GDP), GGXWDG_NGDP", url: "https://www.imf.org/external/datamapper/GGXWDG_NGDP@WEO/JPN" },
        /* Daily series checked: 161.73 on 2024-07-10; the last value at or above 160 before 2024 was 161.45 on 1986-12-24 */
        { t: "The yen fell to 161.73 per US dollar on 10 July 2024, its weakest level since December 1986",
          src: "Federal Reserve Board, H.10 noon buying rates, Japanese yen to one US dollar (FRED series DEXJPUS)", url: "https://fred.stlouisfed.org/series/DEXJPUS" },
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
          src: "Bank of England, daily spot exchange rate US$ into sterling (XUDLUSS, 4pm London); intraday low from Reuters via RNZ, 26 Sept 2022", url: "https://www.bankofengland.co.uk/boeapps/database/fromshowcolumns.asp?Travel=NIxAZxSUx&FromSeries=1&ToSeries=50&DAT=RNG&FD=19&FM=Sep&FY=2022&TD=30&TM=Sep&TY=2022&FNY=Y&CSVF=TT&html.x=66&html.y=26&SeriesCodes=XUDLUSS&UsingCodes=Y&Filter=N&title=XUDLUSS&VPD=Y" },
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
        { t: "SkillsFuture Credit was launched in 2015: every Singapore citizen aged 25 and over gets an opening credit of S$500 to spend on approved training courses",
          src: "Gov.sg / SkillsFuture Singapore, What is SkillsFuture Credit (SFC)?", url: "https://ask.gov.sg/skillsfuture/questions/cluhzew8f0047s7ne3vswm9p7" },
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
      what: [
        "Export-led growth built on ready-made garments",
        "Rana Plaza collapse in 2013 exposed safety and labour standards problems",
        "Garment minimum wage raised in 2023 after strikes and protests",
        "Grameen Bank pioneered microfinance for poor borrowers, many of them women"
      ],
      data: [
        { t: "Ready-made garments earned about 84.6% of Bangladesh's goods export earnings in the 2022 to 2023 financial year ($47.0 billion of $55.6 billion). The share was between 81% and 85% in every year from 2017 to 2018 onwards",
          src: "Bangladesh Bank, Quarterly Review on RMG, January to March FY24, Annexure 1 (data from Export Promotion Bureau)", url: "https://www.bb.org.bd/pub/quaterly/rmg/rmg%20january-march%20fy24.pdf" },
        { t: "The Rana Plaza building collapse on 24 April 2013 killed more than 1,100 people and injured more than 2,500",
          src: "ILO, Rana Plaza: Never again", url: "https://www.ilo.org/resource/rana-plaza-never-again-0" },
        /* Rise = 12,500 / 8,000 - 1 = 56% */
        { t: "The entry-level minimum wage for garment workers rose from 8,000 taka a month (set in 2018) to 12,500 taka a month from 1 December 2023, a rise of about 56%.",
          src: "Ministry of Labour and Employment gazette, 2023, as reported by The Financial Express (Dhaka), 20 December 2023; WageIndicator", url: "https://thefinancialexpress.com.bd/economy/minimum-wage-for-workers-gazetted" },
        { t: "Muhammad Yunus and Grameen Bank jointly won the Nobel Peace Prize in 2006 \"for their efforts to create economic and social development from below\"",
          src: "Nobel Prize, The Nobel Peace Prize 2006, summary", url: "https://www.nobelprize.org/prizes/peace/2006/summary/" },
        { t: "The share of people living on less than $3.00 a day (2021 PPP) fell from 51.2% in 1991 to 19.5% in 2016 and 5.9% in 2022",
          src: "World Bank, Poverty headcount ratio at $3.00 a day (2021 PPP) (% of population), SI.POV.DDAY", url: "https://data.worldbank.org/indicator/SI.POV.DDAY?locations=BD" },
        /* Simple means of the World Bank calendar-year figures, 1990 to 1999 and 2010 to 2019 */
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
