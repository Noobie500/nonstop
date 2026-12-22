"""Build the site's data from three sources.

  1. Routes + scheduled flight times: Jonty/airline-route-data (weekly, from FlightsFrom.com).
     Operating carriers only, so no codeshares.
  2. Flights actually seen (flight numbers, aircraft, takeoff times): adsb.lol ADS-B history
     (ODbL), pre-processed per day by scripts/observed.py into <observed_dir>/*.json.
  3. Current name, home country and call signs of each airline: Flyt Wingsuit airline database
     (see scripts/airlines.py).
  (Routes not seen in tracking are marked as such.)

Usage:
  python3 scripts/build_data.py <airline_routes.json> <observed_dir> <airlines.csv> <out_dir>

Writes:
  out/network.json        airports, airlines and the route list (loaded on page start)
  out/detail/<IATA>.json  per-origin flight details (loaded when a popup opens)
"""
import glob, json, os, re, statistics, sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)  # the weekly job runs python3 -I, which leaves this out
from airlines import callsign_codes, country, load_database, names_and_countries, names_by_code

routes_path, obs_dir, airlines_csv, out = sys.argv[1:5]
airline_db = load_database(airlines_csv)

# ---------- 1. routes ----------
R = json.load(open(routes_path, encoding="utf-8"))
ap_ok = {k: a for k, a in R.items() if a.get("latitude") and a.get("longitude") and a.get("iata")}

def gc_km(a, b):
    import math
    la1, lo1, la2, lo2 = map(math.radians, (float(a["latitude"]), float(a["longitude"]), float(b["latitude"]), float(b["longitude"])))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371 * math.asin(min(1, math.sqrt(h)))

# Cleaned routes: (src, dst) -> {"min": scheduled minutes or 0 if unknown, "als": set of airline IATA}
CR, clean_log = {}, Counter()
for s_, a_ in ap_ok.items():
    for r in a_.get("routes", []):
        d_ = r.get("iata")
        if d_ not in ap_ok or d_ == s_: continue
        als_ = {c["iata"] for c in r.get("carriers", []) if c.get("iata")}
        if not als_: clean_log["dropped: no airline listed"] += 1; continue
        e = CR.setdefault((s_, d_), {"min": 0, "als": set()})
        if e["als"]: clean_log["merged duplicate route entries"] += 1
        e["als"] |= als_
        m_ = int(r.get("min") or 0)
        if m_ and (not e["min"] or m_ < e["min"]): e["min"] = m_
# Hand-checked corrections (see scripts/route_fixes.json)
RF = json.load(open(os.path.join(HERE, "route_fixes.json"), encoding="utf-8"))
if datetime.now(timezone.utc).strftime("%Y-%m-%d") <= RF["valid_until"]:
    for al, a, b in RF["missing"]:
        for pair in ((a, b), (b, a)):
            if a not in ap_ok or b not in ap_ok: continue
            e = CR.setdefault(pair, {"min": 0, "als": set()})
            clean_log["hand-checked: airline added to a route"] += al not in e["als"]
            e["als"].add(al)
    for al, a, b in RF["ended"]:
        for pair in ((a, b), (b, a)):
            if al not in CR.get(pair, {"als": ()})["als"]: continue
            CR[pair]["als"].remove(al); clean_log["hand-checked: ended service removed"] += 1
            if not CR[pair]["als"]: del CR[pair]
else:
    print("route_fixes.json has expired and is ignored: its corrections need a new check")
speed = lambda k, m: k / (m / 60) if m else None
plausible = lambda k, m: bool(m) and m <= 120 + k / 2 and (k < 50 or (speed(k, m) <= 1000 and (speed(k, m) >= 100 or k < 300)))  # short hops are mostly taxiing
dropped_routes = []
for (s_, d_), e in list(CR.items()):
    k, m_ = gc_km(ap_ok[s_], ap_ok[d_]), e["min"]
    if not m_: continue
    v = speed(k, m_)
    if v > 1000 and k > 2500:
        # faster than any airliner over a long distance: the source points at the wrong airport
        dropped_routes.append((s_, d_, round(k), m_)); del CR[(s_, d_)]; clean_log["dropped: impossible (wrong airport code in source)"] += 1
