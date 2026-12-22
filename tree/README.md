# Family tree viewer (stage 2)
Static, read-only. Data comes from data/tree.json, which is generated from the SQLite master
(see ~/tools/family-tree/scripts/export_site_json.py). Do not edit tree.json by hand.
To view locally: `cd tree && python3 -m http.server 8000`, then open http://localhost:8000

## museum/ (sample)
One sample room of a possible family museum, "Trouble with the law", at /tree/museum/. Not linked from the
tree's menu while Sam is choosing a format. Plain HTML, no build step; it doesn't read the JSON, so update it by hand
if the research changes. To restyle it, change the variables at the top of museum/museum.css.
All the wording is AI generated and labelled so on the page.
