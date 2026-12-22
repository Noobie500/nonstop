"""Current name, home country and call signs of each airline, from the Flyt Wingsuit airline database (ODbL).

https://github.com/leonardomoreira/flyt-wingsuit: compiled from Wikidata, Wikipedia and others, with
an active/defunct status per airline. Airline codes are reused when an airline closes, and the route
data often still shows the previous owner's name, so neither source is trusted alone. For each code:
  1. scripts/airline_fixes.json (hand-checked) wins, as long as the route data still has the name it was checked for.
  2. An active airline has the code and the same name, and flies to its home country: the name is right.
  3. Otherwise, exactly one active airline has the code and at least half of the code's routes touch its
     home country: the code has a new owner, so that airline's name is shown instead.
  4. Otherwise the route data's name is kept.
A home country is only shown when the airline flies to or from it, and is blank in case 4.

build_data.py uses this every week.
"""
import csv, difflib, json, os, re, sys, unicodedata
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
FIXES = os.path.join(HERE, "airline_fixes.json")
CALLSIGNS = os.path.join(HERE, "airline_icao_extra.json")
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


def load_database(path):
    """The airlines that are still flying."""
    rows = [r for r in csv.DictReader(open(path, encoding="utf-8-sig")) if r["status"] == "active"]
    if len(rows) < 500:  # normally over 1,000: a cut-off or changed file must not reach the site
        sys.exit(f"airline database looks broken: only {len(rows)} active airlines in {path}")
    return rows


def names_and_countries(db, names, touched, n_routes, country_of_code):
    """names: IATA -> name in the route data; touched: IATA -> Counter of routes per country name;
    n_routes: IATA -> number of routes; country_of_code: ISO code -> country name used on the site.
    Returns IATA -> (name to show, country name or "")."""
    by_code = defaultdict(list)
    for r in db:
        if r["iata"] and r["country_code"]:
            by_code[r["iata"]].append((r["name"], country_of_code.get(r["country_code"])))
    fixes = json.load(open(FIXES, encoding="utf-8"))
    out = {}
    for code, name in names.items():
        fix = fixes.get(code)
        if fix and fix[0] == name:
            home = country_of_code.get(fix[2])
            out[code] = (fix[1], home if home in touched[code] else "")
            continue
        homes = {c for n, c in by_code[code] if c in touched[code] and same_name(name, n)}
        if homes:
            out[code] = (name, homes.pop() if len(homes) == 1 else "")
            continue
        owners = [(n, c) for n, c in by_code[code] if touched[code][c] >= n_routes[code] / 2]
        out[code] = owners[0] if len(owners) == 1 else (name, "")
    return out


def callsign_codes(db):
    """Call-sign prefix (ICAO code) -> IATA codes its flights may be listed under.
    Also returns the prefixes that unrelated airlines share, where the first code is not the operator."""
    out = defaultdict(list)
    passenger = {r["icao"] for r in db if "cargo" not in r["name"].lower()}
    for r in db:
        if "cargo" in r["name"].lower() and r["icao"] not in passenger:
            continue  # e.g. Lufthansa Cargo flies as GEC but shares Lufthansa's LH code
        if len(r["icao"]) == 3 and r["iata"] and r["iata"] not in out[r["icao"]]:
            out[r["icao"]].append(r["iata"])
    extra = {k: v for k, v in json.load(open(CALLSIGNS, encoding="utf-8")).items() if not k.startswith("_")}
    shared = {k for k, v in out.items() if len(v) > 1 and k not in extra}
    return {**out, **extra}, shared
