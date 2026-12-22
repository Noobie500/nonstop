"""Home country of each airline, from the Flyt Wingsuit airline database (ODbL).

https://github.com/leonardomoreira/flyt-wingsuit: compiled from Wikidata, Wikipedia and others, with
an active/defunct status per airline. Airline codes are reused when an airline closes, so a code alone
is not proof. A country is only used when all three agree, and is otherwise left blank:
  - the code belongs to an airline that is still active,
  - its name matches the name in the route data,
  - the airline has at least one route to or from that country.
scripts/airline_country_fixes.json holds the few hand-checked exceptions (they must pass the route check too).

build_data.py uses this every week. To refresh only the countries in an existing network.json:
  python3 scripts/airline_countries.py <airline_routes.json> <airlines.csv> public/data/network.json
"""
import csv, difflib, json, os, re, sys, unicodedata
from collections import Counter, defaultdict

FIXES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "airline_country_fixes.json")
GENERIC = {"airlines", "airline", "airways", "air", "lines", "international", "the", "aviation", "limited", "ltd",
           "linhas", "lineas", "aereas"}

# One everyday name per country (the source mixes "USA"/"United States", official long forms, etc.)
COUNTRY = {
    "USA": "United States", "Macau SAR": "Macau", "Macao": "Macau", "Hong Kong SAR": "Hong Kong",
    "Lao People's Democratic Republic": "Laos", "Democratic People's Republic of Korea": "North Korea",
    "Republic of Korea": "South Korea", "Republic of Moldova": "Moldova", "Republic of Serbia": "Serbia",
    "Republic of Yemen": "Yemen", "Syrian Arab Republic": "Syria", "Viet Nam": "Vietnam",
    "The Democratic Republic of The Congo": "DR Congo", "Congo": "Republic of the Congo",
    "United Republic of Tanzania": "Tanzania", "Brunei Darussalam": "Brunei", "East Timor": "Timor-Leste",
    "Svalbard & Jan Mayen Island": "Svalbard", "Wallis and Futuna Islands": "Wallis and Futuna",
    "Cote d'Ivoire": "Côte d'Ivoire", "Reunion": "Réunion", "Aland": "Åland", "Saint Barthelemy": "Saint Barthélemy",
    "Turkiye": "Türkiye", "St. Helena": "Saint Helena", "St. Pierre and Miquelon": "Saint Pierre and Miquelon",
    "St. Kitts and Nevis": "Saint Kitts and Nevis", "Czech Republic": "Czechia",
}


def country(airport):
    return COUNTRY.get(airport.get("country") or "", airport.get("country") or "")


def names_by_code(airports):
    """ISO code -> country name; the most common one, as the source gives a few airports the wrong country."""
    seen = defaultdict(Counter)
    for a in airports:
        if a.get("country_code"):
            seen[a["country_code"]][country(a)] += 1
    return {code: n.most_common(1)[0][0] for code, n in seen.items()}


def words(name):
    s = unicodedata.normalize("NFKD", name.replace("ø", "o")).encode("ascii", "ignore").decode().lower()
    all_ = re.sub(r"[^a-z0-9]+", " ", s).split()
    return "".join(w for w in all_ if w not in GENERIC) or "".join(all_)


def same_name(a, b):
    a, b = words(a), words(b)
    if min(len(a), len(b)) >= 4 and (a in b or b in a):
        return True
    return a == b or difflib.SequenceMatcher(None, a, b).ratio() >= 0.8


def airline_countries(csv_path, names, touched, country_of_code):
    """names: IATA -> airline name; touched: IATA -> set of country names on its routes;
    country_of_code: ISO code -> country name used on the site. Returns IATA -> country name or ""."""
    db = defaultdict(list)
    for r in csv.DictReader(open(csv_path, encoding="utf-8-sig")):
        if r["iata"] and r["country_code"] and r["status"] == "active":
            db[r["iata"]].append((r["name"], r["country_code"]))
    fixes = json.load(open(FIXES, encoding="utf-8"))
    out = {}
    for code, name in names.items():
        fix = fixes.get(code)
        found = {fix[1]} if fix and fix[0] == name else {c for n, c in db[code] if same_name(name, n)}
        found = {country_of_code.get(c) for c in found} & touched[code]
        out[code] = found.pop() if len(found) == 1 else ""
    return out


def main():
    routes_path, csv_path, net_path = sys.argv[1:4]
    src = json.load(open(routes_path, encoding="utf-8"))
    net = json.load(open(net_path, encoding="utf-8"))
    airports, airlines = net["airports"], net["airlines"]
    touched = defaultdict(set)
    for s, dests in enumerate(net["routes"]):
        for d, _, *als in dests:
            for a in als:
                touched[airlines[a][1]] |= {airports[s][3], airports[d][3]}
    found = airline_countries(csv_path, {a[1]: a[0] for a in airlines}, touched,
                              names_by_code(src.values()))
    for a in airlines:
        a[2] = found[a[1]]
    json.dump(net, open(net_path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"airline countries: {sum(bool(a[2]) for a in airlines)} of {len(airlines)} known, the rest left blank")


if __name__ == "__main__":
    main()