for (s_, d_), e in CR.items():
    k, m_ = gc_km(ap_ok[s_], ap_ok[d_]), e["min"]
    if not m_ or plausible(k, m_): continue
    back = CR.get((d_, s_))
    e["fix"] = back["min"] if back and plausible(k, back["min"]) else 0  # 0 = show an estimate instead
    clean_log["fixed: impossible flight time"] += 1
for e in CR.values():
    if "fix" in e: e["min"] = e.pop("fix")
for (s_, d_), e in CR.items():
    back = CR.get((d_, s_))
    if s_ < d_ and back and e["min"] and back["min"] and abs(e["min"] - back["min"]) > max(75, 0.45 * min(e["min"], back["min"])):
        # usually a time-zone slip in the source on one direction; the average cancels it out
        e["min"] = back["min"] = round((e["min"] + back["min"]) / 2 / 5) * 5
        clean_log["evened out: outbound/return times far apart"] += 1

# ---------- 2. observed flights ----------
def pretty_type(desc, code):
    if not desc: return code
    s = re.sub(r"\bA-(\d{3})", r"A\1", desc)
    cap = lambda w: "-".join(x.capitalize() if x.isalpha() and x.isupper() and len(x) > 3 else x for x in w.split("-"))
    s = " ".join(cap(w) for w in s.split())
    s = re.sub(r"^DE Havilland", "De Havilland", s)
    s = s.replace("Mcdonnell", "McDonnell").replace("McDonnell-Douglas", "McDonnell Douglas")
    s = s.replace("De Havilland Canada", "De Havilland")
    return s

# Aircraft that don't fly scheduled airline routes (training, private and business flying)
NOT_AIRLINE = re.compile(r"Piper|Cirrus|Diamond|Mooney|Robinson|Bell |Eurocopter|Helicopter|Agusta|Sikorsky|Learjet|Gulfstream|"
                         r"Falcon|Challenger|Global \d|BD-700|Hawker|Phenom|Praetor|Legacy|PC-24|Thrush|Cherokee|Sailplane|"
                         r"Bonanza|Baron|Beechjet|Premier|Honda|Hercules|C-130|Aztec|Navajo|Seminole|Tecnam|Cub|Citation|Beech 35|Beech 55|Beech 58", re.I)
CESSNA_OK = re.compile(r"Cessna (208|402|404|408)|Caravan|SkyCourier|Businessliner", re.I)
# Allowlist: makers/models that airlines actually fly (anything else, e.g. gliders or microlights, is ignored)
AIRLINER = re.compile(r"Airbus(?! Helicopters)|Boeing|Embraer|Bombardier|Canadair|ATR|Aerospatiale|De Havilland|DHC-|Dash|Saab|Fokker|"
                      r"McDonnell|Douglas|Comac|Sukhoi|Antonov|Ilyushin|Tupolev|Yakovlev|BAe|British Aerospace|Avro|Dornier|"
                      r"Fairchild|Let L|Xian|Harbin|Beech(craft)? 1900|King Air|Caravan|Cessna 4\d\d|SkyCourier|PC-12|"
                      r"Britten-Norman|Islander|Trislander|Twin Otter|Beaver|Jetstream|Metro|Swearingen|Convair|Mitsubishi|Tecnam P-?2012", re.I)
def airline_type(name):
    if re.search(r"\bCessna\b", name, re.I) and not CESSNA_OK.search(name): return False
    return bool(AIRLINER.search(name)) and not NOT_AIRLINE.search(name)
# rough maximum range (km) by aircraft group, used to catch mis-tagged aircraft
RANGES = [
    (r"PC-12|Caravan|Cessna 4\d\d|King Air|Beech (1900|200|300|99)|Twin Otter|DHC-6|Islander|BN-2|Let L-410|Metro|Jetstream|EMB.?1[12]0|Y12|Dornier 228|Saab 340|SF340", 1300),
    (r"ATR|Dash 8|DHC-8|Saab 2000|Dornier 328|Fokker 50|AN-24|AN-140|An-24|IL114|MA60|Xian", 2000),
    (r"CRJ|Regional Jet|ERJ-1[34]5|EMB-1[34]5|ERJ-1[79]0-[12]00|ERJ-170|Embraer 1[79]\d|Avro|RJ\d|BAe 146|Fokker (70|100)|Superjet|ARJ", 5000),
    (r"A220|ERJ-190-[34]00|E2", 7000),
    (r"A31[89]|A32[01]|737|717|MD-8|MD-9|DC-9|C-?919|757", 8800),
]
def max_range(name):
    for pat, r in RANGES:
        if re.search(pat, name, re.I): return r
    return 99999

