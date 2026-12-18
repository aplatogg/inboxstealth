// language: JavaScript, file: src/persona.js, target: Cloudflare Workers
// Native worldwide identity & Google-Maps-valid address generator across 18 countries (zero external APIs).

const pick = (arr) => {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return arr[buf[0] % arr.length];
};

const randInt = (min, max) => {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return min + (buf[0] % (max - min + 1));
};

const pad2 = (n) => String(n).padStart(2, "0");

const digits = (count) => {
  let out = "";
  for (let i = 0; i < count; i++) out += String(randInt(0, 9));
  return out;
};

export const REGIONS = [
  { code: "random", label: "Worldwide (Acak)", flag: "ALL" },
  { code: "eu", label: "Eropa (Acak)", flag: "EU" },
  { code: "id", label: "Indonesia (ID)", flag: "ID" },
  { code: "us", label: "Amerika Serikat (US)", flag: "US" },
  { code: "gb", label: "Inggris (GB)", flag: "GB" },
  { code: "de", label: "Jerman (DE)", flag: "DE" },
  { code: "fr", label: "Prancis (FR)", flag: "FR" },
  { code: "nl", label: "Belanda (NL)", flag: "NL" },
  { code: "es", label: "Spanyol (ES)", flag: "ES" },
  { code: "it", label: "Italia (IT)", flag: "IT" },
  { code: "jp", label: "Jepang (JP)", flag: "JP" },
  { code: "kr", label: "Korea Selatan (KR)", flag: "KR" },
  { code: "cn", label: "China (CN)", flag: "CN" },
  { code: "sg", label: "Singapura (SG)", flag: "SG" },
  { code: "my", label: "Malaysia (MY)", flag: "MY" },
  { code: "th", label: "Thailand (TH)", flag: "TH" },
  { code: "au", label: "Australia (AU)", flag: "AU" },
  { code: "ca", label: "Kanada (CA)", flag: "CA" },
  { code: "br", label: "Brasil (BR)", flag: "BR" },
  { code: "ae", label: "Uni Emirat Arab (AE)", flag: "AE" },
];

const EU_SUBREGIONS = ["gb", "de", "fr", "nl", "es", "it"];

