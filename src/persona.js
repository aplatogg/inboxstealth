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
    maleFirst: [
      "Aditya", "Bagas", "Bima", "Dimas", "Fajar", "Galih", "Hendra", "Ilham", "Kurniawan", "Naufal",
      "Rafi", "Rizky", "Satria", "Teguh", "Yusuf", "Zaki", "Bayu", "Reza", "Kevin", "Arif",
      "Agung", "Akbar", "Alif", "Andika", "Angga", "Anwar", "Ardi", "Arief", "Arman", "Arya",
      "Bambang", "Bastian", "Budi", "Cahyo", "Damar", "Danang", "Dani", "Darmawan", "Dedi", "Denny",
      "Dika", "Dodi", "Eko", "Fadli", "Fahmi", "Farhan", "Fauzan", "Fikri", "Firman", "Gilang",
      "Gunawan", "Hadi", "Hafiz", "Hakim", "Hanif", "Haris", "Hartono", "Hasan", "Heru", "Ihsan",
      "Ikhsan", "Imam", "Indra", "Iqbal", "Irfan", "Iwan", "Joko", "Kemal", "Lukman", "Luthfi",
      "Mahdi", "Maulana", "Panji", "Prasetyo", "Putra", "Raditya", "Rahmat", "Rama", "Rangga", "Rendi",
      "Ridwan", "Rivaldi", "Rizal", "Rudi", "Surya", "Syahrul", "Taufik", "Wahyu", "Wibowo", "Yoga"
    ],
    femaleFirst: [
      "Alya", "Anisa", "Citra", "Dewi", "Fitri", "Intan", "Kartika", "Lestari", "Maya", "Nadia",
      "Putri", "Rahma", "Sari", "Tari", "Wulan", "Zahra", "Sinta", "Mega", "Dina", "Rina",
      "Adinda", "Agnes", "Aisyah", "Amalia", "Amanda", "Amelia", "Andini", "Anggi", "Anggun", "Anita",
      "Annisa", "Aprilia", "Arini", "Astuti", "Aulia", "Ayu", "Bella", "Bunga", "Cantika", "Clara",
      "Dahlia", "Desi", "Devi", "Diah", "Dian", "Dinda", "Eka", "Elisa", "Elsa", "Endah",
      "Erika", "Erna", "Farah", "Fatin", "Febri", "Fika", "Firda", "Gita", "Hana", "Hanifah",
      "Hapsari", "Indah", "Irma", "Jelita", "Karina", "Kirana", "Laila", "Laras", "Lia", "Lina",
      "Lutfia", "Maharani", "Mawar", "Melati", "Mila", "Mira", "Mutiara", "Nabila", "Nadine", "Nanda",
      "Niken", "Nisa", "Novi", "Nurul", "Okta", "Pertiwi", "Puspita", "Ratna", "Rini", "Salma"
    ],
    maleMiddle: [
      "Adi", "Ahmad", "Alam", "Alvin", "Andri", "Arga", "Ario", "Bagus", "Bintang", "Candra",
      "Darma", "Dewa", "Dharma", "Dwi", "Erlangga", "Fajar", "Galang", "Gema", "Guntur", "Hadi",
      "Haris", "Haryo", "Indra", "Jaya", "Karsa", "Kencana", "Kusuma", "Maha", "Nanda", "Nugraha",
      "Panca", "Prabowo", "Pradipta", "Pramono", "Prawira", "Raka", "Rama", "Sakti", "Samudra", "Surya",
      "Tri", "Wahyu", "Wira", "Wisnu", "Yudha"
    ],
    femaleMiddle: [
      "Ayu", "Cahaya", "Cempaka", "Dara", "Dewi", "Dian", "Dwi", "Eka", "Fitria", "Gita",
      "Harum", "Indah", "Intan", "Kartika", "Kemala", "Kencana", "Kirana", "Kumala", "Larasati", "Lestari",
      "Maharani", "Mawar", "Mayang", "Melati", "Mulia", "Mutiara", "Nirmala", "Nur", "Padma", "Paramita",
      "Permata", "Pratiwi", "Puspita", "Rahayu", "Ratna", "Ratu", "Sari", "Sekar", "Sri", "Suci",
      "Tri", "Utami", "Widya", "Wulan", "Yuni"
    ],
    last: [
      "Pratama", "Saputra", "Wijaya", "Kusuma", "Nugroho", "Santoso", "Hidayat", "Permana", "Ramadhan", "Siregar",
      "Hakim", "Mahendra", "Purnama", "Utama", "Gunawan", "Setiawan", "Ginting", "Suryani", "Haryanto", "Utami",
      "Abidin", "Adriansyah", "Akbar", "Alamsyah", "Anggraini", "Anugerah", "Ardiansyah", "Arifin", "Astomo", "Atmaja",
      "Budiman", "Cahyono", "Darmawan", "Effendi", "Fadillah", "Fauzi", "Febriansyah", "Firdaus", "Firmansyah", "Gunadi",
      "Halim", "Handayani", "Harahap", "Hartono", "Haryadi", "Hasibuan", "Hermawan", "Hidayatullah", "Hutapea", "Ibrahim",
      "Irawan", "Iskandar", "Kartono", "Kurnia", "Lesmana", "Lubis", "Mahardika", "Mulyadi", "Nasution", "Ningsih",
      "Nurhadi", "Oktaviani", "Pangestu", "Pasaribu", "Prabowo", "Pradana", "Prakoso", "Prasetya", "Prawiro", "Prayoga",
      "Purba", "Purnomo", "Putra", "Raharjo", "Rahmawati", "Rasyid", "Riyanto", "Rohman", "Rosadi", "Sanjaya",
      "Sembiring", "Simanjuntak", "Sinaga", "Subagio", "Sudrajat", "Suharto", "Suryadi", "Susanto", "Syahputra", "Wibowo"
    ],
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
    maleFirst: [
      "Liam", "Noah", "Oliver", "Ethan", "Lucas", "Mason", "Logan", "James", "Benjamin", "Elijah",
      "Caleb", "Nathan", "Owen", "Daniel", "Henry", "Jack", "Wyatt", "Carter", "Dylan", "Leo",
      "Aaron", "Adam", "Aiden", "Alex", "Alexander", "Andrew", "Anthony", "Asher", "Austin", "Blake",
      "Brandon", "Brian", "Brooks", "Bryce", "Cameron", "Charles", "Chase", "Christian", "Christopher", "Cole",
      "Colin", "Connor", "Cooper", "David", "Declan", "Dominic", "Easton", "Eli", "Elias", "Emmett",
      "Eric", "Evan", "Everett", "Ezekiel", "Ezra", "Gabriel", "Gavin", "George", "Grayson", "Harrison",
      "Hayden", "Hudson", "Hunter", "Ian", "Isaac", "Isaiah", "Jace", "Jackson", "Jacob", "Jason",
      "Jasper", "Jayden", "Jeremiah", "Jesse", "John", "Jonathan", "Jordan", "Joseph", "Joshua", "Josiah",
      "Julian", "Justin", "Kai", "Kevin", "Landon", "Levi", "Lincoln", "Luke", "Maverick", "Maxwell"
    ],
    femaleFirst: [
      "Olivia", "Emma", "Sophia", "Amelia", "Ava", "Mia", "Charlotte", "Harper", "Evelyn", "Abigail",
      "Emily", "Chloe", "Grace", "Hannah", "Lily", "Zoe", "Scarlett", "Nora", "Hazel", "Stella",
      "Addison", "Adeline", "Alice", "Allison", "Alyssa", "Amber", "Anna", "Aria", "Ariana", "Ashley",
      "Aubrey", "Audrey", "Aurora", "Autumn", "Avery", "Bella", "Brianna", "Brooklyn", "Camila", "Caroline",
      "Claire", "Clara", "Cora", "Delilah", "Eleanor", "Elena", "Eliana", "Elizabeth", "Ella", "Ellie",
      "Emilia", "Eva", "Everly", "Faith", "Gabriella", "Genesis", "Gianna", "Hailey", "Isabella", "Isla",
      "Ivy", "Jade", "Jasmine", "Josephine", "Julia", "Kinsley", "Layla", "Leah", "Lillian", "Lucy",
      "Luna", "Lydia", "Madeline", "Madison", "Maya", "Melanie", "Mila", "Naomi", "Natalie", "Nora",
      "Paisley", "Penelope", "Peyton", "Piper", "Quinn", "Rachel", "Riley", "Ruby", "Sadie", "Savannah"
    ],
    maleMiddle: [
      "Alan", "Alexander", "Allen", "Andrew", "Anthony", "Arthur", "Austin", "Benjamin", "Blake", "Bradley",
      "Carl", "Charles", "Christopher", "Cole", "Daniel", "David", "Dean", "Douglas", "Edward", "Eugene",
      "Francis", "George", "Grant", "Gregory", "Harrison", "Henry", "Howard", "James", "John", "Joseph",
      "Kenneth", "Lawrence", "Lee", "Louis", "Martin", "Matthew", "Michael", "Nathan", "Patrick", "Paul",
      "Philip", "Raymond", "Richard", "Robert", "Scott", "Stephen", "Thomas", "Vincent", "Walter", "William"
    ],
    femaleMiddle: [
      "Anne", "Belle", "Beth", "Brooke", "Camille", "Catherine", "Claire", "Dawn", "Diane", "Elaine",
      "Eleanor", "Elizabeth", "Ellen", "Faith", "Faye", "Frances", "Grace", "Hannah", "Hope", "Irene",
      "Jane", "Jean", "Joanne", "Jocelyn", "Joy", "Judith", "June", "Kate", "Katherine", "Kay",
      "Lauren", "Lee", "Leigh", "Louise", "Lynn", "Mae", "Margaret", "Marie", "Michelle", "Nicole",
      "Paige", "Pearl", "Quinn", "Rae", "Renee", "Rose", "Ruth", "Sarah", "Sue", "Victoria"
    ],
    last: [
      "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez",
      "Hernandez", "Lopez", "Wilson", "Anderson", "Taylor", "Moore", "Jackson", "Martin", "Lee", "Thompson",
      "Adams", "Allen", "Bailey", "Baker", "Barnes", "Bell", "Bennett", "Brooks", "Bryant", "Butler",
      "Campbell", "Carter", "Clark", "Coleman", "Collins", "Cook", "Cooper", "Cox", "Cruz", "Diaz",
      "Edwards", "Evans", "Fisher", "Flores", "Foster", "Gomez", "Gonzales", "Gray", "Green", "Griffin",
      "Hall", "Harris", "Hayes", "Henderson", "Hill", "Howard", "Hughes", "James", "Jenkins", "Kelly",
      "King", "Lewis", "Long", "Mitchell", "Morgan", "Morris", "Murphy", "Myers", "Nelson", "Nguyen",
      "Ortiz", "Parker", "Patterson", "Perez", "Perry", "Peterson", "Phillips", "Powell", "Price", "Ramirez",
      "Reed", "Reyes", "Richardson", "Rivera", "Roberts", "Robinson", "Rogers", "Ross", "Russell", "Sanchez"
    ],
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
    maleFirst: [
      "Oliver", "George", "Arthur", "Noah", "Muhammad", "Leo", "Oscar", "Harry", "Charlie", "Jack",
      "Freddie", "Alfie", "Theo", "Henry", "Edward", "William", "Albert", "Alexander", "Archie", "Barnaby",
      "Benjamin", "Callum", "Charles", "Chester", "Daniel", "David", "Dominic", "Dylan", "Elliot", "Ethan",
      "Felix", "Finley", "Francis", "Frederick", "Gabriel", "Gideon", "Graham", "Hamish", "Harrison", "Harvey",
      "Hector", "Hugh", "Hugo", "Isaac", "Jacob", "James", "Jasper", "Jenson", "Joseph", "Joshua",
      "Jude", "Julian", "Lawrence", "Lewis", "Liam", "Louis", "Lucas", "Luke", "Malcolm", "Marcus",
      "Mason", "Matthew", "Max", "Miles", "Nathan", "Nicholas", "Ollie", "Owen", "Patrick", "Peter",
      "Philip", "Reuben", "Richard", "Robert", "Roman", "Rory", "Rowan", "Rupert", "Samuel", "Sebastian"
    ],
    femaleFirst: [
      "Olivia", "Amelia", "Isla", "Ava", "Mia", "Ivy", "Lily", "Isabella", "Rosie", "Sophia",
      "Grace", "Freya", "Florence", "Emily", "Poppy", "Charlotte", "Abigail", "Ada", "Alice", "Amber",
      "Annabella", "Beatrice", "Bella", "Bethany", "Bonnie", "Brooke", "Camilla", "Clara", "Cleo", "Daisy",
      "Darcy", "Delilah", "Edith", "Eleanor", "Eliza", "Elizabeth", "Ella", "Ellie", "Eloise", "Elsie",
      "Emilia", "Emma", "Erin", "Esme", "Eva", "Evelyn", "Evie", "Faye", "Felicity", "Fiona",
      "Francesca", "Georgia", "Georgina", "Hallie", "Hannah", "Harriet", "Hazel", "Heidi", "Helena", "Hollie",
      "Imogen", "Iris", "Isabel", "Jasmine", "Jemima", "Jessica", "Josephine", "Julia", "Katie", "Lacey",
      "Lara", "Lauren", "Layla", "Lottie", "Louisa", "Lucy", "Lydia", "Mabel", "Maisie", "Martha"
    ],
    maleMiddle: [
      "Alistair", "Andrew", "Anthony", "Arthur", "Bernard", "Charles", "Christopher", "Colin", "David", "Douglas",
      "Duncan", "Edward", "Francis", "Frederick", "Geoffrey", "George", "Graham", "Henry", "Hugh", "Ian",
      "James", "John", "Joseph", "Kenneth", "Lawrence", "Leonard", "Malcolm", "Martin", "Michael", "Nicholas",
      "Oliver", "Patrick", "Paul", "Peter", "Philip", "Raymond", "Richard", "Robert", "Simon", "Stephen",
      "Thomas", "Timothy", "Victor", "Walter", "William"
    ],
    femaleMiddle: [
      "Alice", "Amelia", "Anne", "Beatrice", "Caroline", "Catherine", "Charlotte", "Claire", "Clara", "Edith",
      "Eleanor", "Elizabeth", "Emily", "Emma", "Evelyn", "Faye", "Florence", "Frances", "Georgina", "Grace",
      "Hannah", "Harriet", "Helen", "Helena", "Isabel", "Jane", "Jean", "Josephine", "Katherine", "Louise",
      "Lucy", "Margaret", "Marie", "Mary", "May", "Nora", "Philippa", "Rose", "Ruth", "Sarah",
      "Sophia", "Victoria", "Violet"
    ],
    last: [
      "Smith", "Jones", "Taylor", "Brown", "Williams", "Wilson", "Johnson", "Davies", "Robinson", "Wright",
      "Thompson", "Evans", "Walker", "White", "Roberts", "Green", "Hall", "Wood", "Jackson", "Clarke",
      "Patel", "Khan", "Lewis", "James", "Phillips", "Mason", "Mitchell", "Rose", "Davis", "Cox",
      "Alexander", "Allen", "Anderson", "Bailey", "Baker", "Barker", "Barnes", "Bell", "Bennett", "Bradley",
      "Brooks", "Butler", "Campbell", "Carter", "Chapman", "Collins", "Cook", "Cooper", "Edwards", "Ellis",
      "Fisher", "Fletcher", "Foster", "Fox", "Gibson", "Graham", "Grant", "Gray", "Griffiths", "Harris",
      "Harrison", "Harvey", "Henderson", "Hill", "Holmes", "Howard", "Hughes", "Hunt", "Hunter", "Jenkins",
      "Kelly", "Kennedy", "King", "Knight", "Lawrence", "Lloyd", "Marshall", "Martin", "Matthews", "Miller"
    ],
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
    maleFirst: [
      "Lukas", "Leon", "Finn", "Noah", "Paul", "Jonas", "Felix", "Maximilian", "Julian", "Tim",
      "Elias", "Ben", "Moritz", "Niklas", "Jan", "Tobias", "Alexander", "Anton", "Bastian", "Benjamin",
      "Carl", "Christian", "Christoph", "Daniel", "David", "Dominik", "Emil", "Erik", "Fabian", "Florian",
      "Frank", "Friedrich", "Gabriel", "Georg", "Hannes", "Henrik", "Henry", "Jakob", "Jannik", "Johannes",
      "Jonathan", "Julius", "Karl", "Kilian", "Konstantin", "Lennard", "Leo", "Levi", "Liam", "Linus",
      "Lorenz", "Louis", "Luca", "Luis", "Manuel", "Marcel", "Marco", "Marius", "Mark", "Martin",
      "Marvin", "Matteo", "Matthias", "Max", "Michael", "Milan", "Nico", "Nils", "Oliver", "Oskar",
      "Pascal", "Patrick", "Philipp", "Rafael", "Robin", "Samuel", "Sebastian", "Simon", "Stefan", "Theodor"
    ],
    femaleFirst: [
      "Emma", "Hannah", "Mia", "Sofia", "Emilia", "Lina", "Anna", "Lea", "Clara", "Marie",
      "Laura", "Lena", "Julia", "Sarah", "Maja", "Nora", "Alina", "Amelie", "Anika", "Anja",
      "Antonia", "Carlotta", "Charlotte", "Chiara", "Christina", "Elena", "Elisa", "Elisabeth", "Ella", "Emily",
      "Eva", "Fabienne", "Finja", "Franziska", "Frieda", "Greta", "Helena", "Ida", "Ina", "Isabel",
      "Jana", "Jasmin", "Johanna", "Jule", "Klara", "Lara", "Larissa", "Leonie", "Lia", "Lilly",
      "Lisa", "Lotta", "Louisa", "Luisa", "Lydia", "Magdalena", "Mara", "Marlene", "Martha", "Mathilda",
      "Melanie", "Melina", "Merle", "Mila", "Miriam", "Mona", "Nadine", "Nele", "Nina", "Paula",
      "Paulina", "Pauline", "Pia", "Ronja", "Selina", "Sina", "Sophia", "Sophie", "Theresa", "Vanessa"
    ],
    maleMiddle: [
      "Adolf", "Albert", "Alexander", "Andreas", "Anton", "August", "Bernd", "Carl", "Christian", "Christoph",
      "Dieter", "Eduard", "Ernst", "Franz", "Friedrich", "Georg", "Gerhard", "Guenter", "Hans", "Heinrich",
      "Helmut", "Hermann", "Johann", "Johannes", "Josef", "Karl", "Klaus", "Konrad", "Ludwig", "Martin",
      "Michael", "Otto", "Paul", "Peter", "Philipp", "Richard", "Robert", "Rudolf", "Stefan", "Theodor",
      "Thomas", "Ulrich", "Walter", "Werner", "Wilhelm"
    ],
    femaleMiddle: [
      "Agnes", "Andrea", "Anja", "Anna", "Anneliese", "Astrid", "Barbara", "Beate", "Bettina", "Birgit",
      "Brigitte", "Christa", "Christine", "Claudia", "Cornelia", "Dagmar", "Doris", "Elfriede", "Elisabeth", "Elke",
      "Erika", "Gabriele", "Gerda", "Gisela", "Hanna", "Heike", "Helga", "Herta", "Hildegard", "Ilse",
      "Ingeborg", "Ingrid", "Irene", "Johanna", "Karin", "Katharina", "Katrin", "Klara", "Liesel", "Margarete",
      "Maria", "Marie", "Marion", "Monika", "Renate", "Sabine", "Silke", "Susanne", "Ursula", "Waltraud"
    ],
    last: [
      "Mueller", "Schmidt", "Schneider", "Fischer", "Weber", "Meyer", "Wagner", "Becker", "Schulz", "Hoffmann",
      "Schaefer", "Koch", "Bauer", "Richter", "Klein", "Wolf", "Schroeder", "Neumann", "Schwarz", "Zimmermann",
      "Braun", "Krueger", "Hofmann", "Hartmann", "Lange", "Schmitt", "Werner", "Schmitz", "Krause", "Meier",
      "Lehmann", "Schmid", "Schulze", "Maier", "Koehler", "Herrmann", "Koenig", "Walter", "Mayer", "Huber",
      "Kaiser", "Fuchs", "Peters", "Lang", "Scholz", "Moeller", "Weiss", "Jung", "Hahn", "Schubert",
      "Vogel", "Friedrich", "Keller", "Guenther", "Frank", "Berger", "Winkler", "Roth", "Beck", "Lorenz",
      "Baumann", "Franke", "Albrecht", "Schuster", "Simon", "Ludwig", "Boehm", "Winter", "Kraus", "Martin",
      "Schumacher", "Kramer", "Vogt", "Stein", "Jaeger", "Otto", "Sommer", "Gross", "Seidel", "Heinrich"
    ],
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
    maleFirst: [
      "Gabriel", "Leo", "Raphael", "Arthur", "Louis", "Lucas", "Adam", "Jules", "Hugo", "Mael",
      "Noah", "Liam", "Nathan", "Paul", "Theo", "Antoine", "Adrien", "Alexandre", "Alexis", "Ambroise",
      "Anatole", "Antonin", "Armand", "Arnaud", "Auguste", "Aurelien", "Baptiste", "Bastien", "Benjamin", "Benoit",
      "Charles", "Clement", "Corentin", "Damien", "Daniel", "David", "Denis", "Dorian", "Dylan", "Edouard",
      "Emile", "Enzo", "Etienne", "Evan", "Fabien", "Felix", "Florent", "Florian", "Francois", "Gaspard",
      "Gautier", "Georges", "Guillaume", "Henri", "Hippolyte", "Jacques", "Jean", "Jeremie", "Jerome", "Jonathan",
      "Julien", "Kevin", "Laurent", "Lilian", "Loic", "Luc", "Marius", "Martin", "Mathieu", "Matthieu",
      "Maxime", "Nicolas", "Olivier", "Oscar", "Pierre", "Quentin", "Remi", "Robin", "Romain", "Sebastien"
    ],
    femaleFirst: [
      "Jade", "Louise", "Emma", "Ambre", "Alice", "Rose", "Anna", "Alba", "Mia", "Lina",
      "Chloe", "Lea", "Camille", "Manon", "Juliette", "Clara", "Adele", "Agathe", "Alix", "Amelie",
      "Anais", "Apolline", "Aurore", "Capucine", "Celia", "Celine", "Charlotte", "Claire", "Clemence", "Colette",
      "Constance", "Diane", "Eleonore", "Elise", "Elodie", "Eloise", "Emilie", "Eva", "Fanny", "Faustine",
      "Flavie", "Florence", "Gabrielle", "Garance", "Helene", "Ines", "Iris", "Jeanne", "Josephine", "Julie",
      "Justine", "Laura", "Laure", "Leonie", "Lila", "Lilou", "Lisa", "Lola", "Lou", "Lucie",
      "Madeleine", "Maeva", "Margaux", "Margot", "Marianne", "Marine", "Marion", "Mathilde", "Melanie", "Melissa",
      "Morgane", "Nina", "Noemie", "Oceane", "Olivia", "Pauline", "Romane", "Roxane", "Salome", "Sarah"
    ],
    maleMiddle: [
      "Alain", "Alexandre", "Andre", "Antoine", "Bernard", "Charles", "Christian", "Christophe", "Claude", "Daniel",
      "David", "Denis", "Didier", "Dominique", "Edouard", "Emile", "Eric", "Etienne", "Francois", "Frederic",
      "Gabriel", "Georges", "Gerard", "Gilbert", "Gilles", "Guillaume", "Henri", "Jacques", "Jean", "Joseph",
      "Laurent", "Louis", "Luc", "Marcel", "Marc", "Michel", "Nicolas", "Olivier", "Pascal", "Patrick",
      "Paul", "Philippe", "Pierre", "Raymond", "Rene", "Robert", "Roger", "Sebastien", "Serge", "Vincent"
    ],
    femaleMiddle: [
      "Adele", "Agnes", "Alice", "Amelie", "Anne", "Annie", "Beatrice", "Bernadette", "Brigitte", "Camille",
      "Caroline", "Catherine", "Cecile", "Celine", "Chantal", "Charlotte", "Christine", "Claire", "Claude", "Colette",
      "Danielle", "Denise", "Diane", "Dominique", "Elise", "Elizabeth", "Emilie", "Florence", "Francoise", "Genevieve",
      "Helene", "Henriette", "Isabelle", "Jacqueline", "Jeanne", "Josette", "Julie", "Laurence", "Louise", "Lucie",
      "Madeleine", "Marguerite", "Marie", "Martine", "Monique", "Nadine", "Nathalie", "Nicole", "Odette", "Sophie"
    ],
    last: [
      "Martin", "Bernard", "Thomas", "Petit", "Robert", "Richard", "Durand", "Dubois", "Moreau", "Laurent",
      "Simon", "Michel", "Lefevre", "Leroy", "Roux", "David", "Bertrand", "Morel", "Fournier", "Girard",
      "Bonnet", "Dupont", "Lambert", "Fontaine", "Rousseau", "Vincent", "Muller", "Lefebvre", "Faure", "Andre",
      "Mercier", "Blanc", "Guerin", "Boyer", "Garnier", "Chevalier", "Francois", "Legrand", "Gauthier", "Garcia",
      "Perrin", "Robin", "Clement", "Morin", "Nicolas", "Henry", "Roussel", "Mathieu", "Gautier", "Masson",
      "Marchand", "Duval", "Denis", "Dumont", "Marie", "Lemaire", "Noel", "Meyer", "Dufour", "Meunier",
      "Brun", "Blanchard", "Giraud", "Joly", "Riviere", "Lucas", "Brunet", "Gaillard", "Barbier", "Arnaud",
      "Martinez", "Gerard", "Roche", "Renard", "Schmitt", "Roy", "Leroux", "Colin", "Vidal", "Caron"
    ],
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
    maleFirst: [
      "Noah", "Luca", "Lucas", "Sem", "Daan", "Levi", "Milan", "Bram", "Luuk", "Finn",
      "Mees", "James", "Jesse", "Thijs", "Stijn", "Thomas", "Adam", "Aron", "Bas", "Benjamin",
      "Boaz", "Cas", "Daniel", "David", "Dex", "Dylan", "Elias", "Fabian", "Felix", "Florian",
      "Gijs", "Guus", "Hendrik", "Hugo", "Jan", "Jasper", "Jelle", "Jens", "Joep", "Johan",
      "Jonas", "Joost", "Joris", "Julian", "Koen", "Lars", "Laurens", "Lenn", "Liam", "Lukas",
      "Maarten", "Mark", "Martijn", "Mats", "Max", "Morris", "Niek", "Niels", "Olivier", "Oscar",
      "Pepijn", "Pieter", "Pim", "Quinten", "Rens", "Rick", "Roan", "Ruben", "Sam", "Sander",
      "Sebastiaan", "Senne", "Siem", "Simon", "Sven", "Teun", "Thijmen", "Ties", "Tim", "Timo"
    ],
    femaleFirst: [
      "Emma", "Julia", "Mila", "Sophie", "Olivia", "Yara", "Saar", "Noor", "Tess", "Zoey",
      "Sara", "Lotte", "Eva", "Anna", "Fleur", "Evi", "Aafke", "Amber", "Aniek", "Anouk",
      "Bente", "Bo", "Britt", "Charlotte", "Chloe", "Daan", "Demi", "Eline", "Elise", "Ella",
      "Esmee", "Esra", "Feline", "Femke", "Fenna", "Fiene", "Floor", "Floorje", "Guusje", "Hailey",
      "Hannah", "Hanna", "Helena", "Ilse", "Indy", "Iris", "Isa", "Isabel", "Isabella", "Jade",
      "Jasmijn", "Jet", "Jill", "Jolie", "Josephine", "Julie", "Juul", "Karlijn", "Kato", "Lara",
      "Laura", "Lauren", "Lena", "Lieke", "Lilly", "Lina", "Linde", "Lisa", "Liv", "Lize",
      "Lois", "Lola", "Lot", "Luna", "Lynn", "Maaike", "Maartje", "Madelief", "Marit", "Maud"
    ],
    maleMiddle: [
      "Adriaan", "Albert", "Alexander", "Antonius", "Arend", "Barend", "Bastiaan", "Bernard", "Christiaan", "Cornelis",
      "Dirk", "Eduard", "Evert", "Frans", "Frederik", "Gerard", "Gerrit", "Gijsbert", "Harm", "Hendrik",
      "Herman", "Jacob", "Jacobus", "Jan", "Johan", "Johannes", "Joost", "Joris", "Karel", "Klaas",
      "Leendert", "Lucas", "Maarten", "Marinus", "Marten", "Nicolaas", "Paulus", "Petrus", "Pieter", "Reinier",
      "Roelof", "Rutger", "Sander", "Teunis", "Willem"
    ],
    femaleMiddle: [
      "Adriana", "Agnes", "Alida", "Anna", "Antonia", "Barendina", "Bertha", "Catharina", "Christina", "Cornelia",
      "Dina", "Dirkje", "Dorothea", "Elisabeth", "Eva", "Francisca", "Geertruida", "Grietje", "Helena", "Hendrika",
      "Henriette", "Jacoba", "Jacomina", "Jannetje", "Johanna", "Jozefina", "Klara", "Klazina", "Lena", "Louisa",
      "Magdalena", "Margaretha", "Maria", "Marieke", "Marina", "Martina", "Neeltje", "Petronella", "Pieternella", "Sophia",
      "Susanna", "Theodora", "Willemina", "Wilhelmina"
    ],
    last: [
      "De Jong", "Jansen", "De Vries", "Van den Berg", "Van Dijk", "Bakker", "Visser", "Smit", "Meijer", "De Boer",
      "Mulder", "De Groot", "Bos", "Vos", "Peters", "Hendriks", "Van Leeuwen", "Dekker", "Brouwer", "De Wit",
      "Dijkstra", "Smits", "De Graaf", "Van der Meer", "Van der Linden", "Kok", "Jacobs", "De Haan", "Vermeer", "Van den Heuvel",
      "Van der Ven", "Van Loon", "Hoekstra", "Maas", "Verhoeven", "Koster", "Van Dam", "Van der Wal", "Prins", "Blom",
      "Huisman", "Peeters", "De Jonge", "Kuipers", "Van Veen", "Post", "Kuiper", "Veenstra", "Kramer", "Van den Brink",
      "Scholten", "Van Wijk", "Postma", "Martens", "Vink", "De Ruiter", "Timmermans", "Groen", "Gerritsen", "Jonker",
      "Van Beek", "Kroon", "Willems", "Smeets", "Schouten", "De Vos", "Vermeulen", "Van der Horst", "Bosman", "Sanders",
      "Mol", "De Koning", "Koster", "Van der Berg", "Baan", "Hermans", "Roos", "Krijgsman", "Zijlstra", "Kooijman"
    ],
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
    maleFirst: [
      "Hugo", "Mateo", "Martin", "Lucas", "Leo", "Daniel", "Alejandro", "Manuel", "Pablo", "Alvaro",
      "Adrian", "Mario", "Diego", "Javier", "Carlos", "Sergio", "Alberto", "Alex", "Alfonso", "Andres",
      "Angel", "Antonio", "Arturo", "Bruno", "Cesar", "Cristian", "Dario", "David", "Eduardo", "Emilio",
      "Enrique", "Eric", "Esteban", "Fernando", "Francisco", "Gabriel", "Gael", "Gonzalo", "Guillermo", "Hector",
      "Iker", "Ivan", "Jaime", "Jesus", "Joan", "Joaquin", "Joel", "Jorge", "Jose", "Juan",
      "Julian", "Lorenzo", "Luis", "Marc", "Marco", "Marcos", "Mariano", "Miguel", "Nicolas", "Oscar",
      "Pau", "Pedro", "Rafael", "Ramon", "Raul", "Ricardo", "Roberto", "Rodrigo", "Ruben", "Salvador",
      "Samuel", "Santiago", "Saul", "Tomas", "Valentin", "Vicente", "Victor", "Xavier", "Yeray", "Ignacio"
    ],
    femaleFirst: [
      "Lucia", "Sofia", "Martina", "Maria", "Julia", "Paula", "Valeria", "Emma", "Daniela", "Carla",
      "Alba", "Noa", "Sara", "Carmen", "Elena", "Claudia", "Abril", "Adriana", "Aitana", "Alejandra",
      "Alicia", "Alma", "Amparo", "Ana", "Andrea", "Angela", "Ariadna", "Beatriz", "Belen", "Blanca",
      "Candela", "Carlota", "Carolina", "Catalina", "Celia", "Clara", "Cristina", "Diana", "Dolores", "Elisa",
      "Elsa", "Erika", "Estela", "Esther", "Eva", "Fatima", "Gabriela", "Gema", "Gloria", "Helena",
      "Ines", "Irene", "Isabel", "Jimena", "Joana", "Laura", "Leire", "Lidia", "Lola", "Lorena",
      "Lourdes", "Luna", "Manuela", "Mar", "Marina", "Marta", "Mercedes", "Mireia", "Miriam", "Monica",
      "Nadia", "Natalia", "Nerea", "Nuria", "Olga", "Olivia", "Patricia", "Pilar", "Raquel", "Rocio"
    ],
    maleMiddle: [
      "Alfonso", "Alonso", "Andres", "Angel", "Antonio", "Arturo", "Benito", "Bernardo", "Carlos", "Cesar",
      "Cristobal", "Domingo", "Eduardo", "Emilio", "Enrique", "Ernesto", "Esteban", "Eugenio", "Federico", "Felipe",
      "Fernando", "Francisco", "Gabriel", "Gaspar", "Gerardo", "Gil", "Gonzalo", "Gregorio", "Guillermo", "Gustavo",
      "Hector", "Ignacio", "Jaime", "Javier", "Jesus", "Joaquin", "Jorge", "Jose", "Juan", "Julian",
      "Lorenzo", "Luis", "Manuel", "Marcos", "Mariano", "Mateo", "Miguel", "Nicolas", "Pablo", "Pedro"
    ],
    femaleMiddle: [
      "Adela", "Agueda", "Amalia", "Amparo", "Ana", "Angeles", "Antonia", "Asuncion", "Aurora", "Beatriz",
      "Belen", "Blanca", "Carmen", "Catalina", "Cecilia", "Clara", "Concepcion", "Consuelo", "Cristina", "Dolores",
      "Elena", "Elisa", "Emilia", "Encarnacion", "Esperanza", "Estela", "Esther", "Eugenia", "Eva", "Francisca",
      "Gloria", "Ines", "Isabel", "Josefa", "Juana", "Laura", "Leonor", "Lourdes", "Lucia", "Luisa",
      "Magdalena", "Manuela", "Margarita", "Maria", "Marta", "Mercedes", "Milagros", "Pilar", "Rosa", "Teresa"
    ],
    last: [
      "Garcia", "Rodriguez", "Gonzalez", "Fernandez", "Lopez", "Martinez", "Sanchez", "Perez", "Gomez", "Martin",
      "Jimenez", "Ruiz", "Hernandez", "Diaz", "Moreno", "Munoz", "Alvarez", "Romero", "Alonso", "Gutierrez",
      "Navarro", "Torres", "Dominguez", "Vazquez", "Ramos", "Gil", "Ramirez", "Serrano", "Blanco", "Molina",
      "Morales", "Suarez", "Ortega", "Delgado", "Castro", "Ortiz", "Rubio", "Marin", "Sanz", "Nunez",
      "Iglesias", "Medina", "Garrido", "Cortes", "Castillo", "Santos", "Lozano", "Guerrero", "Cano", "Prieto",
      "Mendez", "Cruz", "Calvo", "Gallego", "Vidal", "Leon", "Marquez", "Herrera", "Pena", "Flores",
      "Cabrera", "Campos", "Vega", "Fuentes", "Carrasco", "Diez", "Caballero", "Reyes", "Nieto", "Aguilar",
      "Pascual", "Santana", "Herrero", "Lorenzo", "Montero", "Hidalgo", "Gimenez", "Ibanez", "Ferrer", "Duran"
    ],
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
    maleFirst: [
      "Leonardo", "Francesco", "Alessandro", "Lorenzo", "Mattia", "Andrea", "Gabriele", "Tommaso", "Riccardo", "Edoardo",
      "Matteo", "Marco", "Luca", "Davide", "Simone", "Federico", "Alberto", "Alessio", "Angelo", "Antonio",
      "Carlo", "Christian", "Claudio", "Daniele", "Dario", "Diego", "Domenico", "Emanuele", "Emiliano", "Enrico",
      "Enzo", "Fabio", "Fabrizio", "Filippo", "Flavio", "Giacomo", "Gianluca", "Giorgio", "Giovanni", "Giulio",
      "Giuseppe", "Gregorio", "Jacopo", "Leo", "Liam", "Ludovico", "Luigi", "Manuel", "Marcello", "Massimo",
      "Maurizio", "Michele", "Mirko", "Niccolo", "Nicola", "Noah", "Paolo", "Pasquale", "Pietro", "Raffaele",
      "Roberto", "Salvatore", "Samuele", "Sergio", "Silvio", "Stefano", "Umberto", "Valerio", "Vincenzo", "Vittorio"
    ],
    femaleFirst: [
      "Sofia", "Aurora", "Giulia", "Ginevra", "Beatrice", "Alice", "Vittoria", "Emma", "Ludovica", "Matilde",
      "Chiara", "Anna", "Sara", "Elena", "Martina", "Greta", "Alessandra", "Alessia", "Ambra", "Angelica",
      "Anita", "Arianna", "Asia", "Azzurra", "Barbara", "Benedetta", "Bianca", "Camilla", "Carlotta", "Carolina",
      "Caterina", "Cecilia", "Clara", "Claudia", "Costanza", "Cristina", "Daniela", "Diana", "Diletta", "Eleonora",
      "Elisa", "Elisabetta", "Erica", "Eva", "Federica", "Fiamma", "Francesca", "Gaia", "Gemma", "Giada",
      "Giorgia", "Giovanna", "Giuliana", "Gloria", "Ilaria", "Irene", "Isabella", "Laura", "Lavinia", "Letizia",
      "Lidia", "Lisa", "Lucia", "Lucrezia", "Margherita", "Maria", "Marta", "Melissa", "Michela", "Miriam"
    ],
    maleMiddle: [
      "Adriano", "Alberto", "Aldo", "Alessandro", "Alfonso", "Alfredo", "Amedeo", "Andrea", "Angelo", "Antonio",
      "Armando", "Arturo", "Augusto", "Aurelio", "Bruno", "Carlo", "Cesare", "Claudio", "Corrado", "Dante",
      "Dario", "Domenico", "Edoardo", "Emilio", "Enrico", "Ernesto", "Ettore", "Eugenio", "Fabio", "Federico",
      "Ferdinando", "Filippo", "Francesco", "Franco", "Gaetano", "Giacomo", "Gianni", "Giorgio", "Giovanni", "Giulio",
      "Giuseppe", "Guido", "Lorenzo", "Luciano", "Luigi", "Marco", "Mario", "Massimo", "Matteo", "Michele"
    ],
    femaleMiddle: [
      "Addolorata", "Adele", "Adriana", "Agnese", "Alberta", "Alessandra", "Alice", "Amalia", "Amelia", "Angela",
      "Angelica", "Anna", "Antonella", "Antonietta", "Assunta", "Aurelia", "Beatrice", "Benedetta", "Bianca", "Carla",
      "Carmela", "Carolina", "Caterina", "Cecilia", "Chiara", "Clara", "Claudia", "Concetta", "Costanza", "Cristina",
      "Daniela", "Diana", "Domenica", "Donatella", "Elena", "Eleonora", "Elisa", "Elisabetta", "Emilia", "Emma",
      "Ester", "Eugenia", "Eva", "Fabiana", "Federica", "Filippa", "Fiorella", "Flavia", "Francesca", "Gabriella"
    ],
    last: [
      "Rossi", "Russo", "Ferrari", "Esposito", "Bianchi", "Romano", "Colombo", "Ricci", "Marino", "Greco",
      "Bruno", "Gallo", "Conti", "De Luca", "Mancini", "Costa", "Giordano", "Rizzo", "Lombardi", "Moretti",
      "Barbieri", "Fontana", "Santoro", "Mariani", "Rinaldi", "Caruso", "Ferrara", "Galli", "Martini", "Leone",
      "Longo", "Gentile", "Martinelli", "Vitale", "Lombardo", "Serra", "Coppola", "De Santis", "D'Angelo", "Marchetti",
      "Parisi", "Villa", "Conte", "Ferraro", "Ferri", "Fabbri", "Bianco", "Marini", "Grasso", "Valentini",
      "Messina", "Sala", "De Angelis", "Gatti", "Pellegrini", "Palumbo", "Sanna", "Farina", "Rizzi", "Monti",
      "Cattaneo", "Morelli", "Amato", "Silvestri", "Mazza", "Testa", "Grassi", "Pellegrino", "Carbone", "Giuliani",
      "Benedetti", "Barone", "Rossetti", "Caputo", "Montanari", "Guerra", "Palmieri", "Bernardi", "Martino", "Fiore"
    ],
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
    maleFirst: [
      "Haruto", "Ren", "Yuto", "Sota", "Kaito", "Minato", "Riku", "Takumi", "Kenji", "Daiki",
      "Shota", "Yuki", "Kenta", "Naoki", "Ryota", "Kazuki", "Tatsuya", "Hiroshi", "Akira", "Aoi",
      "Asahi", "Ayumu", "Chihiro", "Daichi", "Daisuke", "Eiji", "Fumiya", "Genki", "Haru", "Haruki",
      "Hayato", "Hibiki", "Hideki", "Hinata", "Hiroki", "Hiroto", "Itsuki", "Jun", "Junya", "Kaede",
      "Katsuki", "Kazuma", "Keisuke", "Keita", "Ken", "Kenshin", "Kohei", "Koji", "Koki", "Kosuke",
      "Kota", "Kouki", "Kyosuke", "Makoto", "Manabu", "Masaki", "Masaru", "Masato", "Naoto", "Noboru",
      "Rei", "Ryo", "Ryohei", "Ryosuke", "Ryusei", "Satoshi", "Seiji", "Shin", "Shinji", "Shogo",
      "Shoma", "Shuhei", "Shun", "Sora", "Subaru", "Taichi", "Taiga", "Taiki", "Takashi", "Takuya"
    ],
    femaleFirst: [
      "Yui", "Hina", "Aoi", "Sakura", "Mio", "Rin", "Haruka", "Mei", "Nanami", "Yuna",
      "Koharu", "Akari", "Ayaka", "Misaki", "Sora", "Kanon", "Natsuki", "Honoka", "Ai", "Aika",
      "Airi", "Akane", "Ami", "Anzu", "Asuka", "Ayame", "Ayano", "Chika", "Chihiro", "Chinatsu",
      "Emi", "Emiri", "Eri", "Erika", "Fumika", "Fuyuka", "Hana", "Haruhi", "Haruna", "Hayate",
      "Hikari", "Himari", "Hinako", "Hinata", "Hitomi", "Hiyori", "Ichika", "Kaede", "Kaho", "Kana",
      "Kaori", "Karen", "Karin", "Kasumi", "Kaya", "Kiko", "Kokoro", "Kotone", "Kumi", "Kurumi",
      "Mai", "Mako", "Mana", "Manami", "Mao", "Mari", "Marina", "Mayu", "Megumi", "Miho",
      "Mika", "Miku", "Minami", "Minori", "Mirei", "Misato", "Miyabi", "Miyu", "Mizuki", "Moe"
    ],
    maleMiddle: [
      "Akio", "Fumio", "Goro", "Haruo", "Hideaki", "Hideo", "Hiro", "Ichiro", "Isao", "Jiro",
      "Junichi", "Kazuo", "Kenichi", "Kiyoshi", "Koichi", "Kunio", "Masao", "Michio", "Mitsuo", "Nobuo",
      "Norio", "Osamu", "Saburo", "Sadao", "Shigeo", "Shinichi", "Shiro", "Shoichi", "Tadao", "Takeo",
      "Taro", "Tatsuo", "Teruo", "Tetsuo", "Toshio", "Yasuo", "Yoshio", "Yuichi", "Yukio", "Zenji"
    ],
    femaleMiddle: [
      "Aiko", "Akiko", "Asako", "Atsuko", "Chieko", "Chikako", "Eiko", "Etsuko", "Fumiko", "Hanako",
      "Haruko", "Hideko", "Hiroko", "Hisako", "Junko", "Kazuko", "Keiko", "Kikuko", "Kimiko", "Kiyoko",
      "Kumiko", "Kyoko", "Machiko", "Mariko", "Masako", "Mayumi", "Michiko", "Midori", "Mitsuko", "Miyoko",
      "Naoko", "Natsuko", "Nobuko", "Noriko", "Reiko", "Ritsuko", "Sachiko", "Sadako", "Satoko", "Shizuko",
      "Sumiko", "Takako", "Tomoko", "Yoko", "Yoshiko"
    ],
    last: [
      "Sato", "Suzuki", "Takahashi", "Tanaka", "Watanabe", "Ito", "Yamamoto", "Nakamura", "Kobayashi", "Kato",
      "Yoshida", "Yamada", "Sasaki", "Yamaguchi", "Matsumoto", "Inoue", "Kimura", "Hayashi", "Shimizu", "Yamazaki",
      "Mori", "Abe", "Ikeda", "Hashimoto", "Yamashita", "Ishikawa", "Nakajima", "Maeda", "Fujita", "Ogawa",
      "Goto", "Okada", "Hasegawa", "Murakami", "Kondo", "Ishii", "Saito", "Sakamoto", "Endo", "Aoki",
      "Fujii", "Nishimura", "Fukuda", "Ota", "Miura", "Fujiwara", "Okamoto", "Matsuda", "Nakagawa", "Nakano",
      "Harada", "Ono", "Tamura", "Takeuchi", "Kaneko", "Wada", "Nakayama", "Ishida", "Ueda", "Morita",
      "Hara", "Shibata", "Sakai", "Kudo", "Yokoyama", "Miyazaki", "Miyamoto", "Uchida", "Takagi", "Ando",
      "Taniguchi", "Ohno", "Maruyama", "Imai", "Takada", "Fujimoto", "Takeda", "Murata", "Ueno", "Sugiyama"
    ],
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
    maleFirst: [
      "Minjun", "Seojun", "Doyun", "Siwoo", "Jiwon", "Hyunwoo", "Jihoon", "Junseo", "Seungmin", "Taehyun",
      "Jaehyun", "Donghyun", "Sungmin", "Yechan", "Jinhyeong", "Gunwoo", "Beomgyu", "Byeonghun", "Changmin", "Chanwoo",
      "Daehyun", "Dohyun", "Dongha", "Dongwook", "Eunwoo", "Geon", "Gyeongmin", "Haneul", "Hansol", "Hyeon",
      "Hyunbin", "Hyunjin", "Hyunseok", "Inseong", "Jae", "Jaebeom", "Jaemin", "Jaewon", "Jeonghan", "Jeonghoon",
      "Jimin", "Jinho", "Jinseok", "Jisung", "Jonghyun", "Jongin", "Joon", "Joonho", "Juhyuk", "Jun",
      "Junghoon", "Jungwoo", "Junho", "Junkyu", "Kangmin", "Kihoon", "Kyungsoo", "Minho", "Minhyuk", "Minki",
      "Minseok", "Minsu", "Myungsoo", "Namjoon", "Sanghoon", "Sangwoo", "Seokjin", "Seonghun", "Seungheon", "Seungho",
      "Seungri", "Seungwoo", "Soobin", "Sunghoon", "Sungjae", "Taeil", "Taemin", "Taeyang", "Taeyong", "Woobin"
    ],
    femaleFirst: [
      "Seoyeon", "Seoyun", "Jiwoo", "Haerin", "Minji", "Soojin", "Yuna", "Jisoo", "Chaeyoung", "Eunbi",
      "Hayeon", "Dabin", "Nayeon", "Sumin", "Yerim", "Jihye", "Ahreum", "Bora", "Chaewon", "Chaeun",
      "Dahyun", "Dayeon", "Eunha", "Eunji", "Eunjoo", "Eunseo", "Gaeul", "Gayeon", "Gyuri", "Haeun",
      "Hana", "Haneul", "Heejin", "Heesoo", "Hyeri", "Hyewon", "Hyojoo", "Hyunju", "Inhye", "Jaehee",
      "Jiae", "Jieun", "Jihyo", "Jimin", "Jinhee", "Jiwon", "Jiyeon", "Jiyoon", "Jiyoung", "Joohyun",
      "Joohee", "Jungah", "Jungeun", "Minah", "Minseo", "Mina", "Minkyung", "Miran", "Miseon", "Nari",
      "Nayoung", "Rina", "Saerom", "Sana", "Seohyun", "Seolhyun", "Seulgi", "Sieun", "Sora", "Soyeon",
      "Soyoung", "Subin", "Sujin", "Sunhee", "Taeyeon", "Yebin", "Yeeun", "Yeji", "Yeonwoo", "Yeri"
    ],
    maleMiddle: [
      "Baek", "Bum", "Chan", "Chul", "Dae", "Do", "Dong", "Geon", "Gyu", "Ha",
      "Hae", "Han", "Ho", "Hoon", "Hyuk", "Hyun", "Jae", "Jang", "Jeong", "Ji",
      "Jin", "Jong", "Joon", "Ju", "Jung", "Kang", "Ki", "Kyu", "Min", "Myung",
      "Sang", "Seo", "Seok", "Seong", "Seung", "Si", "Soo", "Sung", "Tae", "Woo",
      "Yeon", "Yong", "Yoon", "Young", "Yun"
    ],
    femaleMiddle: [
      "Ae", "Ah", "Bi", "Bin", "Bo", "Chae", "Da", "Eun", "Ga", "Ha",
      "Hae", "Hee", "Hye", "Hyo", "Hyun", "In", "Jae", "Jeong", "Ji", "Jin",
      "Joo", "Ju", "Jung", "Kyung", "Mi", "Min", "Na", "Rae", "Ri", "Rin",
      "Seo", "Seul", "So", "Soo", "Su", "Sun", "Ye", "Yeon", "Yi", "Yoo",
      "Yoon", "Young", "Yu", "Yun"
    ],
    last: [
      "Kim", "Lee", "Park", "Choi", "Jung", "Kang", "Cho", "Yoon", "Jang", "Lim",
      "Han", "Oh", "Seo", "Shin", "Kwon", "Hwang", "Ahn", "Song", "Ryu", "Jeon",
      "Hong", "Ko", "Moon", "Yang", "Son", "Bae", "Baek", "Heo", "Yoo", "Nam",
      "Sim", "Noh", "Ha", "Kwak", "Sung", "Cha", "Joo", "Woo", "Koo", "Im",
      "Min", "Jin", "Ji", "Um", "Won", "Chae", "Chun", "Bang", "Kong", "Hyun",
      "Ham", "Yeom", "Byun", "Yeo", "Chu", "Do", "So", "Seok", "Sun", "Seol",
      "Ma", "Kil", "Yeon", "Wi", "Pyo", "Myung", "Ki", "Ban", "Wang", "Geum",
      "Ok", "Yook", "In", "Maeng", "Je", "Tak", "Mo", "Eo", "Kook", "Pyeon"
    ],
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
    maleFirst: [
      "Wei", "Hao", "Jun", "Lei", "Ming", "Zhiqiang", "Jian", "Peng", "Tao", "Bo",
      "Yu", "Zihan", "Haoran", "Chen", "Kaitian", "Yichen", "An", "Bin", "Bowen", "Chao",
      "Cheng", "Chi", "Cong", "Dawei", "De", "Dong", "Fan", "Fei", "Feng", "Gang",
      "Guang", "Guoqiang", "Hai", "Han", "Heng", "Hong", "Hua", "Hui", "Jianguo", "Jiahao",
      "Jie", "Jin", "Jing", "Junjie", "Kai", "Kang", "Ke", "Kun", "Liang", "Lin",
      "Long", "Min", "Mingyu", "Ning", "Qi", "Qiang", "Qing", "Qiu", "Rui", "Shan",
      "Sheng", "Shuai", "Song", "Tian", "Ting", "Weiqiang", "Wen", "Wenhua", "Xiang", "Xiao",
      "Xin", "Xing", "Xiong", "Xu", "Yan", "Yang", "Yao", "Yi", "Yong", "Yue"
    ],
    femaleFirst: [
      "Fang", "Jing", "Li", "Min", "Yan", "Xin", "Yuqi", "Zixuan", "Meng", "Yuhan",
      "Qing", "Xinyi", "Ruoxi", "Shuhan", "Ying", "Mei", "Ai", "An", "Bei", "Bing",
      "Cai", "Chang", "Chen", "Chun", "Dan", "Dongmei", "Fei", "Fen", "Feng", "Guiying",
      "Haiyan", "Han", "Hao", "Hong", "Hua", "Hui", "Jia", "Jiali", "Jie", "Jin",
      "Jingyi", "Juan", "Jun", "Lan", "Lei", "Lili", "Lin", "Ling", "Linhui", "Liu",
      "Lu", "Luyao", "Man", "Meili", "Mengqi", "Miao", "Ming", "Na", "Nan", "Ning",
      "Pei", "Ping", "Qian", "Qiao", "Qin", "Ran", "Rong", "Rui", "Shan", "Shuang",
      "Siqi", "Siyu", "Ting", "Wan", "Wei", "Wen", "Xia", "Xiang", "Xiao", "Xiaomei"
    ],
    maleMiddle: [
      "An", "Bo", "Cheng", "Da", "De", "Dong", "Fan", "Fei", "Fu", "Guang",
      "Guo", "Hai", "Han", "He", "Hong", "Hua", "Ji", "Jia", "Jian", "Jin",
      "Jing", "Jun", "Kai", "Kang", "Ke", "Kun", "Le", "Li", "Liang", "Lin",
      "Ming", "Peng", "Qi", "Qing", "Ren", "Rui", "Shan", "Sheng", "Shi", "Shu",
      "Tian", "Wei", "Wen", "Xiang", "Xiao", "Xin", "Xing", "Xuan", "Yi", "Yong"
    ],
    femaleMiddle: [
      "Ai", "An", "Bing", "Cai", "Chun", "Dan", "Fei", "Fen", "Fu", "Hai",
      "Han", "Hong", "Hua", "Hui", "Jia", "Jie", "Jin", "Jing", "Juan", "Lan",
      "Li", "Lin", "Ling", "Lu", "Man", "Mei", "Meng", "Min", "Ming", "Na",
      "Nan", "Ning", "Pei", "Ping", "Qian", "Qiao", "Qin", "Qing", "Rong", "Rui",
      "Shan", "Shu", "Si", "Ting", "Wan", "Wei", "Wen", "Xiao", "Xin", "Xiu"
    ],
    last: [
      "Wang", "Li", "Zhang", "Liu", "Chen", "Yang", "Huang", "Zhao", "Wu", "Zhou",
      "Xu", "Sun", "Ma", "Zhu", "Hu", "Guo", "He", "Gao", "Lin", "Luo",
      "Zheng", "Liang", "Xie", "Song", "Tang", "Han", "Feng", "Deng", "Cao", "Peng",
      "Zeng", "Xiao", "Tian", "Dong", "Yuan", "Pan", "Yu", "Jiang", "Cai", "Jia",
      "Ding", "Wei", "Shen", "Lu", "Ye", "Su", "Du", "Dai", "Ren", "Fan",
      "Fang", "Shi", "Yao", "Tan", "Liao", "Zou", "Xiong", "Jin", "Hao", "Kong",
      "Bai", "Cui", "Kang", "Mao", "Qiu", "Qin", "Gu", "Hou", "Shao", "Meng",
      "Long", "Wan", "Duan", "Lei", "Qian", "Yin", "Yi", "Chang", "Wu", "Qiao"
    ],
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
    maleFirst: [
      "Wei", "Junjie", "Zhi", "Marcus", "Ryan", "Bryan", "Darren", "Daniel", "Arjun", "Hafiz",
      "Ethan", "Kenneth", "Sean", "Kelvin", "Gabriel", "Nicholas", "Aaron", "Adam", "Adrian", "Aiden",
      "Alex", "Alvin", "Amos", "Andrew", "Andy", "Anthony", "Benjamin", "Benson", "Brandon", "Caleb",
      "Calvin", "Cedric", "Charles", "Christian", "Christopher", "Clarence", "Clement", "Colin", "Damien", "Daryl",
      "David", "Dennis", "Derrick", "Desmond", "Devin", "Dominic", "Dylan", "Edward", "Edwin", "Elijah",
      "Eugene", "Evan", "Farhan", "Felix", "Francis", "Gavin", "Gerald", "Gordon", "Gregory", "Hao",
      "Harith", "Henry", "Ian", "Isaac", "Ivan", "Jason", "Jeremy", "Joel", "Jonathan", "Jordan",
      "Joseph", "Joshua", "Julian", "Justin", "Keith", "Kevin", "Kieran", "Leon", "Liam", "Lucas"
    ],
    femaleFirst: [
      "Xin", "Jia", "Chloe", "Rachel", "Cheryl", "Amanda", "Aisyah", "Nurul", "Priya", "Nicole",
      "Melissa", "Stephanie", "Siti", "Grace", "Hannah", "Joanne", "Abigail", "Adeline", "Adele", "Agnes",
      "Alice", "Alicia", "Alisha", "Alyssa", "Amelia", "Amy", "Andrea", "Angela", "Angeline", "Anika",
      "Anna", "Annabelle", "Ashley", "Audrey", "Beatrice", "Bernice", "Bianca", "Brenda", "Brianna", "Caitlin",
      "Camille", "Candice", "Carissa", "Carmen", "Carol", "Caroline", "Cassandra", "Catherine", "Celeste", "Charlene",
      "Charlotte", "Charmaine", "Chelsea", "Clarissa", "Claudia", "Crystal", "Cynthia", "Daphne", "Deborah", "Denise",
      "Diane", "Doris", "Eileen", "Elaine", "Eleanor", "Elena", "Eliza", "Elizabeth", "Ella", "Emily",
      "Emma", "Erika", "Esther", "Eunice", "Evelyn", "Felicia", "Fiona", "Gabrielle", "Geraldine", "Gillian"
    ],
    maleMiddle: [
      "Ming", "Hao", "Jie", "Kai", "Jun", "Xiang", "Yi", "Yu", "Zhe", "Wen",
      "Boon", "Chee", "Choon", "Eng", "Hock", "Hong", "Kiat", "Kok", "Meng", "Seng",
      "Swee", "Tat", "Tee", "Thiam", "Wah", "Yew", "Yong", "Alexander", "Benjamin", "Charles",
      "Daniel", "David", "Edward", "Francis", "George", "Henry", "James", "John", "Joseph", "Michael"
    ],
    femaleMiddle: [
      "Yi", "Hui", "Ling", "Mei", "Ting", "Wen", "Xuan", "Yan", "Ying", "Yu",
      "Bee", "Choo", "Geok", "Hoon", "Kim", "Lee", "Lian", "Mui", "Ngoh", "Pei",
      "Poh", "Siew", "Soo", "Su", "Yoke", "Anne", "Claire", "Elizabeth", "Grace", "Jane",
      "Joy", "Katherine", "Louise", "Marie", "May", "Rose", "Ruth", "Sarah", "Sue", "Victoria"
    ],
    last: [
      "Tan", "Lim", "Lee", "Ng", "Ong", "Wong", "Goh", "Chua", "Chan", "Koh",
      "Teo", "Ang", "Yeo", "Ho", "Low", "Sim", "Tay", "Mok", "Chong", "Chew",
      "Chia", "Chee", "Cheng", "Cheong", "Cheung", "Chiam", "Chiang", "Chiew", "Chin", "Chng",
      "Choo", "Chow", "Chu", "Fong", "Foo", "Gan", "Giam", "Guan", "Heng", "Hong",
      "Hsu", "Huang", "Kang", "Khoo", "Khor", "Kuan", "Kwek", "Lai", "Lam", "Lau",
      "Law", "Leong", "Liew", "Loh", "Loi", "Loke", "Loo", "Lu", "Lui", "Lye",
      "Neo", "Ngiam", "Ngoh", "Oh", "Ooi", "Pang", "Pek", "Phua", "Poon", "Quek",
      "Seah", "See", "Seet", "Seow", "Soh", "Soon", "Su", "Tang", "Teh", "Toh"
    ],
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
    maleFirst: [
      "Amirul", "Hafiz", "Daniel", "Farhan", "Adam", "Irfan", "Syafiq", "Wei", "Jun", "Arvind",
      "Aiman", "Zul", "Harith", "Danish", "Hakim", "Faiz", "Adib", "Afif", "Afiq", "Aidil",
      "Akmal", "Alif", "Amir", "Ammar", "Anas", "Aqil", "Arif", "Ashraf", "Asyraf", "Azhar",
      "Azim", "Aziz", "Azlan", "Azman", "Badrul", "Bryan", "Calvin", "Daryl", "Ehsan", "Fadhil",
      "Fadzil", "Fahmi", "Faisal", "Faizal", "Farid", "Faris", "Fikri", "Firdaus", "Fitri", "Hadi",
      "Haiqal", "Hairul", "Haziq", "Hazim", "Helmi", "Hidayat", "Hilmi", "Hisyam", "Idris", "Ikhwan",
      "Ilham", "Imran", "Iqbal", "Iskandar", "Izham", "Izzat", "Jamil", "Kamal", "Kamarul", "Khairil",
      "Khairul", "Lokman", "Luqman", "Mahadi", "Malik", "Muaz", "Nabil", "Najib", "Naufal", "Nazmi"
    ],
    femaleFirst: [
      "Nurul", "Aisyah", "Siti", "Farah", "Amira", "Nadia", "Mei", "Xin", "Priya", "Hana",
      "Puteri", "Sofia", "Liyana", "Zara", "Balqis", "Anis", "Adibah", "Afiqah", "Aina", "Ain",
      "Alia", "Alya", "Amalina", "Amina", "Aminah", "Anisah", "Aqilah", "Arina", "Atiqah", "Auni",
      "Azira", "Azura", "Dalila", "Damia", "Dania", "Dayana", "Diana", "Dina", "Elina", "Elya",
      "Erina", "Fadhilah", "Farhana", "Fatin", "Fauziah", "Fifi", "Filzah", "Hafizah", "Halimah", "Hanim",
      "Hanis", "Hasanah", "Hidayah", "Husna", "Iffah", "Ika", "Iman", "Insyirah", "Intan", "Irdina",
      "Izzah", "Jannah", "Jasmine", "Julia", "Kamilia", "Kartika", "Khairunnisa", "Khalilah", "Laila", "Lina",
      "Maisarah", "Mardhiah", "Mariam", "Marissa", "Mastura", "Mawaddah", "Maznah", "Mira", "Nabila", "Nadhirah"
    ],
    maleMiddle: [
      "Akmal", "Aliff", "Amir", "Azim", "Aziz", "Bakar", "Daud", "Fadzil", "Faisal", "Farid",
      "Firdaus", "Ghani", "Hadi", "Hakim", "Halim", "Hamid", "Hanif", "Haris", "Hashim", "Haziq",
      "Hilmi", "Ibrahim", "Idris", "Ikram", "Imran", "Irfan", "Ismail", "Jamal", "Kamal", "Karim",
      "Khalid", "Latif", "Luqman", "Mansor", "Naim", "Nasir", "Nizam", "Rasyid", "Razali", "Rizal",
      "Rosli", "Saiful", "Salim", "Shafiq", "Syukri", "Taufik", "Yusri", "Zaki", "Zulkifli"
    ],
    femaleMiddle: [
      "Adila", "Aina", "Aisyah", "Alia", "Amirah", "Anis", "Atikah", "Ayu", "Aziza", "Balqis",
      "Dahlia", "Dalila", "Damia", "Farah", "Fatin", "Fatimah", "Hafiza", "Halima", "Hana", "Hanis",
      "Hasna", "Hidayah", "Husna", "Iman", "Intan", "Izzah", "Jamilah", "Khadijah", "Laila", "Latifah",
      "Liyana", "Maisarah", "Mariam", "Murni", "Nabila", "Nadia", "Najwa", "Nasihah", "Nora", "Nur",
      "Puteri", "Qistina", "Rahmah", "Rania", "Safiyyah", "Salma", "Siti", "Sofea", "Syahirah", "Yasmin"
    ],
    last: [
      "Abdullah", "Rahman", "Ismail", "Tan", "Lim", "Lee", "Wong", "Ahmad", "Ibrahim", "Hassan",
      "Razak", "Yusof", "Subramaniam", "Krishnan", "Zainal", "Omar", "Alias", "Amin", "Anuar", "Arifin",
      "Aziz", "Azman", "Bakar", "Cheah", "Chong", "Daud", "Fadzil", "Ghani", "Halim", "Hamid",
      "Hamzah", "Hanafi", "Harun", "Hashim", "Hussein", "Idris", "Ishak", "Jaafar", "Jamaludin", "Jamil",
      "Kadir", "Kamal", "Karim", "Kassim", "Khalid", "Latiff", "Lau", "Leong", "Liew", "Loh",
      "Mahmud", "Majid", "Malek", "Manaf", "Mansor", "Mat", "Mamat", "Mokhtar", "Muhammad", "Musa",
      "Mustafa", "Nordin", "Osman", "Othman", "Rashid", "Razali", "Roslan", "Rosli", "Saad", "Salleh",
      "Samad", "Sanusi", "Shafie", "Sulaiman", "Tahir", "Talib", "Wahab", "Yaacob", "Yahya", "Zakaria"
    ],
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
    maleFirst: [
      "Somchai", "Nattapong", "Kittisak", "Pongsakorn", "Tanawat", "Chanon", "Thanapol", "Anan", "Kritsada", "Supachai",
      "Prasert", "Worachai", "Teerapat", "Saran", "Niran", "Pichai", "Adisorn", "Akkarat", "Amnat", "Anucha",
      "Anuwat", "Apichat", "Arthit", "Atthaphon", "Boonchu", "Chaiwat", "Chakrit", "Chatchai", "Chawalit", "Danai",
      "Decha", "Ekachai", "Ekkaphong", "Jakkrit", "Jirawat", "Kachen", "Kamol", "Kanok", "Kasin", "Kiat",
      "Kitti", "Kittipong", "Komsan", "Kriangsak", "Manop", "Metha", "Montri", "Narong", "Nattakit", "Nattawut",
      "Noppadon", "Nopphon", "Panya", "Parinya", "Patiphan", "Peerapat", "Phongsak", "Phum", "Pisit", "Pongpat",
      "Pongsathorn", "Pornchai", "Pracha", "Pramote", "Pravit", "Preeda", "Rachata", "Rattapol", "Rungroj", "Sakda",
      "Saksit", "Samart", "Sarawut", "Sathit", "Sirichai", "Sompong", "Somporn", "Somsak", "Subin", "Surachai"
    ],
    femaleFirst: [
      "Nattaya", "Ploy", "Pimchanok", "Kannika", "Siriporn", "Supaporn", "Waraporn", "Lalita", "Anchalee", "Kanya",
      "Sasitorn", "Chutima", "Narin", "Tippawan", "Rattana", "Mali", "Amornrat", "Ananya", "Apinya", "Araya",
      "Areeya", "Arisa", "Benjawan", "Boonma", "Busaba", "Chailai", "Chanya", "Chompoo", "Chuleeporn", "Dara",
      "Darika", "Duangjai", "Duangporn", "Fahsai", "Ganya", "Hathai", "Jintana", "Jiraporn", "Jutamas", "Kalaya",
      "Kamolwan", "Kanchana", "Kanokwan", "Kanyarat", "Kesarin", "Kwan", "Laddawan", "Lakkhana", "Lawan", "Manee",
      "Mayuree", "Montha", "Nalinee", "Nanthida", "Napasorn", "Narumon", "Natthida", "Nicha", "Nid", "Nittaya",
      "Nonglak", "Nuch", "Nuntiya", "Oranuch", "Oratai", "Pachara", "Pailin", "Panida", "Pannita", "Parichat",
      "Patchara", "Patcharin", "Penporn", "Phatchara", "Pichaya", "Pim", "Pimpa", "Porntip", "Pranee", "Preeya"
    ],
    maleMiddle: [
      "Anan", "Boon", "Chai", "Charoen", "Chok", "Dech", "Kiat", "Kong", "Krai", "Mek",
      "Mitr", "Narin", "Nop", "Phol", "Phong", "Pinit", "Porn", "Preecha", "Ratcha", "Rung",
      "Sak", "San", "Sathit", "Serm", "Sin", "Som", "Song", "Sri", "Su", "Sub",
      "Suk", "Sun", "Suriya", "Tep", "Thana", "Thong", "Udom", "Vichai", "Wichit", "Yut"
    ],
    femaleMiddle: [
      "Anong", "Boon", "Bua", "Chai", "Chan", "Chom", "Dao", "Duang", "Fah", "Gaew",
      "Jai", "Kaeo", "Kamol", "Kanok", "Kanya", "Kwan", "Ladda", "Malai", "Mali", "Manee",
      "May", "Nang", "Noi", "Nok", "Nong", "Nuan", "Or", "orn", "Pa", "Pailin",
      "Pan", "Phim", "Pim", "Porn", "Pranee", "Rat", "Rattana", "Saeng", "Sai", "Siri",
      "Sri", "Su", "Suk", "Tip", "Wan", "Wipa"
    ],
    last: [
      "Srisai", "Chanthaburi", "Wongsuwan", "Charoenkul", "Rattanakorn", "Pattana", "Suksawat", "Kongkaew", "Boonmee", "Somsri",
      "Wattana", "Saetang", "Thongchai", "Phanich", "Kaewwong", "Prasit", "Boonsri", "Boonma", "Chaiyaphum", "Chaiyaporn",
      "Chanthra", "Charoensuk", "Choti", "Chuen", "Dej", "Intharaksa", "Jantima", "Kaeo", "Kham", "Khun",
      "Kiat", "Kong", "Kraisorn", "Lert", "Lim", "Manee", "Mee", "Mek", "Muang", "Nakorn",
      "Nimit", "Niran", "Nit", "Ocha", "Panya", "Phet", "Phong", "Phu", "Pim", "Pitak",
      "Pong", "Prachuab", "Pradhan", "Preecha", "Prom", "Raksa", "Rangsit", "Rattanaporn", "Roong", "Saeng",
      "Saelee", "SaeLim", "Saelao", "Saeung", "Sakda", "Sanit", "Sappaya", "Sathorn", "Sawang", "Sena",
      "Singha", "Siripong", "Sombat", "Somboon", "Somchai", "Songkram", "Soontorn", "Sorn", "Sri", "Subin"
    ],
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
    maleFirst: [
      "Oliver", "Jack", "William", "Noah", "Thomas", "Lachlan", "Cooper", "Liam", "Harrison", "Samuel",
      "Charlie", "Max", "Ethan", "Archer", "Oscar", "Leo", "Alexander", "Angus", "Archie", "Arthur",
      "Asher", "Austin", "Beau", "Benjamin", "Billy", "Blake", "Braxton", "Caleb", "Callum", "Cameron",
      "Carter", "Charles", "Connor", "Daniel", "Darcy", "David", "Declan", "Dylan", "Edward", "Eli",
      "Elijah", "Elliot", "Felix", "Finn", "Fletcher", "Flynn", "Gabriel", "George", "Harvey", "Hayden",
      "Henry", "Hudson", "Hugo", "Hunter", "Isaac", "Jackson", "Jacob", "James", "Jasper", "Jaxon",
      "Jayden", "Jordan", "Joseph", "Joshua", "Jude", "Kai", "Levi", "Lincoln", "Logan", "Louis",
      "Lucas", "Luke", "Mason", "Matthew", "Mitchell", "Nate", "Nathan", "Nicholas", "Owen", "Parker"
    ],
    femaleFirst: [
      "Charlotte", "Olivia", "Amelia", "Isla", "Mia", "Ava", "Grace", "Chloe", "Willow", "Matilda",
      "Sophie", "Harper", "Ruby", "Sienna", "Zoe", "Evie", "Abigail", "Addison", "Adelaide", "Alice",
      "Amelie", "Annabelle", "Aria", "Audrey", "Aurora", "Bella", "Billie", "Brooklyn", "Camilla", "Claire",
      "Clara", "Daisy", "Delilah", "Eleanor", "Elena", "Eliza", "Elizabeth", "Ella", "Ellie", "Eloise",
      "Elsie", "Emilia", "Emily", "Emma", "Eva", "Evelyn", "Florence", "Frankie", "Freya", "Georgia",
      "Hannah", "Harriet", "Hazel", "Heidi", "Holly", "Imogen", "Indiana", "Indie", "Isabel", "Isabella",
      "Isabelle", "Ivy", "Jade", "Jasmine", "Josephine", "Lacey", "Layla", "Leah", "Lillian", "Lily",
      "Lola", "Lucy", "Luna", "Mackenzie", "Maddison", "Madison", "Maeve", "Maggie", "Maya", "Mila"
    ],
    maleMiddle: [
      "Alan", "Alexander", "Andrew", "Anthony", "Arthur", "Bruce", "Charles", "Christopher", "Colin", "Craig",
      "Daniel", "David", "Douglas", "Edward", "Francis", "Geoffrey", "George", "Graham", "Grant", "Gregory",
      "Henry", "Hugh", "Ian", "James", "John", "Joseph", "Keith", "Kenneth", "Lawrence", "Lee",
      "Malcolm", "Mark", "Martin", "Matthew", "Michael", "Neil", "Patrick", "Paul", "Peter", "Philip",
      "Raymond", "Richard", "Robert", "Ross", "Scott", "Stephen", "Thomas", "Trevor", "Wayne", "William"
    ],
    femaleMiddle: [
      "Alice", "Anne", "Belle", "Beth", "Brooke", "Catherine", "Claire", "Dawn", "Diane", "Elaine",
      "Eleanor", "Elizabeth", "Ellen", "Faye", "Florence", "Frances", "Georgia", "Grace", "Hannah", "Helen",
      "Hope", "Irene", "Jane", "Jean", "Joanne", "Joy", "Judith", "June", "Kate", "Katherine",
      "Kay", "Lauren", "Lee", "Leigh", "Louise", "Lucy", "Lynn", "Mae", "Margaret", "Marie",
      "May", "Michelle", "Nicole", "Paige", "Rae", "Renee", "Rose", "Ruth", "Sarah", "Victoria"
    ],
    last: [
      "Smith", "Jones", "Williams", "Brown", "Wilson", "Taylor", "Morton", "White", "Martin", "Anderson",
      "Thompson", "Nguyen", "Walker", "Harris", "Ryan", "Campbell", "Adams", "Allen", "Bailey", "Baker",
      "Bell", "Bennett", "Black", "Boyd", "Brooks", "Bryant", "Burke", "Burns", "Butler", "Byrne",
      "Cameron", "Carter", "Chapman", "Clark", "Clarke", "Collins", "Cook", "Cooper", "Cox", "Crawford",
      "Cunningham", "Davidson", "Davies", "Davis", "Dawson", "Dixon", "Doherty", "Donaldson", "Doyle", "Duncan",
      "Edwards", "Elliott", "Ellis", "Evans", "Ferguson", "Fisher", "Fitzgerald", "Fletcher", "Ford", "Foster",
      "Fox", "Fraser", "Gallagher", "Gibson", "Graham", "Grant", "Gray", "Green", "Hall", "Hamilton",
      "Hancock", "Harvey", "Hayes", "Henderson", "Hill", "Holmes", "Howard", "Hughes", "Hunt", "Hunter"
    ],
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
    maleFirst: [
      "Liam", "Noah", "Jackson", "Lucas", "Benjamin", "Oliver", "Ethan", "Nathan", "William", "Logan",
      "Leo", "Owen", "Gabriel", "Samuel", "Thomas", "Caleb", "Adam", "Aiden", "Alexander", "Alexis",
      "Andrew", "Anthony", "Arthur", "Austin", "Caleb", "Carter", "Charles", "Christian", "Christopher", "Cole",
      "Connor", "Cooper", "Daniel", "David", "Declan", "Dominic", "Dylan", "Eli", "Elias", "Elijah",
      "Emile", "Emmett", "Eric", "Evan", "Felix", "Finn", "Gavin", "George", "Grayson", "Harrison",
      "Hayden", "Henri", "Henry", "Hudson", "Hunter", "Ian", "Isaac", "Jack", "Jacob", "James",
      "Jasper", "Jayden", "Jeremy", "John", "Jonathan", "Jordan", "Joseph", "Joshua", "Jude", "Julian",
      "Justin", "Levi", "Lincoln", "Louis", "Luke", "Mason", "Mateo", "Matthew", "Max", "Maxwell"
    ],
    femaleFirst: [
      "Olivia", "Emma", "Charlotte", "Amelia", "Sophia", "Chloe", "Maya", "Ava", "Alice", "Hannah",
      "Zoe", "Emily", "Claire", "Grace", "Abigail", "Mila", "Addison", "Adeline", "Adele", "Alexa",
      "Alexandra", "Alexis", "Allison", "Alyssa", "Amelie", "Anna", "Annabelle", "Aria", "Ariana", "Aubrey",
      "Audrey", "Aurora", "Autumn", "Avery", "Beatrice", "Bella", "Brianna", "Brooklyn", "Camille", "Caroline",
      "Clara", "Cora", "Delilah", "Eleanor", "Elena", "Eliana", "Elizabeth", "Ella", "Ellie", "Eloise",
      "Emilia", "Eva", "Evelyn", "Everly", "Florence", "Gabrielle", "Georgia", "Hailey", "Harper", "Hazel",
      "Isabella", "Isabelle", "Isla", "Ivy", "Jade", "Jasmine", "Josephine", "Julia", "Juliette", "Katherine",
      "Kaylee", "Kinsley", "Lauren", "Layla", "Leah", "Lillian", "Lily", "Lucy", "Luna", "Lydia"
    ],
    maleMiddle: [
      "Alan", "Alexander", "Andre", "Andrew", "Anthony", "Arthur", "Benjamin", "Charles", "Christopher", "Claude",
      "Daniel", "David", "Denis", "Donald", "Douglas", "Edward", "Etienne", "Francis", "Francois", "George",
      "Gordon", "Grant", "Henri", "Henry", "Jacques", "James", "Jean", "John", "Joseph", "Kenneth",
      "Laurent", "Lawrence", "Louis", "Luc", "Marc", "Martin", "Matthew", "Michael", "Michel", "Nicholas",
      "Olivier", "Patrick", "Paul", "Peter", "Philip", "Pierre", "Richard", "Robert", "Thomas", "William"
    ],
    femaleMiddle: [
      "Alice", "Amelie", "Anne", "Beatrice", "Camille", "Caroline", "Catherine", "Celine", "Charlotte", "Claire",
      "Clara", "Danielle", "Denise", "Diane", "Eleanor", "Elise", "Elizabeth", "Emily", "Emma", "Evelyn",
      "Florence", "Frances", "Francoise", "Genevieve", "Grace", "Hannah", "Helen", "Helene", "Irene", "Isabelle",
      "Jane", "Jean", "Jeanne", "Josephine", "Julie", "Katherine", "Lauren", "Louise", "Lucie", "Lynn",
      "Madeleine", "Margaret", "Marie", "Michelle", "Nicole", "Paige", "Rose", "Ruth", "Sarah", "Victoria"
    ],
    last: [
      "Smith", "Brown", "Tremblay", "Martin", "Roy", "Gagnon", "Lee", "Wilson", "Johnson", "MacDonald",
      "Taylor", "Campbell", "Anderson", "Leblanc", "Bouchard", "Gauthier", "Morin", "Lavoie", "Fortin", "Gagne",
      "Ouellet", "Pelletier", "Belanger", "Levesque", "Bergeron", "Cote", "Poirier", "Girard", "Boucher", "Simard",
      "Beaulieu", "Cloutier", "Dube", "Paquette", "Michaud", "Nadeau", "Savard", "Thibault", "Lapointe", "Lefebvre",
      "Adams", "Allen", "Baker", "Bell", "Bennett", "Cameron", "Clark", "Clarke", "Collins", "Cook",
      "Cooper", "Davis", "Edwards", "Evans", "Fisher", "Fraser", "Graham", "Grant", "Gray", "Green",
      "Hall", "Hamilton", "Harris", "Henderson", "Hill", "Hughes", "Jackson", "Johnston", "Jones", "Kelly",
      "Kennedy", "King", "MacLeod", "Miller", "Mitchell", "Moore", "Morrison", "Murphy", "Murray", "Nelson"
    ],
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
    maleFirst: [
      "Miguel", "Arthur", "Gael", "Heitor", "Theo", "Davi", "Gabriel", "Bernardo", "Samuel", "Joao",
      "Pedro", "Lucas", "Matheus", "Rafael", "Gustavo", "Felipe", "Adriano", "Alexandre", "Andre", "Antonio",
      "Augusto", "Bento", "Bruno", "Caio", "Carlos", "Caua", "Cesar", "Daniel", "Danilo", "Diego",
      "Diogo", "Eduardo", "Emanuel", "Enzo", "Erick", "Estevao", "Fabio", "Fernando", "Francisco", "Guilherme",
      "Henrique", "Hugo", "Iago", "Igor", "Isaac", "Joaquim", "Jorge", "Jose", "Juan", "Juliano",
      "Julio", "Kauã", "Leandro", "Leonardo", "Levi", "Lorenzo", "Luan", "Lucca", "Luciano", "Luis",
      "Luiz", "Marcelo", "Marcio", "Marcos", "Mateus", "Mauricio", "Murilo", "Nathan", "Nicolas", "Noah",
      "Otavio", "Paulo", "Pietro", "Raul", "Renan", "Renato", "Ricardo", "Rodrigo", "Ruan", "Thiago"
    ],
    femaleFirst: [
      "Helena", "Alice", "Laura", "Maria", "Sophia", "Manuela", "Maite", "Liz", "Cecilia", "Isabella",
      "Luisa", "Eloa", "Julia", "Valentina", "Beatriz", "Mariana", "Adriana", "Agatha", "Alana", "Aline",
      "Amanda", "Ana", "Andrea", "Antonella", "Ayla", "Barbara", "Bianca", "Brenda", "Bruna", "Camila",
      "Carla", "Carolina", "Catarina", "Clara", "Clarice", "Cristina", "Daniela", "Debora", "Diana", "Eduarda",
      "Elisa", "Eloah", "Emanuely", "Emilly", "Esther", "Eva", "Fabiana", "Fernanda", "Flavia", "Gabriela",
      "Giovanna", "Gisele", "Heloisa", "Isabel", "Isadora", "Isis", "Joana", "Juliana", "Lara", "Larissa",
      "Lavinia", "Leticia", "Livia", "Lorena", "Luana", "Luciana", "Luna", "Malu", "Marcela", "Marcia",
      "Mariah", "Marina", "Maya", "Melissa", "Milena", "Mirella", "Natalia", "Nathalia", "Nicole", "Nina"
    ],
    maleMiddle: [
      "Afonso", "Alberto", "Alexandre", "Alfonso", "Andre", "Antonio", "Augusto", "Batista", "Bento", "Bernardo",
      "Bruno", "Caio", "Carlos", "Cesar", "Claudio", "Cristiano", "Daniel", "Davi", "Eduardo", "Emanuel",
      "Enrique", "Fabio", "Felipe", "Fernando", "Francisco", "Gabriel", "Geraldo", "Guilherme", "Gustavo", "Henrique",
      "Hugo", "Joao", "Joaquim", "Jorge", "Jose", "Leandro", "Leonardo", "Lucas", "Luis", "Luiz",
      "Marcelo", "Marcos", "Mateus", "Miguel", "Paulo", "Pedro", "Rafael", "Ricardo", "Rodrigo", "Vitor"
    ],
    femaleMiddle: [
      "Adriana", "Alice", "Aline", "Amanda", "Ana", "Andrea", "Angela", "Antonia", "Aparecida", "Beatriz",
      "Bianca", "Bruna", "Camila", "Carla", "Carolina", "Catarina", "Cecilia", "Clara", "Claudia", "Cristina",
      "Daniela", "Eduarda", "Elaine", "Eliane", "Elisa", "Eloisa", "Erica", "Fabiana", "Fatima", "Fernanda",
      "Flavia", "Francisca", "Gabriela", "Giovanna", "Helena", "Heloisa", "Isabel", "Isadora", "Joana", "Julia",
      "Juliana", "Laura", "Leticia", "Lucia", "Luciana", "Luisa", "Manuela", "Maria", "Mariana", "Paula"
    ],
    last: [
      "Silva", "Santos", "Oliveira", "Souza", "Rodrigues", "Ferreira", "Alves", "Pereira", "Lima", "Gomes",
      "Costa", "Ribeiro", "Martins", "Carvalho", "Almeida", "Lopes", "Soares", "Fernandes", "Vieira", "Barbosa",
      "Rocha", "Dias", "Nascimento", "Andrade", "Moreira", "Nunes", "Marques", "Machado", "Mendes", "Freitas",
      "Cardoso", "Ramos", "Goncalves", "Santana", "Teixeira", "Araujo", "Batista", "Borges", "Campos", "Castro",
      "Cavalcante", "Coelho", "Correia", "Cruz", "Cunha", "Duarte", "Farias", "Figueiredo", "Fonseca", "Franco",
      "Garcia", "Guimaraes", "Henriques", "Jesus", "Leal", "Leite", "Maciel", "Magalhaes", "Maia", "Medeiros",
      "Melo", "Miranda", "Monteiro", "Moraes", "Moura", "Neves", "Nogueira", "Pacheco", "Paiva", "Peixoto",
      "Pinto", "Pires", "Prado", "Queiroz", "Reis", "Rezende", "Sales", "Sampaio", "Siqueira", "Tavares"
    ],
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
    maleFirst: [
      "Mohammed", "Omar", "Ali", "Zayed", "Rashid", "Ahmed", "Khalid", "Saeed", "Hamdan", "Tariq",
      "Faisal", "Sultan", "Mansoor", "Youssef", "Nasser", "Kareem", "Abdulla", "Abdulrahman", "Adel", "Ahmad",
      "Ammar", "Anas", "Ayman", "Bader", "Bilal", "Ebrahim", "Eissa", "Essa", "Fahad", "Fares",
      "Faris", "Ghanim", "Habib", "Hadi", "Hamad", "Hamed", "Hamza", "Harib", "Hasan", "Hassan",
      "Hatem", "Hazza", "Humaid", "Ibrahim", "Imad", "Issa", "Jaber", "Jamal", "Jassim", "Kamil",
      "Khalfan", "Khalifa", "Majed", "Majid", "Maktoum", "Marwan", "Masoud", "Mubarak", "Musa", "Mustafa",
      "Nabil", "Nader", "Nahyan", "Nasser", "Nawaf", "Obaid", "Osama", "Qasim", "Rami", "Rashed",
      "Saad", "Sager", "Saif", "Salem", "Salim", "Salman", "Sami", "Saqr", "Shamma", "Suhail"
    ],
    femaleFirst: [
      "Fatima", "Mariam", "Aisha", "Noura", "Sara", "Hessa", "Shamma", "Amna", "Latifa", "Meera",
      "Reem", "Alia", "Dana", "Salma", "Noor", "Layla", "Afra", "Ahood", "Amani", "Amina",
      "Anood", "Arwa", "Asma", "Aysha", "Azza", "Badriya", "Basma", "Budoor", "Buthaina", "Dalal",
      "Deema", "Dhabya", "Eman", "Fajr", "Farah", "Ghada", "Ghalia", "Hajar", "Hala", "Halima",
      "Hamda", "Hana", "Hanan", "Hind", "Huda", "Iman", "Jawaher", "Jood", "Jumana", "Khadija",
      "Khawla", "Kholoud", "Laila", "Lama", "Lamia", "Lana", "Leen", "Lina", "Lubna", "Lulwa",
      "Maha", "Mahra", "Maitha", "Malak", "Manal", "Marwa", "Maryam", "May", "Maysa", "Mira",
      "Moza", "Muna", "Nada", "Nadia", "Nawal", "Nayla", "Noora", "Nour", "Nouf", "Ohood"
    ],
    maleMiddle: [
      "Abdulla", "Ahmad", "Ahmed", "Ali", "Bader", "Ebrahim", "Fahad", "Faisal", "Hamad", "Hamdan",
      "Hasan", "Hassan", "Humaid", "Ibrahim", "Jaber", "Jamal", "Jassim", "Khalfan", "Khalid", "Khalifa",
      "Majid", "Mansoor", "Marwan", "Mohammed", "Mubarak", "Nasser", "Obaid", "Omar", "Rashed", "Rashid",
      "Saad", "Saeed", "Saif", "Salem", "Salim", "Salman", "Suhail", "Sultan", "Tariq", "Youssef",
      "Zayed"
    ],
    femaleMiddle: [
      "Aisha", "Alia", "Amina", "Amna", "Asma", "Aysha", "Azza", "Dalal", "Dana", "Eman",
      "Farah", "Fatima", "Hajar", "Halima", "Hamda", "Hana", "Hessa", "Hind", "Huda", "Iman",
      "Khadija", "Khawla", "Laila", "Latifa", "Layla", "Maitha", "Mariam", "Maryam", "Meera", "Moza",
      "Muna", "Nada", "Nadia", "Noor", "Noura", "Reem", "Salma", "Sara", "Shamma", "Shaikha"
    ],
    last: [
      "Al Maktoum", "Al Nahyan", "Al Mansoori", "Al Ketbi", "Al Suwaidi", "Al Shamsi", "Al Mazrouei", "Al Nuaimi", "Al Zaabi", "Al Dhaheri",
      "Al Hashimi", "Al Falasi", "Al Qasimi", "Al Marri", "Al Muhairi", "Al Balushi", "Al Ameri", "Al Ali", "Al Ahbabi", "Al Blooshi",
      "Al Dhanhani", "Al Dosari", "Al Farsi", "Al Ghafli", "Al Hammadi", "Al Harthi", "Al Hashemi", "Al Hosani", "Al Jaber", "Al Janahi",
      "Al Kaabi", "Al Kalbani", "Al Karbi", "Al Kendi", "Al Khoori", "Al Kindi", "Al Kuwaiti", "Al Mahri", "Al Maamari", "Al Mheiri",
      "Al Muharrami", "Al Mutawa", "Al Naqbi", "Al Neyadi", "Al Qubaisi", "Al Raisi", "Al Rumaithi", "Al Sabri", "Al Sayegh", "Al Shehhi",
      "Al Shihi", "Al Tayer", "Al Tunaiji", "Al Yammahi", "Al Yasi", "Al Zadjali", "Al Zarooni", "AlZubaidi", "Bin Sulayem", "Bin Zayed"
    ],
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