obs_files = sorted(glob.glob(os.path.join(obs_dir, "*.json")))
type_desc = {}
# (dep, arr, airline IATA) -> callsign -> {"days": set, "times": [local minutes], "types": Counter}
seen = defaultdict(lambda: defaultdict(lambda: {"days": set(), "times": [], "types": Counter()}))
tzc = {}
def tz(iata):
    if iata not in tzc:
        name = (R.get(iata) or {}).get("timezone")
        try: tzc[iata] = ZoneInfo(name) if name else None
        except Exception: tzc[iata] = None
    return tzc[iata]

# callsign prefix -> IATA codes it may be listed under (operator first, then brands)
icao_map, shared = callsign_codes(airline_db)
carriers_of = {k: e["als"] for k, e in CR.items()}
label_iata = {}  # callsign -> IATA used for its flight-number label

def known_route(deps, arrs, cs):
    """(dep, arr, airlines this callsign may fly it for), or None if no known route fits.
    If nearby airports make it ambiguous (e.g. SYD vs WSI, both served by the airline), skip the flight."""
    cands = icao_map.get(cs[:3], ())
    hits = []
    for dep in deps:
        for arr in arrs:
            als = [a for a in cands if dep != arr and a in carriers_of.get((dep, arr), ())]
            if als: hits.append((dep, arr, als))
    return hits[0] if len(hits) == 1 else None

# Regional operators that fly for several big airlines (e.g. SkyWest) number their flights in blocks, one airline
# per block. The blocks are read from the routes that only one of those airlines serves, so they stay current.
MULTI_BRAND = {k for k, v in icao_map.items() if len(v) > 2 and k not in shared}
brand_refs = defaultdict(set)  # prefix -> {(flight number, airline, route)}
def brand_of(cs):
    """The airline a regional flight is flown for, going by the 9 nearest known flight numbers; None if unclear."""
    if not cs[3:].isdigit(): return None
    n = int(cs[3:])
    near = sorted((abs(m - n), al) for m, al, _ in brand_refs[cs[:3]] if abs(m - n) <= 60)[:9]
    if len(near) < 5: return None
    al, votes = Counter(al for _, al in near).most_common(1)[0]
    return al if votes >= 0.8 * len(near) else None
brand_cache = {}

def resolve(deps, arrs, cs):
    """Pick the (dep, arr, airline) that is a known route flown by an airline this callsign maps to."""
    hit = known_route(deps, arrs, cs)
    if not hit: return None
    dep, arr, als = hit
    al = als[0]
    if cs[:3] in MULTI_BRAND:
        if cs not in brand_cache: brand_cache[cs] = brand_of(cs)
        brand = brand_cache[cs]
        if brand not in als and (brand or len(als) > 1):
            brand_log["left out: unclear which airline" if not brand else "left out: number belongs to another airline"] += 1
            return None
        al = brand or al
    return dep, arr, al, al if cs[:3] in shared else icao_map[cs[:3]][0]
brand_log = Counter()

loaded = []
for f in obs_files:
    d = json.load(open(f))
    for k, v in d.get("types", {}).items(): type_desc.setdefault(k, v)
    loaded.append((os.path.basename(f)[:-5], d))

def all_legs():
    """Each day's legs, plus flights that crossed midnight UTC stitched from a day's tails to the next day's heads."""
    for i, (day, d) in enumerate(loaded):
        for dep, arr, cs, t, ts, reg in d["legs"]:
            yield day, dep, arr, cs, t, ts, reg
        if i + 1 < len(loaded):
            heads = {(h[0], h[1]): h[2] for h in loaded[i + 1][1].get("heads", [])}
            for hexid, cs, t, dep, ts, reg in d.get("tails", []):
                arr = heads.get((hexid, cs))
                if arr: yield day, dep, arr, cs, t, ts, reg

