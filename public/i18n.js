// i18n.js: English / Polish text for the site. Loaded before app.js.
// The language comes from Settings (saved per browser), otherwise from the browser's own language.
// HTML elements are translated through data-i18n (text), data-i18n-html (our own markup) and
// data-i18n-attr ("attribute:key;attribute:key"). English text lives in index.html itself.
// GENERATED from scripts/i18n.template.js by scripts/build_i18n.js (country and city tables).
(function () {
  "use strict";
  var KEY = "nonstop:lang";
  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  var first = ((navigator.languages && navigator.languages[0]) || navigator.language || "").toLowerCase();
  var LANG = saved() || (first.indexOf("pl") === 0 ? "pl" : "en");
  if (LANG !== "pl" && LANG !== "en") LANG = "en";
  var LOCALE = LANG === "pl" ? "pl-PL" : undefined;
  document.documentElement.lang = LANG;

  var fmtN = function (x) { return Number(x).toLocaleString(LOCALE); };

  // nouns with their plural forms (Polish has three: 1 kraj, 2 kraje, 5 krajów)
  var NOUNS = {
    en: { destination: ["destination", "destinations"], country: ["country", "countries"], airline: ["airline", "airlines"],
          route: ["route", "routes"], result: ["result", "results"], airport: ["airport", "airports"] },
    pl: { destination: { one: "kierunek", few: "kierunki", many: "kierunków" }, country: { one: "kraj", few: "kraje", many: "krajów" },
          airline: { one: "linia", few: "linie", many: "linii" }, route: { one: "trasa", few: "trasy", many: "tras" },
          result: { one: "wynik", few: "wyniki", many: "wyników" }, airport: { one: "lotnisko", few: "lotniska", many: "lotnisk" } },
  };
  var PR = LANG === "pl" && window.Intl && Intl.PluralRules ? new Intl.PluralRules("pl-PL") : null;
  function word(n, noun) {
    if (LANG === "pl") {
      var f = NOUNS.pl[noun], cat = PR ? PR.select(n) : (n === 1 ? "one" : "many");
      return f[cat] || f.many;
    }
    var e = NOUNS.en[noun];
    return n === 1 ? e[0] : e[1];
  }
  function count(n, noun) { return fmtN(n) + " " + word(n, noun); }

  var STR = {
    en: {
      loadFail: "Sorry, the route data couldn't load. Please refresh the page.",
      tickLabel: "DEPARTING",
      pauseMotion: "Pause moving departures and planes",
      playMotion: "Play moving departures and planes",
      departingNow: "Departing now",
      boardAirport: "Departure board airport",
      colTo: "To", colTime: "Time", colStatus: "Due",
      dueNow: "Now",
      dueIn: function (m) { return m < 60 ? "in " + m + "m" : "in " + Math.floor(m / 60) + "h" + (m % 60 ? " " + (m % 60) + "m" : ""); },
      dueInLong: function (m) { return m <= 0 ? "taking off now" : "in " + m + " minutes"; },
      localTime: function (code) { return "Local time " + code; },
      depNote: function (days) { return "Typical takeoff times, from planes tracked in the last " + days + " days."; },
      depAll: function (city) { return "All routes from " + city + " →"; },
      depEmpty: "No tracked flights in the next few hours.",
      depAria: function (fn, from, to, time, due) { return fn + ", " + from + " to " + to + ", takes off " + time + ", " + due; },
      mapTagIntro: "Routes with the most airlines",
      mapTagAirport: function (n) { return n + " busiest routes flying"; },
      metaRoutes: function (d) { return "Routes updated " + (d || "weekly") + "."; },
      metaFlights: function (a, b) { return " Flights tracked " + a + " – " + b + "."; },
      titleHome: "Where to fly direct: every nonstop flight on a map",
      titleAirport: function (city, code) { return "Nonstop flights from " + city + " (" + code + ") · Where to fly direct"; },
      titleNetwork: function (t) { return t + " route map · Where to fly direct"; },
      titleRoute: function (a, b) { return a + " to " + b + " nonstop · Where to fly direct"; },
      allAirlines: function (n) { return "All airlines (" + n + ")"; },
      loading: "Loading…",
      notAvailable: "Not available",
      allAircraft: "All aircraft",
      noAircraftData: "No aircraft data for this airport",
      noLimit: "no limit",
      noLimitCap: "No limit",
      filtersOn: function (n) { return n + " on"; },
      seeAirline: function (name) { return "See all " + name + " routes"; },
      seeAircraft: function (name) { return "See everywhere the " + name + " flies"; },
      summaryMain: function (nd, nc) { return "<b>" + count(nd, "destination") + "</b> in " + count(nc, "country"); },
      summaryAirline: function (name) { return "on " + name; },
      summaryAircraft: function (name) { return "on the " + name; },
      announceDest: function (n, city, filtered) { return count(n, "destination") + " from " + city + (filtered ? " match your filters" : "") + "."; },
      emptyFiltered: "No nonstop flights match. Try clearing the filters.",
      emptyNoDepartures: "No departures are listed from this airport. Flights arrive here, but the route data doesn't include any leaving.",
      rowAria: function (city, country, dist, dur, nAl, est) { return city + ", " + country + ", " + count(nAl, "airline") + ". " + dist + ", " + (est ? "about " : "") + dur + "."; },
      airlineSub: function (country) { return country ? "Airline · " + country : "Airline"; },
      airlineTip: function (name) { return "Choose an airport to see where " + name + " flies nonstop from there."; },
      aircraftSub: function (days) { return "Aircraft · routes it flew in the last " + days + " days"; },
      aircraftTip: function (name) { return "Choose an airport to see where you can fly from there on the " + name + "."; },
      announceNetwork: function (title, r, a) { return title + ": " + count(r, "route") + " between " + count(a, "airport") + "."; },
      backAll: function (city) { return "All flights from " + city; },
      backTo: function (title) { return "Back to " + title; },
      back: "Back",
      backAria: function (x) { return "Back: " + x; },
      routeH2: function (a, b) { return a + " to " + b; },
      fDistance: "Distance",
      fTime: "Flight time",
      about: function (d) { return "about " + d; },
      fBack: "Flights back",
      yesNonstop: "Yes, nonstop",
      notNonstop: "Not nonstop",
      checkPrices: "Check prices &amp; times",
      onGoogle: " on Google Flights (opens in a new tab)",
      flightsFrom: function (city) { return "Flights from " + city + " →"; },
      airlinesOnRoute: function (n) { return "Airlines on this route (" + n + ")"; },
      routeNote: function (days) { return "Times are when the plane actually took off (local time), from planes tracked in the last " + days + " days. The timetable departure is usually 20–40 minutes earlier, or more if the flight often runs late."; },
      loadingFlights: "Loading flights…",
      daily: "Daily",
      ofDays: function (n, d) { return n + " of " + d + " days"; },
      tableCaption: function (al, a, b, d) { return al + " flights from " + a + " to " + b + " seen in the last " + d + " days"; },
      thFlight: "Flight", thTakesOff: "Takes off", thAircraft: "Aircraft", thHowOften: "How often",
      callSign: "call sign",
      callSignNote: "A call sign is the name pilots use on the radio; the flight number on your ticket is different.",
      tag2014: "2014 records",
      old2014: function (list) { return "Not tracked this week. Aircraft used to be: " + list + "."; },
      noneTracked: "No flights tracked this week. It may be seasonal, or flown where there are few receivers.",
      schedule: function (al) { return al + " schedule"; },
      noAirlineInfo: "No airline information for this route.",
      capNetwork: function (r, a) { return count(r, "route") + " · " + count(a, "airport"); },
      showList: "Show list ↑",
      searchResults: function (n) { return count(n, "result") + ". Use the arrow keys to choose."; },
      noResults: "No results.",
      flownLastWeek: "Flown in the last week",
      kindAirport: "Airport", kindAirline: "Airline", kindAircraft: "Aircraft",
      nothingFound: "Nothing found. Try a city, airport code or airline.",
      routeWord: function (n) { return word(n, "route"); },
    },
    pl: {
      tickLabel: "ODLOTY",
      pauseMotion: "Zatrzymaj przewijane odloty i samoloty",
      playMotion: "Wznów przewijane odloty i samoloty",
      departingNow: "Odloty teraz",
      boardAirport: "Lotnisko na tablicy odlotów",
      colTo: "Dokąd", colTime: "Godz.", colStatus: "Za",
      dueNow: "Teraz",
      dueIn: function (m) { return m < 60 ? "za " + m + " min" : "za " + Math.floor(m / 60) + " godz." + (m % 60 ? " " + (m % 60) + " min" : ""); },
      dueInLong: function (m) { return m <= 0 ? "startuje teraz" : "za " + m + " min"; },
      localTime: function (code) { return "Czas lokalny " + code; },
      depNote: function (days) { return "Typowe godziny startu samolotów śledzonych w ostatnich " + days + " dniach."; },
      depAll: function (city) { return "Wszystkie trasy z: " + city + " →"; },
      depEmpty: "Brak śledzonych lotów w najbliższych godzinach.",
      depAria: function (fn, from, to, time, due) { return fn + ", " + from + " – " + to + ", start " + time + ", " + due; },
      mapTagIntro: "Trasy z największą liczbą linii",
      mapTagAirport: function (n) { return "Samoloty na " + n + " najpopularniejszych trasach"; },
      loadFail: "Nie udało się wczytać danych o trasach. Odśwież stronę.",
      metaRoutes: function (d) { return d ? "Trasy zaktualizowane " + d + "." : "Trasy są aktualizowane co tydzień."; },
      metaFlights: function (a, b) { return " Loty śledzone " + a + " – " + b + "."; },
      titleHome: "Where to fly direct: wszystkie loty bez przesiadek na mapie",
      titleAirport: function (city, code) { return "Loty bez przesiadek: " + city + " (" + code + ") · Where to fly direct"; },
      titleNetwork: function (t) { return "Mapa tras: " + t + " · Where to fly direct"; },
      titleRoute: function (a, b) { return a + " – " + b + " bez przesiadek · Where to fly direct"; },
      allAirlines: function (n) { return "Wszystkie linie (" + n + ")"; },
      loading: "Wczytywanie…",
      notAvailable: "Niedostępne",
      allAircraft: "Wszystkie samoloty",
      noAircraftData: "Brak danych o samolotach dla tego lotniska",
      noLimit: "bez limitu",
      noLimitCap: "Bez limitu",
      filtersOn: function (n) { return "aktywne: " + n; },
      seeAirline: function (name) { return "Wszystkie trasy: " + name; },
      seeAircraft: function (name) { return "Wszystkie trasy: " + name; },
      summaryMain: function (nd, nc) { return "<b>" + count(nd, "destination") + "</b> w " + (nc === 1 ? "1 kraju" : fmtN(nc) + " krajach"); },
      summaryAirline: function (name) { return "· " + name; },
      summaryAircraft: function (name) { return "· " + name; },
      announceDest: function (n, city, filtered) { return count(n, "destination") + " z lotniska " + city + (filtered ? " (po filtrach)" : "") + "."; },
      emptyFiltered: "Żaden lot bez przesiadek nie pasuje do filtrów. Spróbuj je wyczyścić.",
      emptyNoDepartures: "Dane nie zawierają żadnych odlotów z tego lotniska. Samoloty tu przylatują, ale w danych o trasach nie ma lotów stąd.",
      rowAria: function (city, country, dist, dur, nAl, est) { return city + ", " + country + ", " + count(nAl, "airline") + ". " + dist + ", " + (est ? "około " : "") + dur + "."; },
      airlineSub: function (country) { return country ? "Linia lotnicza · " + country : "Linia lotnicza"; },
      airlineTip: function (name) { return "Wybierz lotnisko, żeby zobaczyć, dokąd " + name + " lata stamtąd bez przesiadek."; },
      aircraftSub: function (days) { return "Samolot · trasy z ostatnich " + days + " dni"; },
      aircraftTip: function (name) { return "Wybierz lotnisko, żeby zobaczyć, dokąd można stamtąd polecieć samolotem " + name + "."; },
      announceNetwork: function (title, r, a) { return title + ": " + count(r, "route") + ", " + count(a, "airport") + "."; },
      backAll: function (city) { return "Wszystkie loty z lotniska " + city; },
      backTo: function (title) { return "Wróć do: " + title; },
      back: "Wstecz",
      backAria: function (x) { return "Wstecz: " + x; },
      routeH2: function (a, b) { return a + " – " + b; },
      fDistance: "Odległość",
      fTime: "Czas lotu",
      about: function (d) { return "około " + d; },
      fBack: "Lot powrotny",
      yesNonstop: "Tak, bez przesiadek",
      notNonstop: "Brak bezpośredniego",
      checkPrices: "Sprawdź ceny i godziny",
      onGoogle: " w Google Flights (otwiera się w nowej karcie)",
      flightsFrom: function (city) { return "Loty z lotniska " + city + " →"; },
      airlinesOnRoute: function (n) { return "Linie na tej trasie (" + n + ")"; },
      routeNote: function (days) { return "Godziny to faktyczny start samolotu (czas lokalny), według samolotów śledzonych w ostatnich " + days + " dniach. Odlot z rozkładu jest zwykle 20–40 minut wcześniej, a jeśli lot często się spóźnia, nawet więcej."; },
      loadingFlights: "Wczytywanie lotów…",
      daily: "Codziennie",
      ofDays: function (n, d) { return n + " z " + d + " dni"; },
      tableCaption: function (al, a, b, d) { return "Loty " + al + " na trasie " + a + " – " + b + " z ostatnich " + d + " dni"; },
      thFlight: "Lot", thTakesOff: "Start", thAircraft: "Samolot", thHowOften: "Jak często",
      callSign: "znak wywoławczy",
      callSignNote: "Znak wywoławczy to nazwa, której piloci używają w radiu. Numer lotu na bilecie jest inny.",
      tag2014: "dane z 2014 r.",
      old2014: function (list) { return "W tym tygodniu nie śledzono lotów. Wcześniej latały tu: " + list + "."; },
      noneTracked: "W tym tygodniu nie wykryto lotów. Trasa może być sezonowa albo przebiega tam, gdzie jest mało odbiorników.",
      schedule: function (al) { return "Rozkład: " + al; },
      noAirlineInfo: "Brak informacji o liniach na tej trasie.",
      capNetwork: function (r, a) { return count(r, "route") + " · " + count(a, "airport"); },
      showList: "Pokaż listę ↑",
      searchResults: function (n) { return count(n, "result") + ". Wybierz strzałkami."; },
      noResults: "Brak wyników.",
      flownLastWeek: "Latał w ostatnim tygodniu",
      kindAirport: "Lotnisko", kindAirline: "Linia", kindAircraft: "Samolot",
      nothingFound: "Nic nie znaleziono. Wpisz miasto, kod lotniska albo linię lotniczą.",
      routeWord: function (n) { return word(n, "route"); },

      // ---- static text in index.html ----
      skip: "Przejdź do wyszukiwania",
      tagline: "Wszystkie loty bez przesiadek na jednej mapie",
      settings: '<span aria-hidden="true">⚙</span> <span class="set-text">Ustawienia</span>',
      distances: "Odległości", km: "Kilometry", mi: "Mile",
      times: "Godziny", h24: "24-godzinny (14:30)", h12: "12-godzinny (2:30 pm)",
      searchLabel: "Szukaj lotniska, linii lotniczej lub samolotu",
      searchPh: "np. Warszawa, LOT, A380",
      searchHint: "Wpisz co najmniej 2 litery, wybierz wynik strzałkami w górę i w dół i naciśnij Enter, żeby go otworzyć.",
      searchResultsLabel: "Wyniki wyszukiwania",
      surprise: "Zaskocz mnie",
      getStarted: "Jak zacząć",
      how: "<li><b>Wyszukaj</b> lotnisko, linię lotniczą lub samolot albo kliknij dowolny punkt na mapie.</li>" +
           "<li><b>Zobacz wszystkie loty bez przesiadek</b> na mapie i na liście.</li>" +
           "<li><b>Wybierz cel podróży</b>, żeby sprawdzić, które linie tam latają, kiedy i jakimi samolotami.</li>",
      popularAirports: "Popularne lotniska", airlines: "Linie lotnicze", aircraft: "Samoloty",
      backBtn: "← Wstecz",
      exit: '<span aria-hidden="true">✕</span> Wyjdź<span class="long"> do mapy</span>',
      destinations: "Kierunki", countries: "Kraje", farthest: "Najdalej",
      findDest: "Znajdź cel podróży", findDestPh: "Miasto, kraj lub kod",
      filters: "Filtry", airline: "Linia lotnicza",
      aircraftLabel: 'Samolot <span class="hint">(widziany w ostatnim tygodniu)</span>',
      maxDist: "Maksymalna odległość:", intlOnly: "Tylko loty międzynarodowe", clearFilters: "Wyczyść filtry",
      sort: "Sortuj", nearest: "Najbliższe", farthestFirst: "Najdalsze", az: "Od A do Z", mostAirlines: "Najwięcej linii",
      routes: "Trasy", airports: "Lotniska",
      dataDate: "Trasy są aktualizowane co tydzień.",
      legal: '© 2026 Noobie502. Kod strony: wszelkie prawa zastrzeżone. Dane o trasach i lotach: <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL<span class="sr"> (otwiera się w nowej karcie)</span></a>.',
      aboutData: "O danych",
      about1: '<b>Trasy</b> pochodzą z <a href="https://github.com/Jonty/airline-route-data" target="_blank" rel="noopener">airline-route-data<span class="sr"> (otwiera się w nowej karcie)</span></a>, gdzie dla każdej trasy podane są linie, które ją obsługują (bez lotów code-share).',
      about2: '<b>Loty, godziny startu i samoloty</b> pochodzą z samolotów śledzonych w ostatnim tygodniu przez odbiorniki radiowe wolontariuszy, za pośrednictwem <a href="https://www.adsb.lol" target="_blank" rel="noopener">adsb.lol<span class="sr"> (otwiera się w nowej karcie)</span></a> (ODbL). W niektórych regionach odbiorników jest mało, więc przy kilku trasach nie widać lotów. Starsze dane o samolotach pochodzą z <a href="https://openflights.org/data" target="_blank" rel="noopener">OpenFlights<span class="sr"> (otwiera się w nowej karcie)</span></a> (2014).',
      about3: "Odwiedziny i kliknięcia liczymy anonimowo w Vercel Web Analytics (bez plików cookie i bez niczego, co by cię identyfikowało).",
      about4: 'Przed podróżą zawsze sprawdź informacje u linii lotniczej albo w serwisie rezerwacyjnym. Mapa: <a href="https://www.naturalearthdata.com" target="_blank" rel="noopener">Natural Earth<span class="sr"> (otwiera się w nowej karcie)</span></a>. Polskie nazwy krajów i niektórych miast dodała ta strona.',
      report: '<span aria-hidden="true">⚑</span> Zgłoś problem<span class="sr"> (otwiera GitHub w nowej karcie; potrzebne darmowe konto GitHub)</span>',
      mapLabel: "Mapa tras. Wszystko, co jest na mapie, jest też na liście w panelu.",
      mapHome: '<span aria-hidden="true">←</span> Wróć do mapy świata',
      switchView: "Przełącz widok",
      list: '<span aria-hidden="true">☰</span> Lista',
      map: '<span aria-hidden="true">🗺</span> Mapa',
      loadingAll: "Wczytywanie tras z całego świata…",
    },
  };

  function t(key) {
    var v = (STR[LANG] && key in STR[LANG]) ? STR[LANG][key] : STR.en[key];
    if (v === undefined) return key;
    return typeof v === "function" ? v.apply(null, Array.prototype.slice.call(arguments, 1)) : v;
  }

  // durations: "2h 05m" / "2 godz. 05 min"
  function dur(m) {
    if (m < 60) return m + " min";
    var h = Math.floor(m / 60), mm = String(m % 60).padStart(2, "0");
    return LANG === "pl" ? h + " godz. " + mm + " min" : h + "h " + mm + "m";
  }

  // English names from the data -> Polish (built from the browser's own country names plus fixes)
  var COUNTRIES_PL = {"Afghanistan":"Afganistan","Albania":"Albania","Algeria":"Algieria","American Samoa":"Samoa Amerykańskie","Angola":"Angola","Anguilla":"Anguilla","Antigua and Barbuda":"Antigua i Barbuda","Argentina":"Argentyna","Armenia":"Armenia","Aruba":"Aruba","Australia":"Australia","Austria":"Austria","Azerbaijan":"Azerbejdżan","Bahamas":"Bahamy","Bahrain":"Bahrajn","Bangladesh":"Bangladesz","Barbados":"Barbados","Belarus":"Białoruś","Belgium":"Belgia","Belize":"Belize","Benin":"Benin","Bermuda":"Bermudy","Bhutan":"Bhutan","Bolivia":"Boliwia","Bosnia and Herzegovina":"Bośnia i Hercegowina","Botswana":"Botswana","Brazil":"Brazylia","British Virgin Islands":"Brytyjskie Wyspy Dziewicze","Brunei":"Brunei","Bulgaria":"Bułgaria","Burkina Faso":"Burkina Faso","Burma":"Mjanma","Burundi":"Burundi","Cambodia":"Kambodża","Cameroon":"Kamerun","Canada":"Kanada","Canadian Territories":"Terytoria Kanady","Cape Verde":"Republika Zielonego Przylądka","Caribbean Netherlands":"Niderlandy Karaibskie","Cayman Islands":"Kajmany","Central African Republic":"Republika Środkowoafrykańska","Chad":"Czad","Chile":"Chile","China":"Chiny","Christmas Island":"Wyspa Bożego Narodzenia","Cocos (Keeling) Islands":"Wyspy Kokosowe","Colombia":"Kolumbia","Comoros":"Komory","Congo (Kinshasa)":"Demokratyczna Republika Konga","Cook Islands":"Wyspy Cooka","Costa Rica":"Kostaryka","Croatia":"Chorwacja","Cuba":"Kuba","Curaçao":"Curaçao","Cyprus":"Cypr","Czech Republic":"Czechy","Czechia":"Czechy","Côte d'Ivoire":"Wybrzeże Kości Słoniowej","DR Congo":"Demokratyczna Republika Konga","Democratic People's Republic of Korea":"Korea Północna","Denmark":"Dania","Djibouti":"Dżibuti","Dominica":"Dominika","Dominican Republic":"Dominikana","Ecuador":"Ekwador","Egypt":"Egipt","El Salvador":"Salwador","Equatorial Guinea":"Gwinea Równikowa","Eritrea":"Erytrea","Estonia":"Estonia","Eswatini":"Eswatini","Ethiopia":"Etiopia","Falkland Islands":"Falklandy","Faroe Islands":"Wyspy Owcze","Fiji":"Fidżi","Finland":"Finlandia","France":"Francja","French Guiana":"Gujana Francuska","French Polynesia":"Polinezja Francuska","Gabon":"Gabon","Gambia":"Gambia","Georgia":"Gruzja","Germany":"Niemcy","Ghana":"Ghana","Gibraltar":"Gibraltar","Greece":"Grecja","Greenland":"Grenlandia","Grenada":"Grenada","Guadeloupe":"Gwadelupa","Guam":"Guam","Guatemala":"Gwatemala","Guernsey":"Guernsey","Guinea":"Gwinea","Guinea-Bissau":"Gwinea Bissau","Guyana":"Gujana","Haiti":"Haiti","Honduras":"Honduras","Hong Kong":"Hongkong","Hong Kong SAR of China":"Hongkong","Hungary":"Węgry","Iceland":"Islandia","India":"Indie","Indonesia":"Indonezja","Iran":"Iran","Iraq":"Irak","Ireland":"Irlandia","Isle of Man":"Wyspa Man","Israel":"Izrael","Italy":"Włochy","Ivory Coast":"Wybrzeże Kości Słoniowej","Jamaica":"Jamajka","Japan":"Japonia","Jersey":"Jersey","Jordan":"Jordania","Kazakhstan":"Kazachstan","Kenya":"Kenia","Kiribati":"Kiribati","Kosovo":"Kosowo","Kuwait":"Kuwejt","Kyrgyzstan":"Kirgistan","Lao Peoples Democratic Republic":"Laos","Laos":"Laos","Latvia":"Łotwa","Lebanon":"Liban","Lesotho":"Lesotho","Liberia":"Liberia","Libya":"Libia","Lithuania":"Litwa","Luxembourg":"Luksemburg","Macao":"Makau","Macau":"Makau","Macedonia":"Macedonia Północna","Madagascar":"Madagaskar","Malawi":"Malawi","Malaysia":"Malezja","Maldives":"Malediwy","Mali":"Mali","Malta":"Malta","Marshall Islands":"Wyspy Marshalla","Martinique":"Martynika","Mauritania":"Mauretania","Mauritius":"Mauritius","Mayotte":"Majotta","Mexico":"Meksyk","Micronesia":"Mikronezja","Moldova":"Mołdawia","Mongolia":"Mongolia","Montenegro":"Czarnogóra","Montserrat":"Montserrat","Morocco":"Maroko","Mozambique":"Mozambik","Myanmar":"Mjanma","Namibia":"Namibia","Nauru":"Nauru","Nepal":"Nepal","Netherlands":"Holandia","Netherlands Antilles":"Antyle Holenderskie","New Caledonia":"Nowa Kaledonia","New Zealand":"Nowa Zelandia","Nicaragua":"Nikaragua","Niger":"Niger","Nigeria":"Nigeria","Niue":"Niue","Norfolk Island":"Norfolk","North Korea":"Korea Północna","North Macedonia":"Macedonia Północna","Northern Mariana Islands":"Mariany Północne","Norway":"Norwegia","Oman":"Oman","Pakistan":"Pakistan","Palau":"Palau","Panama":"Panama","Papua New Guinea":"Papua-Nowa Gwinea","Paraguay":"Paragwaj","Peru":"Peru","Philippines":"Filipiny","Poland":"Polska","Portugal":"Portugalia","Puerto Rico":"Portoryko","Qatar":"Katar","Republic of Korea":"Korea Południowa","Republic of the Congo":"Kongo","Romania":"Rumunia","Russia":"Rosja","Russian Federation":"Rosja","Rwanda":"Rwanda","Réunion":"Reunion","Saint Barthélemy":"Saint-Barthélemy","Saint Helena":"Wyspa Świętej Heleny","Saint Kitts and Nevis":"Saint Kitts i Nevis","Saint Lucia":"Saint Lucia","Saint Martin":"Saint-Martin","Saint Pierre and Miquelon":"Saint-Pierre i Miquelon","Saint Vincent and the Grenadines":"Saint Vincent i Grenadyny","Samoa":"Samoa","Sao Tome and Principe":"Wyspy Świętego Tomasza i Książęca","Saudi Arabia":"Arabia Saudyjska","Senegal":"Senegal","Serbia":"Serbia","Seychelles":"Seszele","Sierra Leone":"Sierra Leone","Singapore":"Singapur","Sint Maarten":"Sint Maarten","Slovakia":"Słowacja","Slovenia":"Słowenia","Solomon Islands":"Wyspy Salomona","Somalia":"Somalia","South Africa":"Republika Południowej Afryki","South Korea":"Korea Południowa","South Sudan":"Sudan Południowy","Spain":"Hiszpania","Sri Lanka":"Sri Lanka","Sudan":"Sudan","Suriname":"Surinam","Svalbard":"Svalbard i Jan Mayen","Sweden":"Szwecja","Switzerland":"Szwajcaria","Syria":"Syria","Syrian Arab Republic":"Syria","Taiwan":"Tajwan","Tajikistan":"Tadżykistan","Tanzania":"Tanzania","Thailand":"Tajlandia","Timor-Leste":"Timor Wschodni","Togo":"Togo","Tonga":"Tonga","Trinidad and Tobago":"Trynidad i Tobago","Tunisia":"Tunezja","Turkey":"Turcja","Turkmenistan":"Turkmenistan","Turks and Caicos Islands":"Turks i Caicos","Tuvalu":"Tuvalu","Türkiye":"Turcja","U.S. Virgin Islands":"Wyspy Dziewicze Stanów Zjednoczonych","Uganda":"Uganda","Ukraine":"Ukraina","United Arab Emirates":"Zjednoczone Emiraty Arabskie","United Kingdom":"Wielka Brytania","United States":"Stany Zjednoczone","Uruguay":"Urugwaj","Uzbekistan":"Uzbekistan","Vanuatu":"Vanuatu","Venezuela":"Wenezuela","Vietnam":"Wietnam","Wallis and Futuna":"Wallis i Futuna","Western Sahara":"Sahara Zachodnia","Yemen":"Jemen","Zambia":"Zambia","Zimbabwe":"Zimbabwe","Åland":"Wyspy Alandzkie"};
  var CITIES_PL = {"Abu Dhabi":"Abu Zabi","Accra":"Akra","Addis Ababa":"Addis Abeba","Algiers":"Algier","Ancona":"Ankona","Antwerp":"Antwerpia","Athens":"Ateny","Baghdad":"Bagdad","Beijing":"Pekin","Beirut":"Bejrut","Belgrade":"Belgrad","Bologna":"Bolonia","Bratislava":"Bratysława","Bremen":"Brema","Brussels":"Bruksela","Bucharest":"Bukareszt","Budapest":"Budapeszt","Cairo":"Kair","Cape Town":"Kapsztad","Catania":"Katania","Chennai":"Ćennaj","Chisinau":"Kiszyniów","Cologne":"Kolonia","Copenhagen":"Kopenhaga","Cordoba":"Kordoba","Damascus":"Damaszek","Dresden":"Drezno","Dubai":"Dubaj","Dusseldorf":"Düsseldorf","Edinburgh":"Edynburg","Florence":"Florencja","Gdansk":"Gdańsk","Geneva":"Genewa","Genoa":"Genua","Gothenburg":"Göteborg","Granada":"Grenada","Hanover":"Hanower","Havana":"Hawana","Ho Chi Minh City":"Ho Chi Minh","Hong Kong":"Hongkong","Istanbul":"Stambuł","Jakarta":"Dżakarta","Jeddah":"Dżudda","Kaliningrad":"Królewiec","Kathmandu":"Katmandu","Kaunas":"Kowno","Kerkyra":"Korfu","Kolkata":"Kalkuta","Krakow":"Kraków","Kuwait":"Kuwejt","Larnaca":"Larnaka","Lisbon":"Lizbona","Ljubljana":"Lublana","Lodz":"Łódź","London":"Londyn","Luxembourg":"Luksemburg","Macau":"Makau","Marrakech":"Marrakesz","Marseille":"Marsylia","Menorca":"Minorka","Mexico City":"Meksyk","Milan":"Mediolan","Minsk":"Mińsk","Moscow":"Moskwa","Mumbai":"Bombaj","Munich":"Monachium","Muscat":"Maskat","Naples":"Neapol","New Orleans":"Nowy Orlean","New York":"Nowy Jork","Nice":"Nicea","Nuremberg":"Norymberga","Ostrava":"Ostrawa","Palanga":"Połąga","Paphos":"Pafos","Paris":"Paryż","Philadelphia":"Filadelfia","Pisa":"Piza","Poznan":"Poznań","Prague":"Praga","Reykjavik":"Reykjavík","Rhodes":"Rodos","Riga":"Ryga","Riyadh":"Rijad","Rome":"Rzym","Rzeszow":"Rzeszów","Saint Petersburg":"Sankt Petersburg","Sao Paulo":"São Paulo","Sarajevo":"Sarajewo","Seoul":"Seul","Shanghai":"Szanghaj","Singapore":"Singapur","Stockholm":"Sztokholm","Strasbourg":"Strasburg","Swidnik":"Świdnik","Taipei":"Tajpej","Tehran":"Teheran","Tenerife":"Teneryfa","Thessaloniki":"Saloniki","Thira":"Santoryn","Tokyo":"Tokio","Toulouse":"Tuluza","Trieste":"Triest","Tripoli":"Trypolis","Turin":"Turyn","Valencia":"Walencja","Varna":"Warna","Venice":"Wenecja","Verona":"Werona","Vienna":"Wiedeń","Vilnius":"Wilno","Warsaw":"Warszawa","Washington":"Waszyngton","Wroclaw":"Wrocław","Yerevan":"Erywań","Zaragoza":"Saragossa","Zielona Gora":"Zielona Góra","Zurich":"Zurych"};
  function country(name) {
    if (LANG !== "pl" || !name) return name;
    return COUNTRIES_PL[name] || name;
  }
  function city(name) { return LANG === "pl" && CITIES_PL[name] || name; }

  // search ignores case and Polish letters: "lodz" finds "Łódź"
  function fold(s) {
    return String(s).toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function apply(root) {
    if (LANG === "en") return;
    root = root || document;
    root.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
    root.querySelectorAll("[data-i18n-html]").forEach(function (el) { el.innerHTML = t(el.getAttribute("data-i18n-html")); });
    root.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var p = pair.split(":");
        if (p.length === 2) el.setAttribute(p[0].trim(), t(p[1].trim()));
      });
    });
  }

  function setLang(l) {
    try { localStorage.setItem(KEY, l); } catch (e) { /* private mode */ }
  }

  window.I18N = { lang: LANG, locale: LOCALE, t: t, n: fmtN, count: count, word: word, dur: dur,
    country: country, city: city, fold: fold, apply: apply, setLang: setLang };
  apply();
})();
