# Family tree viewer (stage 2)
Static, read-only. Data comes from data/tree.json, which is generated from the SQLite master
(see ~/tools/family-tree/scripts/export_site_json.py). Do not edit tree.json by hand.
To view locally: `cd tree && python3 -m http.server 8000`, then open http://localhost:8000

## museum/
The family museum at /tree/museum/: index.html is the entrance, then one page per room (law, vanished, faith,
crossing, land). Not linked from the tree's menu while Sam is choosing a format. Plain HTML, no build step; it doesn't
read the JSON, so update it by hand if the research changes. A new room or story also needs adding to the entrance, and
a new room to the nav.legend and "Next room" links on every page. To restyle it, change the variables at the top of
museum/museum.css, and raise the ?v= number on the stylesheet link in every page so browsers fetch it. All the wording is AI generated and labelled so on every page. Footnotes are plain HTML numbered
down each page (style and pattern in css/notes.css, shared with rivers/); give every new claim one.