for _, deps, arrs, cs, *_ in all_legs():
    if cs[:3] in MULTI_BRAND and cs[3:].isdigit():
        hit = known_route(deps, arrs, cs)
        if hit and len(hit[2]) == 1: brand_refs[cs[:3]].add((int(cs[3:]), hit[2][0], hit[:2]))

# Cargo flights and wrong aircraft types (see scripts/aircraft_fixes.json)
FIX = json.load(open(os.path.join(HERE, "aircraft_fixes.json"), encoding="utf-8"))
def cargo_number(cs):
    return cs[3:].isdigit() and any(lo <= int(cs[3:]) <= hi for lo, hi in FIX["cargo_numbers"].get(cs[:3], ()))
def cargo_type(al, t, reg):
    """True if this plane is of a type that only carries cargo at this airline."""
    airlines = FIX["passenger_versions"].get(t)
    return airlines is not None and not (al in airlines and re.match(airlines[al], reg))
def wrong_type(al, t):
    return bool({al, "*"} & set(FIX["not_in_fleet"].get(t, ())))

n_legs = n_ok = 0
cargo_log = Counter()
cargo_seen = defaultdict(list)  # flights on cargo types, kept only if the flight also runs with a passenger plane
def add_flight(dep, arr, al, cs, day, ts, t):
    e = seen[(dep, arr, al)][cs]
    e["days"].add(day)
    z = tz(dep)
    if z:
        lt = datetime.fromtimestamp(ts, timezone.utc).astimezone(z)
        e["times"].append(lt.hour * 60 + lt.minute)
    e["types"][t] += 1

for day, deps, arrs, cs, t, ts, reg in all_legs():
    n_legs += 1
    hit = resolve(deps, arrs, cs)
    if not hit: continue
    dep, arr, al, primary = hit
    if cargo_number(cs): cargo_log["cargo flight number"] += 1; continue
    if wrong_type(al, t): cargo_log["type unknown: not in the airline's fleet"] += 1; t = ""
    n_ok += 1
    label_iata[cs] = primary
    if cargo_type(al, t, reg):
        cargo_seen[(dep, arr, al, cs)].append((day, ts)); continue
    add_flight(dep, arr, al, cs, day, ts, t)
# A passenger flight that now and then shows a cargo type is a passenger plane with an out-of-date type on record
for (dep, arr, al, cs), rows in cargo_seen.items():
    passenger = cs in seen.get((dep, arr, al), {})
    cargo_log["type unknown: cargo type on a passenger flight" if passenger else "cargo plane"] += len(rows)
    n_ok -= 0 if passenger else len(rows)
    for day, ts in rows if passenger else ():
        add_flight(dep, arr, al, cs, day, ts, "")
print("cargo and wrong types:", dict(cargo_log))
print("regional flights:", dict(brand_log))
print(f"observed: {n_legs} flights, {n_ok} matched to a known route and airline")

def typical_minute(ms):
    """Median takeoff time, handling flights that straddle midnight."""
    if not ms: return -1
    ref = statistics.median(ms)
    adj = [m + 1440 if m - ref < -720 else m - 1440 if m - ref > 720 else m for m in ms]
    return int(round(statistics.median(adj))) % 1440

def flight_label(cs):
    """'THA661' -> 'TG 661'. Alphanumeric radio call signs (e.g. 'AUA3A') aren't flight numbers, so they keep a '*'."""
    m = re.match(r"^[A-Z]{3}(\d+)$", cs)
    return f"{label_iata.get(cs, cs[:3])} {int(m.group(1))}" if m else cs + "*"

def good_types(e, k):
    """Aircraft types for one flight on a k-km route, dropping one-off mis-tags and aircraft that can't fly that far."""
    top = max((c for t, c in e["types"].items() if t), default=0)
    out_ = []
    for t, c in e["types"].most_common():
        if not t: continue
        name = pretty_type(type_desc.get(t), t)
        if not airline_type(name): stats_t["light/private aircraft"] += c; continue
        if k > max_range(name) * 1.1: stats_t["beyond range"] += c; continue
        if c < 2 and c < 0.25 * top: stats_t["one-off mis-tag"] += c; continue
        out_.append((t, name))
    return out_
stats_t = Counter()