const pickDistinct = (arr, excludeSet) => {
  const filtered = arr.filter((x) => !excludeSet.has(String(x || "").toLowerCase()));
  return pick(filtered.length ? filtered : arr);
};

export const getPersonaPoolStats = () => {
  const stats = {};
  for (const [code, spec] of Object.entries(REGION_DATA)) {
    stats[code] = {
      maleFirst: spec.maleFirst.length,
      femaleFirst: spec.femaleFirst.length,
      maleMiddle: spec.maleMiddle.length,
      femaleMiddle: spec.femaleMiddle.length,
      last: spec.last.length,
    };
  }
  return stats;
};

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
  const firstPool = gender === "Male" ? spec.maleFirst : spec.femaleFirst;
  const middlePool = gender === "Male" ? spec.maleMiddle : spec.femaleMiddle;
  const first = pick(firstPool);
  const middle = pickDistinct(middlePool, new Set([first.toLowerCase()]));
  const last = pickDistinct(spec.last, new Set([first.toLowerCase(), middle.toLowerCase()]));
  const fullName = `${first} ${middle} ${last}`;
  const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const fSlug = slug(first) || "user";
  const mSlug = slug(middle);
  const lSlug = slug(last);
  const username = randInt(0, 1) === 0
    ? `${fSlug}${mSlug.slice(0, 4)}${lSlug.slice(0, 6)}${randInt(10, 999)}`
    : `${fSlug}${mSlug.slice(0, 1)}${lSlug.slice(0, 8)}${randInt(10, 999)}`;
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
    middle_name: middle,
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
  const slug = (s, max = 10) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, max);
  const f = slug(persona?.first_name, 10) || "user";
  const m = slug(persona?.middle_name, 10);
  const l = slug(persona?.last_name, 10) || "mail";
  if (m) return `${f}.${m}.${l}${randInt(10, 99)}`;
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
