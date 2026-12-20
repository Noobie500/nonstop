// Builds public/i18n.js from scripts/i18n.template.js.
// Fills in Polish country names (from Node's built-in country names, plus fixes for names the data spells
// differently) and Polish names for big cities. Run after the data changes:  node scripts/build_i18n.js
"use strict";
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "public/data/network.json"), "utf8"));

const en = new Intl.DisplayNames(["en"], { type: "region" });
const pl = new Intl.DisplayNames(["pl"], { type: "region" });
const byEnglish = new Map();
for (let i = 65; i < 91; i++) for (let j = 65; j < 91; j++) {
  const code = String.fromCharCode(i, j);
  try { const n = en.of(code); if (n && n !== code) byEnglish.set(n.toLowerCase(), code); } catch (e) { /* not a region */ }
}
// names in the data that differ from the standard English ones
const ALIAS = {
  "Antigua and Barbuda": "AG", "Bosnia and Herzegovina": "BA", "Côte d'Ivoire": "CI", "Ivory Coast": "CI", "DR Congo": "CD",
  "Congo (Kinshasa)": "CD", "Republic of the Congo": "CG", "Hong Kong": "HK", "Hong Kong SAR of China": "HK", "Macau": "MO",
  "Macao": "MO", "Myanmar": "MM", "Burma": "MM", "Saint Barthélemy": "BL", "Saint Helena": "SH", "Saint Kitts and Nevis": "KN",
  "Saint Lucia": "LC", "Saint Martin": "MF", "Saint Pierre and Miquelon": "PM", "Saint Vincent and the Grenadines": "VC",
  "Sao Tome and Principe": "ST", "Svalbard": "SJ", "Trinidad and Tobago": "TT", "Turks and Caicos Islands": "TC",
  "Wallis and Futuna": "WF", "Åland": "AX", "Czech Republic": "CZ", "Democratic People's Republic of Korea": "KP",
  "Republic of Korea": "KR", "Lao Peoples Democratic Republic": "LA", "Macedonia": "MK", "Russian Federation": "RU",
  "Syrian Arab Republic": "SY", "Turkey": "TR",
};
const SHORT = { HK: "Hongkong", MO: "Makau", MM: "Mjanma", CI: "Wybrzeże Kości Słoniowej" };   // everyday names instead of the long official ones
const EXTRA = { "Netherlands Antilles": "Antyle Holenderskie", "Canadian Territories": "Terytoria Kanady" };

const names = new Set([...data.airports.map((a) => a[3]), ...data.airlines.map((a) => a[2]).filter(Boolean)]);
const countries = { ...EXTRA };
const missing = [];
for (const n of [...names].sort()) {
  const code = ALIAS[n] || byEnglish.get(n.toLowerCase());
  if (code) countries[n] = SHORT[code] || pl.of(code); else if (!EXTRA[n]) missing.push(n);
}

// Polish names of big cities (only where they differ from the English spelling in the data)
const CITIES = {"Warsaw": "Warszawa","Krakow": "Kraków","Wroclaw": "Wrocław","Gdansk": "Gdańsk","Poznan": "Poznań","Lodz": "Łódź","Rzeszow": "Rzeszów","Zielona Gora": "Zielona Góra","Swidnik": "Świdnik","London": "Londyn","Paris": "Paryż","Rome": "Rzym","Milan": "Mediolan","Venice": "Wenecja","Naples": "Neapol","Florence": "Florencja","Munich": "Monachium","Cologne": "Kolonia","Vienna": "Wiedeń","Prague": "Praga","Athens": "Ateny","Lisbon": "Lizbona","Brussels": "Bruksela","Copenhagen": "Kopenhaga","Stockholm": "Sztokholm","Geneva": "Genewa","Zurich": "Zurych","Moscow": "Moskwa","Vilnius": "Wilno","Riga": "Ryga","Bucharest": "Bukareszt","Belgrade": "Belgrad","Istanbul": "Stambuł","New York": "Nowy Jork","Washington": "Waszyngton","Beijing": "Pekin","Tokyo": "Tokio","Cairo": "Kair","Dubai": "Dubaj","Havana": "Hawana","Mexico City": "Meksyk","Cape Town": "Kapsztad","Tenerife": "Teneryfa","Valencia": "Walencja","Thessaloniki": "Saloniki","Edinburgh": "Edynburg","Minsk": "Mińsk","Nice": "Nicea","Marseille": "Marsylia","Bologna": "Bolonia","Turin": "Turyn","Pisa": "Piza","Singapore": "Singapur","Seoul": "Seul","Shanghai": "Szanghaj","Mumbai": "Bombaj","Jakarta": "Dżakarta","Rhodes": "Rodos","Larnaca": "Larnaka","Paphos": "Pafos","Marrakech": "Marrakesz","Gothenburg": "Göteborg","Reykjavik": "Reykjavík","Nuremberg": "Norymberga","Hanover": "Hanower","Dresden": "Drezno","Dusseldorf": "Düsseldorf","Toulouse": "Tuluza","Ljubljana": "Lublana","Bratislava": "Bratysława","Budapest": "Budapeszt","Sarajevo": "Sarajewo","Chisinau": "Kiszyniów","Yerevan": "Erywań","Abu Dhabi": "Abu Zabi","Riyadh": "Rijad","Jeddah": "Dżudda","Tehran": "Teheran","Kathmandu": "Katmandu","Ho Chi Minh City": "Ho Chi Minh","Sao Paulo": "São Paulo","Addis Ababa": "Addis Abeba","Accra": "Akra","Algiers": "Algier","Tripoli": "Trypolis","Beirut": "Bejrut","Damascus": "Damaszek","Baghdad": "Bagdad","Kuwait": "Kuwejt","Muscat": "Maskat","Antwerp": "Antwerpia","Luxembourg": "Luksemburg","Menorca": "Minorka","Hong Kong": "Hongkong","Macau": "Makau","Taipei": "Tajpej","Ostrava": "Ostrawa","Kaunas": "Kowno","Palanga": "Połąga","Bremen": "Brema","Saint Petersburg": "Sankt Petersburg","Kaliningrad": "Królewiec","Varna": "Warna","Verona": "Werona","Genoa": "Genua","Trieste": "Triest","Strasbourg": "Strasburg","Philadelphia": "Filadelfia","New Orleans": "Nowy Orlean","Kolkata": "Kalkuta","Chennai": "Ćennaj","Thira": "Santoryn","Kerkyra": "Korfu","Cordoba": "Kordoba","Granada": "Grenada","Zaragoza": "Saragossa","Catania": "Katania","Ancona": "Ankona"};
const inData = new Set(data.airports.map((a) => a[2]));
const cities = Object.fromEntries(Object.entries(CITIES).filter(([k]) => inData.has(k)));

const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
const tpl = fs.readFileSync(path.join(__dirname, "i18n.template.js"), "utf8");
const out = tpl.replace("__COUNTRIES__", JSON.stringify(sorted(countries))).replace("__CITIES__", JSON.stringify(sorted(cities)));
fs.writeFileSync(path.join(root, "public/i18n.js"), out);
console.log(`i18n.js: ${Object.keys(countries).length} countries, ${Object.keys(cities).length} cities` +
  (missing.length ? `; left in English: ${missing.join(", ")}` : ""));