const REGION_DATA = {
  id: {
    label: "Indonesia",
    country: "Indonesia",
    country_code: "ID",
    currency: "IDR",
    maleFirst: ["Aditya", "Bagas", "Bima", "Dimas", "Fajar", "Galih", "Hendra", "Ilham", "Kurniawan", "Naufal", "Rafi", "Rizky", "Satria", "Teguh", "Yusuf", "Zaki", "Bayu", "Reza", "Kevin", "Arif"],
    femaleFirst: ["Alya", "Anisa", "Citra", "Dewi", "Fitri", "Intan", "Kartika", "Lestari", "Maya", "Nadia", "Putri", "Rahma", "Sari", "Tari", "Wulan", "Zahra", "Sinta", "Mega", "Dina", "Rina"],
    last: ["Pratama", "Saputra", "Wijaya", "Kusuma", "Nugroho", "Santoso", "Hidayat", "Permana", "Ramadhan", "Siregar", "Hakim", "Mahendra", "Purnama", "Utama", "Gunawan", "Setiawan", "Ginting", "Suryani", "Haryanto", "Utami"],
    phone: () => `+62 8${randInt(1, 9)}${randInt(1, 9)}-${digits(4)}-${digits(4)}`,
    addresses: [
      { street: "Jl. Jend. Sudirman Kav. 52-53, Senayan", city: "Jakarta Selatan", state: "Jakarta", zip: "12190", lat: -6.22496, lng: 106.80876, tz: "Asia/Jakarta" },
      { street: "Jl. M.H. Thamrin No. 1, Menteng", city: "Jakarta Pusat", state: "Jakarta", zip: "10310", lat: -6.19505, lng: 106.82348, tz: "Asia/Jakarta" },
      { street: "Jl. H.R. Rasuna Said Kav. C-22, Kuningan", city: "Jakarta Selatan", state: "Jakarta", zip: "12940", lat: -6.22112, lng: 106.83234, tz: "Asia/Jakarta" },
      { street: "Jl. Asia Afrika No. 65, Braga", city: "Bandung", state: "Jawa Barat", zip: "40111", lat: -6.92116, lng: 107.60755, tz: "Asia/Jakarta" },
      { street: "Jl. Ir. H. Juanda No. 120, Dago", city: "Bandung", state: "Jawa Barat", zip: "40132", lat: -6.88985, lng: 107.61314, tz: "Asia/Jakarta" },
      { street: "Jl. Tunjungan No. 1-3, Genteng", city: "Surabaya", state: "Jawa Timur", zip: "60275", lat: -7.25874, lng: 112.73851, tz: "Asia/Jakarta" },
      { street: "Jl. Mayjen Sungkono No. 89, Dukuh Pakis", city: "Surabaya", state: "Jawa Timur", zip: "60225", lat: -7.29132, lng: 112.71244, tz: "Asia/Jakarta" },
      { street: "Jl. Malioboro No. 56, Danurejan", city: "Yogyakarta", state: "Yogyakarta", zip: "55213", lat: -7.79258, lng: 110.36584, tz: "Asia/Jakarta" },
      { street: "Jl. Pemuda No. 118, Sekayu", city: "Semarang", state: "Jawa Tengah", zip: "50132", lat: -6.98229, lng: 110.41262, tz: "Asia/Jakarta" },
      { street: "Jl. Slamet Riyadi No. 275, Laweyan", city: "Surakarta", state: "Jawa Tengah", zip: "57141", lat: -7.56796, lng: 110.81242, tz: "Asia/Jakarta" },
      { street: "Jl. Raya Kuta No. 98, Kuta", city: "Badung", state: "Bali", zip: "80361", lat: -8.72041, lng: 115.17488, tz: "Asia/Makassar" },
      { street: "Jl. Sunset Road No. 88, Seminyak", city: "Badung", state: "Bali", zip: "80361", lat: -8.69044, lng: 115.17155, tz: "Asia/Makassar" },
      { street: "Jl. Balai Kota No. 2, Kesawan", city: "Medan", state: "Sumatera Utara", zip: "20111", lat: 3.59125, lng: 98.67689, tz: "Asia/Jakarta" },
      { street: "Jl. Jend. Sudirman No. 123, Sukarami", city: "Palembang", state: "Sumatera Selatan", zip: "30129", lat: -2.97607, lng: 104.77543, tz: "Asia/Jakarta" },
      { street: "Jl. Penghibur No. 289, Losari", city: "Makassar", state: "Sulawesi Selatan", zip: "90112", lat: -5.14369, lng: 119.40712, tz: "Asia/Makassar" },
      { street: "Jl. Jenderal Sudirman No. 45, Klandasan", city: "Balikpapan", state: "Kalimantan Timur", zip: "76113", lat: -1.27522, lng: 116.84214, tz: "Asia/Makassar" },
    ],
  },
  us: {
    label: "Amerika Serikat",
    country: "United States",
    country_code: "US",
    currency: "USD",
    maleFirst: ["Liam", "Noah", "Oliver", "Ethan", "Lucas", "Mason", "Logan", "James", "Benjamin", "Elijah", "Caleb", "Nathan", "Owen", "Daniel", "Henry", "Jack", "Wyatt", "Carter", "Dylan", "Leo"],
    femaleFirst: ["Olivia", "Emma", "Sophia", "Amelia", "Ava", "Mia", "Charlotte", "Harper", "Evelyn", "Abigail", "Emily", "Chloe", "Grace", "Hannah", "Lily", "Zoe", "Scarlett", "Nora", "Hazel", "Stella"],
    last: ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Wilson", "Anderson", "Taylor", "Moore", "Jackson", "Martin", "Lee", "Thompson"],
    phone: () => `+1 (${randInt(201, 989)}) ${randInt(200, 999)}-${digits(4)}`,
    addresses: [
      { street: "350 Fifth Avenue", city: "New York", state: "New York", zip: "10118", lat: 40.74844, lng: -73.98566, tz: "America/New_York" },
      { street: "200 Park Avenue", city: "New York", state: "New York", zip: "10166", lat: 40.75365, lng: -73.97648, tz: "America/New_York" },
      { street: "1100 Congress Avenue", city: "Austin", state: "Texas", zip: "78701", lat: 30.27467, lng: -97.74035, tz: "America/Chicago" },
      { street: "1600 Smith Street", city: "Houston", state: "Texas", zip: "77002", lat: 29.75358, lng: -95.36942, tz: "America/Chicago" },
      { street: "400 Broad Street", city: "Seattle", state: "Washington", zip: "98109", lat: 47.62051, lng: -122.34928, tz: "America/Los_Angeles" },
      { street: "233 South Wacker Drive", city: "Chicago", state: "Illinois", zip: "60606", lat: 41.87888, lng: -87.63591, tz: "America/Chicago" },
      { street: "6801 Hollywood Boulevard", city: "Los Angeles", state: "California", zip: "90028", lat: 34.10156, lng: -118.33873, tz: "America/Los_Angeles" },
      { street: "555 Market Street", city: "San Francisco", state: "California", zip: "94105", lat: 37.78971, lng: -122.40008, tz: "America/Los_Angeles" },
      { street: "100 Biscayne Boulevard", city: "Miami", state: "Florida", zip: "33132", lat: 25.77512, lng: -80.18734, tz: "America/New_York" },
      { street: "800 Boylston Street", city: "Boston", state: "Massachusetts", zip: "02199", lat: 42.34721, lng: -71.08251, tz: "America/New_York" },
      { street: "1700 Lincoln Street", city: "Denver", state: "Colorado", zip: "80203", lat: 39.74362, lng: -104.98591, tz: "America/Denver" },
      { street: "191 Peachtree Street NE", city: "Atlanta", state: "Georgia", zip: "30303", lat: 33.75896, lng: -84.38729, tz: "America/New_York" },
      { street: "3570 Las Vegas Boulevard South", city: "Las Vegas", state: "Nevada", zip: "89109", lat: 36.11621, lng: -115.17452, tz: "America/Los_Angeles" },
      { street: "101 West Jefferson Street", city: "Phoenix", state: "Arizona", zip: "85003", lat: 33.44729, lng: -112.07512, tz: "America/Phoenix" },
    ],
  },
  gb: {
    label: "Inggris (UK)",
    country: "United Kingdom",
    country_code: "GB",
    currency: "GBP",
    maleFirst: ["Oliver", "George", "Arthur", "Noah", "Muhammad", "Leo", "Oscar", "Harry", "Charlie", "Jack", "Freddie", "Alfie", "Theo", "Henry", "Edward", "William"],
    femaleFirst: ["Olivia", "Amelia", "Isla", "Ava", "Mia", "Ivy", "Lily", "Isabella", "Rosie", "Sophia", "Grace", "Freya", "Florence", "Emily", "Poppy", "Charlotte"],
    last: ["Smith", "Jones", "Taylor", "Brown", "Williams", "Wilson", "Johnson", "Davies", "Robinson", "Wright", "Thompson", "Evans", "Walker", "White", "Roberts", "Green"],
    phone: () => `+44 7${randInt(100, 999)} ${digits(6)}`,
    addresses: [
      { street: "221B Baker Street", city: "London", state: "Greater London", zip: "NW1 6XE", lat: 51.52377, lng: -0.15854, tz: "Europe/London" },
      { street: "10 Downing Street", city: "London", state: "Greater London", zip: "SW1A 2AA", lat: 51.50336, lng: -0.12762, tz: "Europe/London" },
      { street: "1 Canada Square, Canary Wharf", city: "London", state: "Greater London", zip: "E14 5AB", lat: 51.50495, lng: -0.01951, tz: "Europe/London" },
      { street: "20 Deansgate", city: "Manchester", state: "Greater Manchester", zip: "M3 1LY", lat: 53.48396, lng: -2.24464, tz: "Europe/London" },
      { street: "1 Victoria Square", city: "Birmingham", state: "West Midlands", zip: "B1 1BD", lat: 52.47967, lng: -1.90269, tz: "Europe/London" },
      { street: "100 Princes Street", city: "Edinburgh", state: "Scotland", zip: "EH2 3AB", lat: 55.95197, lng: -3.20074, tz: "Europe/London" },
      { street: "40 Buchanan Street", city: "Glasgow", state: "Scotland", zip: "G1 3JX", lat: 55.85942, lng: -4.25356, tz: "Europe/London" },
      { street: "15 Park Row", city: "Leeds", state: "West Yorkshire", zip: "LS1 5HD", lat: 53.79893, lng: -1.54715, tz: "Europe/London" },
      { street: "24 Corn Street", city: "Bristol", state: "South West England", zip: "BS1 1HQ", lat: 51.45451, lng: -2.59369, tz: "Europe/London" },
      { street: "115 St Mary Street", city: "Cardiff", state: "Wales", zip: "CF10 1DY", lat: 51.47731, lng: -3.17822, tz: "Europe/London" },
    ],
  },
  de: {
    label: "Jerman",
    country: "Germany",
    country_code: "DE",
    currency: "EUR",
    maleFirst: ["Lukas", "Leon", "Finn", "Noah", "Paul", "Jonas", "Felix", "Maximilian", "Julian", "Tim", "Elias", "Ben", "Moritz", "Niklas", "Jan", "Tobias"],
    femaleFirst: ["Emma", "Hannah", "Mia", "Sofia", "Emilia", "Lina", "Anna", "Lea", "Clara", "Marie", "Laura", "Lena", "Julia", "Sarah", "Maja", "Nora"],
    last: ["Mueller", "Schmidt", "Schneider", "Fischer", "Weber", "Meyer", "Wagner", "Becker", "Schulz", "Hoffmann", "Schaefer", "Koch", "Bauer", "Richter", "Klein", "Wolf"],
    phone: () => `+49 17${randInt(0, 9)} ${digits(7)}`,
    addresses: [
      { street: "Friedrichstrasse 43", city: "Berlin", state: "Berlin", zip: "10117", lat: 52.50744, lng: 13.39039, tz: "Europe/Berlin" },
      { street: "Kurfuerstendamm 21", city: "Berlin", state: "Berlin", zip: "10719", lat: 52.50344, lng: 13.32924, tz: "Europe/Berlin" },
      { street: "Marienplatz 8", city: "Munich", state: "Bavaria", zip: "80331", lat: 48.13715, lng: 11.57612, tz: "Europe/Berlin" },
      { street: "Maximilianstrasse 17", city: "Munich", state: "Bavaria", zip: "80539", lat: 48.13911, lng: 11.58245, tz: "Europe/Berlin" },
      { street: "Zeil 106", city: "Frankfurt am Main", state: "Hesse", zip: "60313", lat: 50.11441, lng: 8.68198, tz: "Europe/Berlin" },
      { street: "Jungfernstieg 16", city: "Hamburg", state: "Hamburg", zip: "20354", lat: 53.55353, lng: 9.99271, tz: "Europe/Berlin" },
      { street: "Schildergasse 72", city: "Cologne", state: "North Rhine-Westphalia", zip: "50667", lat: 50.93622, lng: 6.95312, tz: "Europe/Berlin" },
      { street: "Koenigsallee 60", city: "Duesseldorf", state: "North Rhine-Westphalia", zip: "40212", lat: 51.22296, lng: 6.77932, tz: "Europe/Berlin" },
      { street: "Koenigstrasse 26", city: "Stuttgart", state: "Baden-Wuerttemberg", zip: "70173", lat: 48.77845, lng: 9.18001, tz: "Europe/Berlin" },
      { street: "Grimmaische Strasse 25", city: "Leipzig", state: "Saxony", zip: "04109", lat: 51.33969, lng: 12.37673, tz: "Europe/Berlin" },
    ],
  },
  fr: {
    label: "Prancis",
    country: "France",
    country_code: "FR",
    currency: "EUR",
    maleFirst: ["Gabriel", "Leo", "Raphael", "Arthur", "Louis", "Lucas", "Adam", "Jules", "Hugo", "Mael", "Noah", "Liam", "Nathan", "Paul", "Theo", "Antoine"],
    femaleFirst: ["Jade", "Louise", "Emma", "Ambre", "Alice", "Rose", "Anna", "Alba", "Mia", "Lina", "Chloe", "Lea", "Camille", "Manon", "Juliette", "Clara"],
    last: ["Martin", "Bernard", "Thomas", "Petit", "Robert", "Richard", "Durand", "Dubois", "Moreau", "Laurent", "Simon", "Michel", "Lefevre", "Leroy", "Roux", "David"],
    phone: () => `+33 6 ${digits(2)} ${digits(2)} ${digits(2)} ${digits(2)}`,
    addresses: [
      { street: "10 Avenue des Champs-Elysees", city: "Paris", state: "Ile-de-France", zip: "75008", lat: 48.86697, lng: 2.31325, tz: "Europe/Paris" },
      { street: "34 Rue de Rivoli", city: "Paris", state: "Ile-de-France", zip: "75004", lat: 48.85657, lng: 2.35611, tz: "Europe/Paris" },
      { street: "22 Place Bellecour", city: "Lyon", state: "Auvergne-Rhone-Alpes", zip: "69002", lat: 45.75781, lng: 4.83201, tz: "Europe/Paris" },
      { street: "52 La Canebiere", city: "Marseille", state: "Provence-Alpes-Cote d'Azur", zip: "13001", lat: 43.29699, lng: 5.37681, tz: "Europe/Paris" },
      { street: "14 Place du Capitole", city: "Toulouse", state: "Occitanie", zip: "31000", lat: 43.60436, lng: 1.44367, tz: "Europe/Paris" },
      { street: "28 Promenade des Anglais", city: "Nice", state: "Provence-Alpes-Cote d'Azur", zip: "06000", lat: 43.69492, lng: 7.26231, tz: "Europe/Paris" },
      { street: "18 Rue Sainte-Catherine", city: "Bordeaux", state: "Nouvelle-Aquitaine", zip: "33000", lat: 44.84044, lng: -0.57396, tz: "Europe/Paris" },
      { street: "12 Place Kleber", city: "Strasbourg", state: "Grand Est", zip: "67000", lat: 48.58333, lng: 7.74581, tz: "Europe/Paris" },
      { street: "9 Rue de Bethune", city: "Lille", state: "Hauts-de-France", zip: "59000", lat: 50.63455, lng: 3.06324, tz: "Europe/Paris" },
      { street: "4 Place Royale", city: "Nantes", state: "Pays de la Loire", zip: "44000", lat: 47.21431, lng: -1.55832, tz: "Europe/Paris" },
    ],
  },
  nl: {
    label: "Belanda",
    country: "Netherlands",
    country_code: "NL",
    currency: "EUR",
    maleFirst: ["Noah", "Luca", "Lucas", "Sem", "Daan", "Levi", "Milan", "Bram", "Luuk", "Finn", "Mees", "James", "Jesse", "Thijs", "Stijn", "Thomas"],
    femaleFirst: ["Emma", "Julia", "Mila", "Sophie", "Olivia", "Yara", "Saar", "Noor", "Tess", "Zoey", "Sara", "Lotte", "Eva", "Anna", "Fleur", "Evi"],
    last: ["De Jong", "Jansen", "De Vries", "Van den Berg", "Van Dijk", "Bakker", "Visser", "Smit", "Meijer", "De Boer", "Mulder", "De Groot", "Bos", "Vos", "Peters", "Hendriks"],
    phone: () => `+31 6 ${digits(8)}`,
    addresses: [
      { street: "Damrak 1", city: "Amsterdam", state: "North Holland", zip: "1012 LG", lat: 52.37795, lng: 4.89801, tz: "Europe/Amsterdam" },
      { street: "Keizersgracht 452", city: "Amsterdam", state: "North Holland", zip: "1016 GD", lat: 52.36658, lng: 4.88424, tz: "Europe/Amsterdam" },
      { street: "Coolsingel 40", city: "Rotterdam", state: "South Holland", zip: "3011 AD", lat: 51.92286, lng: 4.47892, tz: "Europe/Amsterdam" },
      { street: "Lange Voorhout 74", city: "The Hague", state: "South Holland", zip: "2514 EH", lat: 52.08253, lng: 4.31196, tz: "Europe/Amsterdam" },
      { street: "Oudegracht 167", city: "Utrecht", state: "Utrecht", zip: "3511 AL", lat: 52.09074, lng: 5.12142, tz: "Europe/Amsterdam" },
      { street: "Stratumseind 25", city: "Eindhoven", state: "North Brabant", zip: "5611 EN", lat: 51.43662, lng: 5.47934, tz: "Europe/Amsterdam" },
      { street: "Grote Markt 1", city: "Groningen", state: "Groningen", zip: "9712 HN", lat: 53.21917, lng: 6.56667, tz: "Europe/Amsterdam" },
      { street: "Grote Markt 22", city: "Haarlem", state: "North Holland", zip: "2011 RD", lat: 52.38126, lng: 4.63638, tz: "Europe/Amsterdam" },
      { street: "Vrijthof 47", city: "Maastricht", state: "Limburg", zip: "6211 LE", lat: 50.84898, lng: 5.68818, tz: "Europe/Amsterdam" },
      { street: "Breestraat 91", city: "Leiden", state: "South Holland", zip: "2311 CK", lat: 52.15798, lng: 4.49102, tz: "Europe/Amsterdam" },
    ],
  },
  es: {
    label: "Spanyol",
    country: "Spain",
    country_code: "ES",
    currency: "EUR",
    maleFirst: ["Hugo", "Mateo", "Martin", "Lucas", "Leo", "Daniel", "Alejandro", "Manuel", "Pablo", "Alvaro", "Adrian", "Mario", "Diego", "Javier", "Carlos", "Sergio"],
    femaleFirst: ["Lucia", "Sofia", "Martina", "Maria", "Julia", "Paula", "Valeria", "Emma", "Daniela", "Carla", "Alba", "Noa", "Sara", "Carmen", "Elena", "Claudia"],
    last: ["Garcia", "Rodriguez", "Gonzalez", "Fernandez", "Lopez", "Martinez", "Sanchez", "Perez", "Gomez", "Martin", "Jimenez", "Ruiz", "Hernandez", "Diaz", "Moreno", "Munoz"],
    phone: () => `+34 6${digits(2)} ${digits(3)} ${digits(3)}`,
    addresses: [
      { street: "Paseo de la Castellana 259", city: "Madrid", state: "Community of Madrid", zip: "28046", lat: 40.47741, lng: -3.68816, tz: "Europe/Madrid" },
      { street: "Gran Via 32", city: "Madrid", state: "Community of Madrid", zip: "28013", lat: 40.42018, lng: -3.70428, tz: "Europe/Madrid" },
      { street: "Passeig de Gracia 43", city: "Barcelona", state: "Catalonia", zip: "08007", lat: 41.39170, lng: 2.16492, tz: "Europe/Madrid" },
      { street: "Avinguda Diagonal 532", city: "Barcelona", state: "Catalonia", zip: "08006", lat: 41.39482, lng: 2.15386, tz: "Europe/Madrid" },
      { street: "Calle Colon 20", city: "Valencia", state: "Valencian Community", zip: "46004", lat: 39.46825, lng: -0.37412, tz: "Europe/Madrid" },
      { street: "Avenida de la Constitucion 14", city: "Seville", state: "Andalusia", zip: "41004", lat: 37.38612, lng: -5.99421, tz: "Europe/Madrid" },
      { street: "Calle Marques de Larios 5", city: "Malaga", state: "Andalusia", zip: "29015", lat: 36.71968, lng: -4.42164, tz: "Europe/Madrid" },
      { street: "Gran Via de Don Diego Lopez de Haro 24", city: "Bilbao", state: "Basque Country", zip: "48009", lat: 43.26242, lng: -2.93175, tz: "Europe/Madrid" },
      { street: "Paseo de la Independencia 24", city: "Zaragoza", state: "Aragon", zip: "50004", lat: 41.64995, lng: -0.88321, tz: "Europe/Madrid" },
      { street: "Avinguda de Jaume III 15", city: "Palma", state: "Balearic Islands", zip: "07012", lat: 39.57242, lng: 2.64611, tz: "Europe/Madrid" },
    ],
  },
  it: {
    label: "Italia",
    country: "Italy",
    country_code: "IT",
    currency: "EUR",
    maleFirst: ["Leonardo", "Francesco", "Alessandro", "Lorenzo", "Mattia", "Andrea", "Gabriele", "Tommaso", "Riccardo", "Edoardo", "Matteo", "Marco", "Luca", "Davide", "Simone", "Federico"],
    femaleFirst: ["Sofia", "Aurora", "Giulia", "Ginevra", "Beatrice", "Alice", "Vittoria", "Emma", "Ludovica", "Matilde", "Chiara", "Anna", "Sara", "Elena", "Martina", "Greta"],
    last: ["Rossi", "Russo", "Ferrari", "Esposito", "Bianchi", "Romano", "Colombo", "Ricci", "Marino", "Greco", "Bruno", "Gallo", "Conti", "De Luca", "Mancini", "Costa"],
    phone: () => `+39 3${digits(2)} ${digits(3)} ${digits(4)}`,
    addresses: [
      { street: "Via del Corso 184", city: "Rome", state: "Lazio", zip: "00186", lat: 41.89941, lng: 12.48126, tz: "Europe/Rome" },
      { street: "Via Veneto 89", city: "Rome", state: "Lazio", zip: "00187", lat: 41.90685, lng: 12.48881, tz: "Europe/Rome" },
      { street: "Piazza del Duomo 1", city: "Milan", state: "Lombardy", zip: "20122", lat: 45.46421, lng: 9.19002, tz: "Europe/Rome" },
      { street: "Corso Buenos Aires 33", city: "Milan", state: "Lombardy", zip: "20124", lat: 45.47921, lng: 9.21022, tz: "Europe/Rome" },
      { street: "Via Tornabuoni 15", city: "Florence", state: "Tuscany", zip: "50123", lat: 43.77171, lng: 11.25122, tz: "Europe/Rome" },
      { street: "Via Toledo 156", city: "Naples", state: "Campania", zip: "80134", lat: 40.84336, lng: 14.24912, tz: "Europe/Rome" },
      { street: "Via Roma 255", city: "Turin", state: "Piedmont", zip: "10123", lat: 45.06633, lng: 7.68151, tz: "Europe/Rome" },
      { street: "Via Indipendenza 54", city: "Bologna", state: "Emilia-Romagna", zip: "40121", lat: 44.49922, lng: 11.34352, tz: "Europe/Rome" },
      { street: "San Marco 112", city: "Venice", state: "Veneto", zip: "30124", lat: 45.43416, lng: 12.33878, tz: "Europe/Rome" },
      { street: "Via XX Settembre 30", city: "Genoa", state: "Liguria", zip: "16121", lat: 44.40565, lng: 8.93812, tz: "Europe/Rome" },
    ],
  },
  jp: {
    label: "Jepang",
    country: "Japan",
    country_code: "JP",
    currency: "JPY",
    maleFirst: ["Haruto", "Ren", "Yuto", "Sota", "Kaito", "Minato", "Riku", "Takumi", "Kenji", "Daiki", "Shota", "Yuki", "Kenta", "Naoki", "Ryota", "Kazuki", "Tatsuya", "Hiroshi"],
    femaleFirst: ["Yui", "Hina", "Aoi", "Sakura", "Mio", "Rin", "Haruka", "Mei", "Nanami", "Yuna", "Koharu", "Akari", "Ayaka", "Misaki", "Sora", "Kanon", "Natsuki", "Honoka"],
    last: ["Sato", "Suzuki", "Takahashi", "Tanaka", "Watanabe", "Ito", "Yamamoto", "Nakamura", "Kobayashi", "Kato", "Yoshida", "Yamada", "Sasaki", "Yamaguchi", "Matsumoto", "Inoue"],
    phone: () => `+81 90-${digits(4)}-${digits(4)}`,
    addresses: [
      { street: "2-24-12 Shibuya, Shibuya-ku", city: "Tokyo", state: "Tokyo", zip: "150-6190", lat: 35.65851, lng: 139.70134, tz: "Asia/Tokyo" },
      { street: "1-9-1 Marunouchi, Chiyoda-ku", city: "Tokyo", state: "Tokyo", zip: "100-0005", lat: 35.68124, lng: 139.76712, tz: "Asia/Tokyo" },
      { street: "3-14-1 Shinjuku, Shinjuku-ku", city: "Tokyo", state: "Tokyo", zip: "160-0022", lat: 35.69158, lng: 139.70462, tz: "Asia/Tokyo" },
      { street: "4-6-16 Ginza, Chuo-ku", city: "Tokyo", state: "Tokyo", zip: "104-0061", lat: 35.67122, lng: 139.76652, tz: "Asia/Tokyo" },
      { street: "3-1-1 Umeda, Kita-ku", city: "Osaka", state: "Osaka", zip: "530-8202", lat: 34.70249, lng: 135.49595, tz: "Asia/Tokyo" },
      { street: "1-7-1 Namba, Chuo-ku", city: "Osaka", state: "Osaka", zip: "542-0076", lat: 34.66482, lng: 135.50154, tz: "Asia/Tokyo" },
      { street: "901 Higashishiokoji Kamadonocho, Shimogyo-ku", city: "Kyoto", state: "Kyoto", zip: "600-8216", lat: 34.98585, lng: 135.75877, tz: "Asia/Tokyo" },
      { street: "1-1-4 Meieki, Nakamura-ku", city: "Nagoya", state: "Aichi", zip: "450-6001", lat: 35.17092, lng: 136.88154, tz: "Asia/Tokyo" },
      { street: "1-1 Hakataekichuogai, Hakata-ku", city: "Fukuoka", state: "Fukuoka", zip: "812-0012", lat: 33.58973, lng: 130.42073, tz: "Asia/Tokyo" },
      { street: "2-16-1 Minatomirai, Nishi-ku", city: "Yokohama", state: "Kanagawa", zip: "220-0012", lat: 35.45674, lng: 139.63274, tz: "Asia/Tokyo" },
      { street: "2-5 Kita 5-jo Nishi, Chuo-ku", city: "Sapporo", state: "Hokkaido", zip: "060-0005", lat: 43.06866, lng: 141.35076, tz: "Asia/Tokyo" },
      { street: "1-1-1 Central, Aoba-ku", city: "Sendai", state: "Miyagi", zip: "980-0021", lat: 38.26014, lng: 140.88242, tz: "Asia/Tokyo" },
    ],
  },
  kr: {
    label: "Korea Selatan",
    country: "South Korea",
    country_code: "KR",
    currency: "KRW",
    maleFirst: ["Minjun", "Seojun", "Doyun", "Siwoo", "Jiwon", "Hyunwoo", "Jihoon", "Junseo", "Seungmin", "Taehyun", "Jaehyun", "Donghyun", "Sungmin", "Yechan", "Jinhyeong", "Gunwoo"],
    femaleFirst: ["Seoyeon", "Seoyun", "Jiwoo", "Haerin", "Minji", "Soojin", "Yuna", "Jisoo", "Chaeyoung", "Eunbi", "Hayeon", "Dabin", "Nayeon", "Sumin", "Yerim", "Jihye"],
    last: ["Kim", "Lee", "Park", "Choi", "Jung", "Kang", "Cho", "Yoon", "Jang", "Lim", "Han", "Oh", "Seo", "Shin", "Kwon", "Hwang"],
    phone: () => `+82 10-${digits(4)}-${digits(4)}`,
    addresses: [
      { street: "396 Gangnam-daero, Gangnam-gu", city: "Seoul", state: "Seoul", zip: "06232", lat: 37.49795, lng: 127.02762, tz: "Asia/Seoul" },
      { street: "152 Teheran-ro, Gangnam-gu", city: "Seoul", state: "Seoul", zip: "06236", lat: 37.50062, lng: 127.03645, tz: "Asia/Seoul" },
      { street: "110 Sejong-daero, Jung-gu", city: "Seoul", state: "Seoul", zip: "04524", lat: 37.56654, lng: 126.97797, tz: "Asia/Seoul" },
      { street: "300 Olympic-ro, Songpa-gu", city: "Seoul", state: "Seoul", zip: "05551", lat: 37.51256, lng: 127.10254, tz: "Asia/Seoul" },
      { street: "160 Yanghwa-ro, Mapo-gu", city: "Seoul", state: "Seoul", zip: "04050", lat: 37.55678, lng: 126.92368, tz: "Asia/Seoul" },
      { street: "35 Centumnam-daero, Haeundae-gu", city: "Busan", state: "Busan", zip: "48058", lat: 35.16889, lng: 129.12961, tz: "Asia/Seoul" },
      { street: "272 Gonghang-ro, Jung-gu", city: "Incheon", state: "Incheon", zip: "22382", lat: 37.44925, lng: 126.45141, tz: "Asia/Seoul" },
      { street: "161 Dongdaegu-ro, Dong-gu", city: "Daegu", state: "Daegu", zip: "41229", lat: 35.87966, lng: 128.62853, tz: "Asia/Seoul" },
      { street: "215 Jungang-ro, Dong-gu", city: "Daejeon", state: "Daejeon", zip: "34618", lat: 36.33249, lng: 127.43421, tz: "Asia/Seoul" },
      { street: "929 Hyowon-ro, Paldal-gu", city: "Suwon", state: "Gyeonggi-do", zip: "16455", lat: 37.26596, lng: 127.00011, tz: "Asia/Seoul" },
    ],
  },
  cn: {
    label: "China",
    country: "China",
    country_code: "CN",
    currency: "CNY",
    maleFirst: ["Wei", "Hao", "Jun", "Lei", "Ming", "Zhiqiang", "Jian", "Peng", "Tao", "Bo", "Yu", "Zihan", "Haoran", "Chen", "Kaitian", "Yichen"],
    femaleFirst: ["Fang", "Jing", "Li", "Min", "Yan", "Xin", "Yuqi", "Zixuan", "Meng", "Yuhan", "Qing", "Xinyi", "Ruoxi", "Shuhan", "Ying", "Mei"],
    last: ["Wang", "Li", "Zhang", "Liu", "Chen", "Yang", "Huang", "Zhao", "Wu", "Zhou", "Xu", "Sun", "Ma", "Zhu", "Hu", "Guo"],
    phone: () => `+86 13${randInt(0, 9)}-${digits(4)}-${digits(4)}`,
    addresses: [
      { street: "1 Jianguomenwai Avenue, Chaoyang District", city: "Beijing", state: "Beijing", zip: "100004", lat: 39.90872, lng: 116.45849, tz: "Asia/Shanghai" },
      { street: "267 Wangfujing Street, Dongcheng District", city: "Beijing", state: "Beijing", zip: "100006", lat: 39.91416, lng: 116.41096, tz: "Asia/Shanghai" },
      { street: "100 Century Avenue, Pudong New Area", city: "Shanghai", state: "Shanghai", zip: "200120", lat: 31.23482, lng: 121.50763, tz: "Asia/Shanghai" },
      { street: "1266 Nanjing West Road, Jing'an District", city: "Shanghai", state: "Shanghai", zip: "200040", lat: 31.22866, lng: 121.45261, tz: "Asia/Shanghai" },
      { street: "6008 Shennan Boulevard, Futian District", city: "Shenzhen", state: "Guangdong", zip: "518038", lat: 22.54310, lng: 114.05787, tz: "Asia/Shanghai" },
      { street: "222 Tianhe Road, Tianhe District", city: "Guangzhou", state: "Guangdong", zip: "510620", lat: 23.13384, lng: 113.32491, tz: "Asia/Shanghai" },
      { street: "88 Yan'an Road, Shangcheng District", city: "Hangzhou", state: "Zhejiang", zip: "310002", lat: 30.25122, lng: 120.16311, tz: "Asia/Shanghai" },
      { street: "199 Jinjiang Road, Jinjiang District", city: "Chengdu", state: "Sichuan", zip: "610016", lat: 30.65423, lng: 104.08152, tz: "Asia/Shanghai" },
      { street: "18 Zhongshan Road, Xuanwu District", city: "Nanjing", state: "Jiangsu", zip: "210005", lat: 32.04388, lng: 118.78442, tz: "Asia/Shanghai" },
      { street: "192 Jiefang Avenue, Jianghan District", city: "Wuhan", state: "Hubei", zip: "430022", lat: 30.58435, lng: 114.27337, tz: "Asia/Shanghai" },
    ],
  },
  sg: {
    label: "Singapura",
    country: "Singapore",
    country_code: "SG",
    currency: "SGD",
    maleFirst: ["Wei Ming", "Junjie", "Zhi Hao", "Marcus", "Ryan", "Bryan", "Darren", "Daniel", "Arjun", "Hafiz", "Ethan", "Kenneth", "Sean", "Kelvin", "Gabriel", "Nicholas"],
    femaleFirst: ["Xin Yi", "Jia Hui", "Chloe", "Rachel", "Cheryl", "Amanda", "Aisyah", "Nurul", "Priya", "Nicole", "Melissa", "Stephanie", "Siti", "Grace", "Hannah", "Joanne"],
    last: ["Tan", "Lim", "Lee", "Ng", "Ong", "Wong", "Goh", "Chua", "Chan", "Koh", "Teo", "Ang", "Yeo", "Ho", "Low", "Sim"],
    phone: () => `+65 ${randInt(8, 9)}${digits(3)} ${digits(4)}`,
    addresses: [
      { street: "10 Bayfront Avenue", city: "Singapore", state: "Central Region", zip: "018956", lat: 1.28341, lng: 103.86072, tz: "Asia/Singapore" },
      { street: "2 Orchard Turn", city: "Singapore", state: "Central Region", zip: "238801", lat: 1.30402, lng: 103.83199, tz: "Asia/Singapore" },
      { street: "1 Raffles Place", city: "Singapore", state: "Central Region", zip: "048616", lat: 1.28443, lng: 103.85118, tz: "Asia/Singapore" },
      { street: "3 Temasek Boulevard", city: "Singapore", state: "Central Region", zip: "038983", lat: 1.29504, lng: 103.85862, tz: "Asia/Singapore" },
      { street: "1 HarbourFront Walk", city: "Singapore", state: "Southern Islands", zip: "098585", lat: 1.26438, lng: 103.82221, tz: "Asia/Singapore" },
      { street: "80 Airport Boulevard", city: "Singapore", state: "East Region", zip: "819642", lat: 1.35917, lng: 103.98944, tz: "Asia/Singapore" },
      { street: "10 Tampines Central 1", city: "Singapore", state: "East Region", zip: "529536", lat: 1.35412, lng: 103.94481, tz: "Asia/Singapore" },
      { street: "50 Jurong Gateway Road", city: "Singapore", state: "West Region", zip: "608549", lat: 1.33315, lng: 103.74337, tz: "Asia/Singapore" },
      { street: "900 South Woodlands Drive", city: "Singapore", state: "North Region", zip: "730900", lat: 1.43502, lng: 103.78641, tz: "Asia/Singapore" },
      { street: "23 Serangoon Central", city: "Singapore", state: "North-East Region", zip: "556083", lat: 1.35048, lng: 103.87228, tz: "Asia/Singapore" },
    ],
  },
  my: {
    label: "Malaysia",
    country: "Malaysia",
    country_code: "MY",
    currency: "MYR",
    maleFirst: ["Amirul", "Hafiz", "Daniel", "Farhan", "Adam", "Irfan", "Syafiq", "Wei Jie", "Jun Hao", "Arvind", "Aiman", "Zul", "Harith", "Danish", "Hakim", "Faiz"],
    femaleFirst: ["Nurul", "Aisyah", "Siti", "Farah", "Amira", "Nadia", "Mei Ling", "Xin Yi", "Priya", "Hana", "Puteri", "Sofia", "Liyana", "Zara", "Balqis", "Anis"],
    last: ["Abdullah", "Rahman", "Ismail", "Tan", "Lim", "Lee", "Wong", "Ahmad", "Ibrahim", "Hassan", "Razak", "Yusof", "Subramaniam", "Krishnan", "Zainal", "Omar"],
    phone: () => `+60 1${randInt(1, 9)}-${digits(3)} ${digits(4)}`,
    addresses: [
      { street: "Jalan Ampang, Kuala Lumpur City Centre", city: "Kuala Lumpur", state: "Kuala Lumpur", zip: "50088", lat: 3.15792, lng: 101.71161, tz: "Asia/Kuala_Lumpur" },
      { street: "168 Jalan Bukit Bintang", city: "Kuala Lumpur", state: "Kuala Lumpur", zip: "55100", lat: 3.14897, lng: 101.71331, tz: "Asia/Kuala_Lumpur" },
      { street: "3 Jalan PJU 7/3, Mutiara Damansara", city: "Petaling Jaya", state: "Selangor", zip: "47810", lat: 3.15654, lng: 101.61142, tz: "Asia/Kuala_Lumpur" },
      { street: "Persiaran Multimedia, Cyber 6", city: "Cyberjaya", state: "Selangor", zip: "63000", lat: 2.92131, lng: 101.65593, tz: "Asia/Kuala_Lumpur" },
      { street: "179 Jalan Penang", city: "George Town", state: "Penang", zip: "10000", lat: 5.41452, lng: 100.32924, tz: "Asia/Kuala_Lumpur" },
      { street: "106 Jalan Wong Ah Fook", city: "Johor Bahru", state: "Johor", zip: "80000", lat: 1.46184, lng: 103.76342, tz: "Asia/Kuala_Lumpur" },
      { street: "Jalan Merdeka, Banda Hilir", city: "Melaka", state: "Melaka", zip: "75000", lat: 2.18959, lng: 102.25008, tz: "Asia/Kuala_Lumpur" },
      { street: "1 Jalan Tun Fuad Stephens", city: "Kota Kinabalu", state: "Sabah", zip: "88000", lat: 5.98041, lng: 116.07346, tz: "Asia/Kuching" },
      { street: "Jalan Tunku Abdul Rahman", city: "Kuching", state: "Sarawak", zip: "93100", lat: 1.55721, lng: 110.35141, tz: "Asia/Kuching" },
      { street: "2 Jalan Sultan Idris Shah", city: "Ipoh", state: "Perak", zip: "30000", lat: 4.59748, lng: 101.09010, tz: "Asia/Kuala_Lumpur" },
    ],
  },
  th: {
    label: "Thailand",
    country: "Thailand",
    country_code: "TH",
    currency: "THB",
    maleFirst: ["Somchai", "Nattapong", "Kittisak", "Pongsakorn", "Tanawat", "Chanon", "Thanapol", "Anan", "Kritsada", "Supachai", "Prasert", "Worachai", "Teerapat", "Saran", "Niran", "Pichai"],
    femaleFirst: ["Nattaya", "Ploy", "Pimchanok", "Kannika", "Siriporn", "Supaporn", "Waraporn", "Lalita", "Anchalee", "Kanya", "Sasitorn", "Chutima", "Narin", "Tippawan", "Rattana", "Mali"],
    last: ["Srisai", "Chanthaburi", "Wongsuwan", "Charoenkul", "Rattanakorn", "Pattana", "Suksawat", "Kongkaew", "Boonmee", "Somsri", "Wattana", "Saetang", "Thongchai", "Phanich", "Kaewwong", "Prasit"],
    phone: () => `+66 ${randInt(8, 9)}${digits(1)}-${digits(3)}-${digits(4)}`,
    addresses: [
      { street: "991 Rama I Road, Pathum Wan", city: "Bangkok", state: "Bangkok", zip: "10330", lat: 13.74663, lng: 100.53474, tz: "Asia/Bangkok" },
      { street: "689 Sukhumvit Road, Watthana", city: "Bangkok", state: "Bangkok", zip: "10110", lat: 13.73082, lng: 100.56951, tz: "Asia/Bangkok" },
      { street: "191 Silom Road, Bang Rak", city: "Bangkok", state: "Bangkok", zip: "10500", lat: 13.72792, lng: 100.53421, tz: "Asia/Bangkok" },
      { street: "299 Charoen Nakhon Road, Khlong San", city: "Bangkok", state: "Bangkok", zip: "10600", lat: 13.72672, lng: 100.51034, tz: "Asia/Bangkok" },
      { street: "2 Huay Kaew Road, Suthep", city: "Chiang Mai", state: "Chiang Mai", zip: "50200", lat: 18.79958, lng: 98.96753, tz: "Asia/Bangkok" },
      { street: "181 Rat Uthit 200 Pee Road, Patong", city: "Phuket", state: "Phuket", zip: "83150", lat: 7.89134, lng: 98.29886, tz: "Asia/Bangkok" },
      { street: "333 Moo 9, Nong Prue, Bang Lamung", city: "Pattaya", state: "Chonburi", zip: "20150", lat: 12.93471, lng: 100.88342, tz: "Asia/Bangkok" },
      { street: "123 Mittraphap Road, Nai Mueang", city: "Khon Kaen", state: "Khon Kaen", zip: "40000", lat: 16.43219, lng: 102.82362, tz: "Asia/Bangkok" },
      { street: "90 Phetkasem Road, Hat Yai", city: "Hat Yai", state: "Songkhla", zip: "90110", lat: 7.00865, lng: 100.47468, tz: "Asia/Bangkok" },
      { street: "1242 Mittraphap Road, Nai Mueang", city: "Nakhon Ratchasima", state: "Nakhon Ratchasima", zip: "30000", lat: 14.97990, lng: 102.09777, tz: "Asia/Bangkok" },
    ],
  },
  au: {
    label: "Australia",
    country: "Australia",
    country_code: "AU",
    currency: "AUD",
    maleFirst: ["Oliver", "Jack", "William", "Noah", "Thomas", "Lachlan", "Cooper", "Liam", "Harrison", "Samuel", "Charlie", "Max", "Ethan", "Archer", "Oscar", "Leo"],
    femaleFirst: ["Charlotte", "Olivia", "Amelia", "Isla", "Mia", "Ava", "Grace", "Chloe", "Willow", "Matilda", "Sophie", "Harper", "Ruby", "Sienna", "Zoe", "Evie"],
    last: ["Smith", "Jones", "Williams", "Brown", "Wilson", "Taylor", "Morton", "White", "Martin", "Anderson", "Thompson", "Nguyen", "Walker", "Harris", "Ryan", "Campbell"],
    phone: () => `+61 4${digits(2)} ${digits(3)} ${digits(3)}`,
    addresses: [
      { street: "488 George Street", city: "Sydney", state: "New South Wales", zip: "2000", lat: -33.87195, lng: 151.20671, tz: "Australia/Sydney" },
      { street: "200 Barangaroo Avenue", city: "Sydney", state: "New South Wales", zip: "2000", lat: -33.86442, lng: 151.20182, tz: "Australia/Sydney" },
      { street: "320 Flinders Street", city: "Melbourne", state: "Victoria", zip: "3000", lat: -37.81827, lng: 144.96472, tz: "Australia/Melbourne" },
      { street: "211 La Trobe Street", city: "Melbourne", state: "Victoria", zip: "3000", lat: -37.81022, lng: 144.96281, tz: "Australia/Melbourne" },
      { street: "171 Queen Street", city: "Brisbane", state: "Queensland", zip: "4000", lat: -27.46941, lng: 153.02531, tz: "Australia/Brisbane" },
      { street: "140 St Georges Terrace", city: "Perth", state: "Western Australia", zip: "6000", lat: -31.95472, lng: 115.85513, tz: "Australia/Perth" },
      { street: "100 King William Street", city: "Adelaide", state: "South Australia", zip: "5000", lat: -34.92613, lng: 138.59985, tz: "Australia/Adelaide" },
      { street: "148 Bunda Street", city: "Canberra", state: "Australian Capital Territory", zip: "2601", lat: -35.27885, lng: 149.13254, tz: "Australia/Sydney" },
      { street: "110 Liverpool Street", city: "Hobart", state: "Tasmania", zip: "7000", lat: -42.88214, lng: 147.32719, tz: "Australia/Hobart" },
      { street: "40 Cavill Avenue, Surfers Paradise", city: "Gold Coast", state: "Queensland", zip: "4217", lat: -28.00237, lng: 153.42854, tz: "Australia/Brisbane" },
    ],
  },
  ca: {
    label: "Kanada",
    country: "Canada",
    country_code: "CA",
    currency: "CAD",
    maleFirst: ["Liam", "Noah", "Jackson", "Lucas", "Benjamin", "Oliver", "Ethan", "Nathan", "William", "Logan", "Leo", "Owen", "Gabriel", "Samuel", "Thomas", "Caleb"],
    femaleFirst: ["Olivia", "Emma", "Charlotte", "Amelia", "Sophia", "Chloe", "Maya", "Ava", "Alice", "Hannah", "Zoe", "Emily", "Claire", "Grace", "Abigail", "Mila"],
    last: ["Smith", "Brown", "Tremblay", "Martin", "Roy", "Gagnon", "Lee", "Wilson", "Johnson", "MacDonald", "Taylor", "Campbell", "Anderson", "Leblanc", "Bouchard", "Gauthier"],
    phone: () => `+1 (${pick(["416", "647", "604", "514", "403", "613"])}) ${randInt(200, 999)}-${digits(4)}`,
    addresses: [
      { street: "290 Bremner Boulevard", city: "Toronto", state: "Ontario", zip: "M5V 3L9", lat: 43.64257, lng: -79.38706, tz: "America/Toronto" },
      { street: "220 Yonge Street", city: "Toronto", state: "Ontario", zip: "M5B 2H1", lat: 43.65444, lng: -79.38070, tz: "America/Toronto" },
      { street: "1055 Canada Place", city: "Vancouver", state: "British Columbia", zip: "V6C 0C3", lat: 49.28882, lng: -123.11112, tz: "America/Vancouver" },
      { street: "701 West Georgia Street", city: "Vancouver", state: "British Columbia", zip: "V7Y 1G5", lat: 49.28336, lng: -123.11808, tz: "America/Vancouver" },
      { street: "800 Rue de la Gauchetiere Ouest", city: "Montreal", state: "Quebec", zip: "H5A 1K6", lat: 45.49982, lng: -73.56534, tz: "America/Toronto" },
      { street: "111 Wellington Street", city: "Ottawa", state: "Ontario", zip: "K1A 0A9", lat: 45.42359, lng: -75.70093, tz: "America/Toronto" },
      { street: "101 9th Avenue SW", city: "Calgary", state: "Alberta", zip: "T2P 1J9", lat: 51.04427, lng: -114.06309, tz: "America/Edmonton" },
      { street: "10235 101 Street NW", city: "Edmonton", state: "Alberta", zip: "T5J 3G1", lat: 53.54354, lng: -113.49451, tz: "America/Edmonton" },
      { street: "155 Carlton Street", city: "Winnipeg", state: "Manitoba", zip: "R3C 3H8", lat: 49.89262, lng: -97.14369, tz: "America/Winnipeg" },
      { street: "1650 Upper Water Street", city: "Halifax", state: "Nova Scotia", zip: "B3J 2S9", lat: 44.64876, lng: -63.57524, tz: "America/Halifax" },
    ],
  },
  br: {
    label: "Brasil",
    country: "Brazil",
    country_code: "BR",
    currency: "BRL",
    maleFirst: ["Miguel", "Arthur", "Gael", "Heitor", "Theo", "Davi", "Gabriel", "Bernardo", "Samuel", "Joao", "Pedro", "Lucas", "Matheus", "Rafael", "Gustavo", "Felipe"],
    femaleFirst: ["Helena", "Alice", "Laura", "Maria", "Sophia", "Manuela", "Maite", "Liz", "Cecilia", "Isabella", "Luisa", "Eloa", "Julia", "Valentina", "Beatriz", "Mariana"],
    last: ["Silva", "Santos", "Oliveira", "Souza", "Rodrigues", "Ferreira", "Alves", "Pereira", "Lima", "Gomes", "Costa", "Ribeiro", "Martins", "Carvalho", "Almeida", "Lopes"],
    phone: () => `+55 ${pick(["11", "21", "31", "41", "51", "61"])} 9${digits(4)}-${digits(4)}`,
    addresses: [
      { street: "Avenida Paulista 1578", city: "Sao Paulo", state: "Sao Paulo", zip: "01310-200", lat: -23.56141, lng: -46.65588, tz: "America/Sao_Paulo" },
      { street: "Avenida Brigadeiro Faria Lima 3477", city: "Sao Paulo", state: "Sao Paulo", zip: "04538-133", lat: -23.58684, lng: -46.68214, tz: "America/Sao_Paulo" },
      { street: "Avenida Atlantica 1702", city: "Rio de Janeiro", state: "Rio de Janeiro", zip: "22021-001", lat: -22.96944, lng: -43.18012, tz: "America/Sao_Paulo" },
      { street: "Avenida Rio Branco 156", city: "Rio de Janeiro", state: "Rio de Janeiro", zip: "20040-901", lat: -22.90685, lng: -43.17791, tz: "America/Sao_Paulo" },
      { street: "Setor Comercial Sul Quadra 6", city: "Brasilia", state: "Distrito Federal", zip: "70306-900", lat: -15.79751, lng: -47.89188, tz: "America/Sao_Paulo" },
      { street: "Avenida Afonso Pena 1500", city: "Belo Horizonte", state: "Minas Gerais", zip: "30130-921", lat: -19.92450, lng: -43.93524, tz: "America/Sao_Paulo" },
      { street: "Rua XV de Novembro 700", city: "Curitiba", state: "Parana", zip: "80020-310", lat: -25.42959, lng: -49.26714, tz: "America/Sao_Paulo" },
      { street: "Avenida Borges de Medeiros 500", city: "Porto Alegre", state: "Rio Grande do Sul", zip: "90020-022", lat: -30.02985, lng: -51.22866, tz: "America/Sao_Paulo" },
      { street: "Avenida Sete de Setembro 1230", city: "Salvador", state: "Bahia", zip: "40060-001", lat: -12.98225, lng: -38.51742, tz: "America/Bahia" },
      { street: "Avenida Boa Viagem 4200", city: "Recife", state: "Pernambuco", zip: "51021-000", lat: -8.12824, lng: -34.89921, tz: "America/Recife" },
    ],
  },
  ae: {
    label: "Uni Emirat Arab",
    country: "United Arab Emirates",
    country_code: "AE",
    currency: "AED",
    maleFirst: ["Mohammed", "Omar", "Ali", "Zayed", "Rashid", "Ahmed", "Khalid", "Saeed", "Hamdan", "Tariq", "Faisal", "Sultan", "Mansoor", "Youssef", "Nasser", "Kareem"],
    femaleFirst: ["Fatima", "Mariam", "Aisha", "Noura", "Sara", "Hessa", "Shamma", "Amna", "Latifa", "Meera", "Reem", "Alia", "Dana", "Salma", "Noor", "Layla"],
    last: ["Al Maktoum", "Al Nahyan", "Al Mansoori", "Al Ketbi", "Al Suwaidi", "Al Shamsi", "Al Mazrouei", "Al Nuaimi", "Al Zaabi", "Al Dhaheri", "Al Hashimi", "Al Falasi", "Al Qasimi", "Al Marri", "Al Muhairi", "Al Balushi"],
    phone: () => `+971 5${randInt(0, 8)} ${digits(3)} ${digits(4)}`,
    addresses: [
      { street: "1 Sheikh Mohammed bin Rashid Boulevard, Downtown Dubai", city: "Dubai", state: "Dubai", zip: "00000", lat: 25.19720, lng: 55.27438, tz: "Asia/Dubai" },
      { street: "Sheikh Zayed Road, Trade Centre 2", city: "Dubai", state: "Dubai", zip: "00000", lat: 25.21911, lng: 55.28061, tz: "Asia/Dubai" },
      { street: "Dubai Marina Walk, Marsa Dubai", city: "Dubai", state: "Dubai", zip: "00000", lat: 25.07725, lng: 55.13942, tz: "Asia/Dubai" },
      { street: "Jumeirah Beach Road, Jumeirah 1", city: "Dubai", state: "Dubai", zip: "00000", lat: 25.22862, lng: 55.25841, tz: "Asia/Dubai" },
      { street: "Al Maryah Island, Abu Dhabi Global Market Square", city: "Abu Dhabi", state: "Abu Dhabi", zip: "00000", lat: 24.50036, lng: 54.38951, tz: "Asia/Dubai" },
      { street: "Corniche Road West, Al Bateen", city: "Abu Dhabi", state: "Abu Dhabi", zip: "00000", lat: 24.47639, lng: 54.34222, tz: "Asia/Dubai" },
      { street: "Yas Island, Yas Leisure Drive", city: "Abu Dhabi", state: "Abu Dhabi", zip: "00000", lat: 24.48872, lng: 54.60754, tz: "Asia/Dubai" },
      { street: "Corniche Street, Al Majaz 2", city: "Sharjah", state: "Sharjah", zip: "00000", lat: 25.32924, lng: 55.38862, tz: "Asia/Dubai" },
      { street: "Al Ittihad Street, Al Rashidiya 1", city: "Ajman", state: "Ajman", zip: "00000", lat: 25.40522, lng: 55.44881, tz: "Asia/Dubai" },
      { street: "Al Muntasir Road, Al Nakheel", city: "Ras Al Khaimah", state: "Ras Al Khaimah", zip: "00000", lat: 25.78953, lng: 55.94320, tz: "Asia/Dubai" },
    ],
  },
};