# Airlines that fly (almost) only airliners. If the register says one of their flights was a light aircraft, the
# register is out of date: keep the flight, without a type. For other airlines it may be a private or training flight.
plane_kinds = defaultdict(Counter)
for (_, _, al), flights in seen.items():
    for e in flights.values():
        for t, c in e["types"].items():
            if t: plane_kinds[al][airline_type(pretty_type(type_desc.get(t), t))] += c
AIRLINERS_ONLY = {al for al, n in plane_kinds.items() if n[True] >= 0.9 * sum(n.values())}

# ---------- aircraft families for the filter (airliners only) ----------
FAMILY_CODES = [
    ("Airbus A380", "A388"), ("Airbus A350", "A359 A35K"), ("Airbus A340", "A342 A343 A345 A346"),
    ("Airbus A330neo", "A338 A339"), ("Airbus A330", "A332 A333"), ("Airbus A300/A310", "A306 A30B A310"),
    ("Airbus A320neo family", "A19N A20N A21N"), ("Airbus A320 family", "A318 A319 A320 A321"),
    ("Airbus A220", "BCS1 BCS3"),
    ("Boeing 747", "B742 B743 B744 B748"), ("Boeing 777X", "B778 B779"), ("Boeing 777", "B772 B77L B773 B77W"),
    ("Boeing 787 Dreamliner", "B788 B789 B78X"), ("Boeing 767", "B762 B763 B764"), ("Boeing 757", "B752 B753"),
    ("Boeing 737 MAX", "B37M B38M B39M B3XM"), ("Boeing 737 (NG & Classic)", "B732 B733 B734 B735 B736 B737 B738 B739"),
    ("Boeing 717", "B712"), ("McDonnell Douglas MD-11", "MD11"),
    ("McDonnell Douglas MD-80/90 & DC-9", "MD81 MD82 MD83 MD87 MD88 MD90 DC91 DC93 DC95"),
    ("Embraer E-Jet E2", "E290 E295"), ("Embraer E-Jet", "E170 E75L E75S E190 E195"),
    ("Embraer ERJ-135/145", "E135 E145 E45X"), ("Bombardier CRJ", "CRJ1 CRJ2 CRJ7 CRJ9 CRJX"),
    ("ATR 42/72", "AT43 AT44 AT45 AT46 AT72 AT73 AT75 AT76"), ("De Havilland Dash 8", "DH8A DH8B DH8C DH8D"),
    ("COMAC C919", "C919"), ("COMAC ARJ21", "AJ27"), ("Sukhoi Superjet 100", "SU95"),
    ("Fokker 50/70/100", "F50 F70 F100"), ("BAe 146 / Avro RJ", "B461 B462 B463 RJ70 RJ85 RJ1H"),
    ("Saab 340/2000", "SF34 SB20"), ("Dornier 328", "D328 J328"), ("De Havilland Twin Otter", "DHC6"),
]
FAMILY_OF = {c: name for name, codes in FAMILY_CODES for c in codes.split()}

# ---------- assemble ----------
used = sorted({s for s, _ in CR} | {d for _, d in CR})
idx = {a: i for i, a in enumerate(used)}
al_names = {}
for a in ap_ok.values():
    for r in a.get("routes", []):
        for c in r.get("carriers", []):
            if c.get("iata"): al_names.setdefault(c["iata"], c["name"])
al_names = {k: v for k, v in al_names.items() if any(k in e["als"] for e in CR.values())}
touched, n_routes = defaultdict(Counter), Counter()  # airline -> countries on its routes, number of routes
for (s, d), e in CR.items():
    for a in e["als"]:
        n_routes[a] += 1
        touched[a].update({country(ap_ok[s]), country(ap_ok[d])})
al_info = names_and_countries(airline_db, al_names, touched, n_routes, names_by_code(R.values()))
renamed = [f"{k} {al_names[k]} -> {al_info[k][0]}" for k in sorted(al_names) if al_info[k][0] != al_names[k]]
al_list = sorted(al_info, key=lambda k: al_info[k][0])
al_idx = {k: i for i, k in enumerate(al_list)}
type_names, type_idx = [], {}
def tix(name):
    if name not in type_idx:
        type_idx[name] = len(type_names); type_names.append(name)
    return type_idx[name]

