# How the Phu My Hung tide was made

- Observations: `obs.txt`, 31 days of measured highs and lows (date, then Vung Tau, Phu An, Nha Be; two highs and two lows as "metres hour.minute") from the Southern Regional Hydrometeorological Centre daily bulletin "Ban tin du bao dac trung thuy trieu 5 ngay", 16 Sep to 27 Dec 2026: https://sonnmt.hochiminhcity.gov.vn/kttv/BanTin/TinTuc (search THUY TRIEU 5 NGAY, with accents). `off.txt` holds the official forecasts for the same days.
- Starting point: Vung Tau tidal constants, 2010 to 2018, from Nguyen Van Hong et al., Journal of Climate Change Science 19 (2021), table 3.
- `fit.py` learns how each main part of the Vung Tau tide is delayed and resized at each gauge, plus six shallow-water parts. `final.py` tests it, averages the two gauges (Phu My Hung is between them) and prints the constants that go in `../tide.js`.
- Tested on days left out: half of times within about 25 minutes, 9 in 10 within an hour, heights about 15 to 20 cm. The official 1 to 4 day forecast was 30 to 60 minutes typical on the same data (it is rounded to the half hour).
- Weak spots: no data from January to mid September, gauge times are rounded to 30 or 60 minutes, no gauge in Phu My Hung itself.
- To improve it: add days to `obs.txt` (or readings from Sam's window), run `python3 final.py`, paste the new mean and list into `../tide.js`, update the test values, bump `?v=`.