const REAL_REGION_CODES = Object.keys(REGION_DATA);

export const normalizeRegion = (raw) => {
  const code = String(raw || "random").trim().toLowerCase();
  if (code === "random" || code === "all" || code === "worldwide") return "random";
  if (code === "eu" || code === "europe") return "eu";
  return REGION_DATA[code] ? code : "random";
};

export const generatePersona = (requestedRegion = "random") => {
  const norm = normalizeRegion(requestedRegion);
  const region = norm === "random"
    ? pick(REAL_REGION_CODES)
    : (norm === "eu" ? pick(EU_SUBREGIONS) : norm);
  const spec = REGION_DATA[region];
  const gender = randInt(0, 1) === 0 ? "Male" : "Female";
  const first = pick(gender === "Male" ? spec.maleFirst : spec.femaleFirst);
  const last = pick(spec.last);
  const fullName = `${first} ${last}`;
  const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const username = `${slug(first) || "user"}${slug(last).slice(0, 8)}${randInt(10, 999)}`;
  const year = randInt(1978, 2003);
  const month = randInt(1, 12);
  const day = randInt(1, 28);
  const dob = `${year}-${pad2(month)}-${pad2(day)}`;
  const loc = pick(spec.addresses);
  const phone = spec.phone();

  return {
    region,
    region_label: spec.label,
    first_name: first,
    last_name: last,
    full_name: fullName,
    username,
    gender,
    dob,
    phone,
    street: loc.street,
    city: loc.city,
    state: loc.state,
    zip: loc.zip,
    country: spec.country,
    country_code: spec.country_code,
    timezone: loc.tz,
    currency: spec.currency,
    lat: loc.lat,
    lng: loc.lng,
    maps_url: `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`,
  };
};