routes = [[] for _ in used]
fam_pairs = defaultdict(set)  # family -> {(s, d, airline)}
details = defaultdict(dict)
stats = Counter()
for (s, d), ce in sorted(CR.items()):
        if d not in idx: continue
        als = sorted(ce["als"])
        k_route = gc_km(ap_ok[s], ap_ok[d])
        entry = [idx[d], ce["min"]] + [al_idx[a] for a in als]
        routes[idx[s]].append(entry)
        stats["routes"] += 1
        # details: per airline -> [source, flights or fallback]
        det = []
        any_obs = False
        for a in als:
            fl = seen.get((s, d, a))
            rows = []
            if fl:
                for cs, e in fl.items():
                    num = re.match(r"^[A-Z]{3}(\d+)$", cs)
                    if num and int(num.group(1)) >= 5000 and len(e["days"]) == 1:
                        stats_t["one-off charter/positioning flight"] += 1; continue  # not a bookable timetable flight
                    gt = good_types(e, k_route)
                    if not gt and not e["types"][""] and a not in AIRLINERS_ONLY: continue  # only light aircraft: not a real airline flight
                    rows.append([flight_label(cs), typical_minute(e["times"]), len(e["days"]), [tix(n) for _, n in gt[:3]]])
                    for t, _ in gt:
                        if t in FAMILY_OF: fam_pairs[FAMILY_OF[t]].add((idx[s], idx[d], al_idx[a]))
                if not rows:
                    fl = None
            if fl and rows:
                any_obs = True
                rows.sort(key=lambda x: (x[1] if x[1] >= 0 else 9999))
                det.append([al_idx[a], 1, rows[:14]])
                stats["airline_routes_observed"] += 1
            else:
                # not seen in tracking: say so
                det.append([al_idx[a], 0, []])
                stats["airline_routes_none"] += 1
        stats["routes_observed"] += any_obs
        details[s][d] = det

os.makedirs(os.path.join(out, "detail"), exist_ok=True)
for f in glob.glob(os.path.join(out, "detail", "*.json")): os.remove(f)
days = [os.path.basename(f)[:-5] for f in obs_files]
meta = {
    "built": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
    "observedDays": days,
}
json.dump({
    "meta": meta,
    "airports": [[a, ap_ok[a]["name"], ap_ok[a].get("city_name") or "", country(ap_ok[a]),
                  round(float(ap_ok[a]["latitude"]), 4), round(float(ap_ok[a]["longitude"]), 4)] for a in used],
    "airlines": [[al_info[k][0], k, al_info[k][1]] for k in al_list],
    "routes": routes,
}, open(os.path.join(out, "network.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
for s, det in details.items():
    json.dump(det,
              open(os.path.join(out, "detail", f"{s}.json"), "w", encoding="utf-8"), separators=(",", ":"))
# IATA -> time zone, so the site can show "departing now" in each airport's local time
json.dump({a: (R.get(a) or {}).get("timezone") for a in used if (R.get(a) or {}).get("timezone")},
          open(os.path.join(out, "tz.json"), "w", encoding="utf-8"), separators=(",", ":"))
json.dump(type_names, open(os.path.join(out, "types.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
fams = sorted(fam_pairs, key=lambda f: -len(fam_pairs[f]))
json.dump({
    "families": [[f, len({(x[0], x[1]) for x in fam_pairs[f]})] for f in fams],
    # flat [s, d, airline, s, d, airline, ...] per family
    "pairs": [[v for t in sorted(fam_pairs[f]) for v in t] for f in fams],
}, open(os.path.join(out, "aircraft.json"), "w", encoding="utf-8"), separators=(",", ":"))
print("route cleaning:", dict(clean_log))
print("  dropped (wrong airport in source):", dropped_routes)
print("aircraft observations removed:", dict(stats_t))
print("aircraft families:", ", ".join(f"{f} ({len(fam_pairs[f])})" for f in fams))
print(f"airline names corrected ({len(renamed)}):", "; ".join(renamed))
print(f"airline countries: {sum(bool(c) for _, c in al_info.values())} of {len(al_list)} known, the rest left blank")
print(f"{len(used)} airports, {len(al_list)} airlines, {stats['routes']} routes; "
      f"{stats['routes_observed']} routes with flights seen over {len(days)} day(s); airline-routes: "
      f"{stats['airline_routes_observed']} seen, {stats['airline_routes_none']} no aircraft data")