export const localPartFromPersona = (persona) => {
  const slug = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 12);
  const f = slug(persona?.first_name) || "user";
  const l = slug(persona?.last_name) || "mail";
  return `${f}.${l}${randInt(10, 999)}`;
};

export const generateFixedPassword = (len = 14) => {
  const targetLen = Math.max(12, Math.floor(Number(len) || 14));
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const nums = "23456789";
  const syms = "!@";
  const all = upper + lower + nums + syms;
  const pickRand = new Uint32Array(targetLen);
  crypto.getRandomValues(pickRand);
  const chars = [
    upper[pickRand[0] % upper.length],
    upper[pickRand[1] % upper.length],
    lower[pickRand[2] % lower.length],
    lower[pickRand[3] % lower.length],
    nums[pickRand[4] % nums.length],
    nums[pickRand[5] % nums.length],
    "!",
    "@",
  ];
  for (let i = chars.length; i < targetLen; i++) {
    chars.push(all[pickRand[i] % all.length]);
  }
  const shuffleRand = new Uint32Array(chars.length);
  crypto.getRandomValues(shuffleRand);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = shuffleRand[i] % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join("");
};

export const parsePersonaJson = (raw) => {
  if (!raw || typeof raw !== "string") return null;
  try {
    const obj = JSON.parse(raw);
    return obj && typeof obj === "object" && obj.full_name ? obj : null;
  } catch {
    return null;
  }
};
