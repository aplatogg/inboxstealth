// language: JavaScript, file: src/persona.js, target: Cloudflare Workers
// Native worldwide identity & Google-Maps-valid address generator (zero external APIs).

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
  { code: "random", label: "Acak (Worldwide)", flag: "🌐" },
  { code: "id", label: "Indonesia", flag: "🇮🇩" },
  { code: "jp", label: "Jepang", flag: "🇯🇵" },
  { code: "kr", label: "Korea Selatan", flag: "🇰🇷" },
  { code: "cn", label: "China", flag: "🇨🇳" },
  { code: "us", label: "Amerika Serikat", flag: "🇺🇸" },
  { code: "eu", label: "Eropa", flag: "🇪🇺" },
  { code: "sg", label: "Singapura", flag: "🇸🇬" },
  { code: "au", label: "Australia", flag: "🇦🇺" },
  { code: "ca", label: "Kanada", flag: "🇨🇦" },
];

const REGION_DATA = {
  id: {
    label: "Indonesia",
    country: "Indonesia",
    country_code: "ID",
    maleFirst: ["Aditya", "Bagas", "Bima", "Dimas", "Fajar", "Galih", "Hendra", "Ilham", "Kurniawan", "Naufal", "Rafi", "Rizky", "Satria", "Teguh", "Yusuf", "Zaki"],
    femaleFirst: ["Alya", "Anisa", "Citra", "Dewi", "Fitri", "Intan", "Kartika", "Lestari", "Maya", "Nadia", "Putri", "Rahma", "Sari", "Tari", "Wulan", "Zahra"],
    last: ["Pratama", "Saputra", "Wijaya", "Kusuma", "Nugroho", "Santoso", "Hidayat", "Permana", "Ramadhan", "Siregar", "Hakim", "Mahendra", "Purnama", "Utama", "Gunawan", "Setiawan"],
    phone: () => `+62 8${randInt(1, 9)}${randInt(1, 9)}-${digits(4)}-${digits(4)}`,
    addresses: [
      { street: "Jl. Jend. Sudirman Kav. 52-53, Senayan", city: "Jakarta Selatan", state: "DKI Jakarta", zip: "12190", lat: -6.22496, lng: 106.80876 },
      { street: "Jl. M.H. Thamrin No. 1, Menteng", city: "Jakarta Pusat", state: "DKI Jakarta", zip: "10310", lat: -6.19505, lng: 106.82348 },
      { street: "Jl. Asia Afrika No. 65, Braga", city: "Bandung", state: "Jawa Barat", zip: "40111", lat: -6.92116, lng: 107.60755 },
      { street: "Jl. Tunjungan No. 1-3, Genteng", city: "Surabaya", state: "Jawa Timur", zip: "60275", lat: -7.25874, lng: 112.73851 },
      { street: "Jl. Malioboro No. 56, Danurejan", city: "Yogyakarta", state: "DI Yogyakarta", zip: "55213", lat: -7.79258, lng: 110.36584 },
      { street: "Jl. Pemuda No. 118, Sekayu", city: "Semarang", state: "Jawa Tengah", zip: "50132", lat: -6.98229, lng: 110.41262 },
      { street: "Jl. Raya Kuta No. 98, Kuta", city: "Badung", state: "Bali", zip: "80361", lat: -8.72041, lng: 115.17488 },
      { street: "Jl. Balai Kota No. 2, Kesawan", city: "Medan", state: "Sumatera Utara", zip: "20111", lat: 3.59125, lng: 98.67689 },
    ],
  },
  jp: {
    label: "Jepang",
    country: "Japan",
    country_code: "JP",
    maleFirst: ["Haruto", "Ren", "Yuto", "Sota", "Kaito", "Minato", "Riku", "Takumi", "Kenji", "Daiki", "Shota", "Yuki", "Kenta", "Naoki", "Ryota", "Kazuki"],
    femaleFirst: ["Yui", "Hina", "Aoi", "Sakura", "Mio", "Rin", "Haruka", "Mei", "Nanami", "Yuna", "Koharu", "Akari", "Ayaka", "Misaki", "Sora", "Kanon"],
    last: ["Sato", "Suzuki", "Takahashi", "Tanaka", "Watanabe", "Ito", "Yamamoto", "Nakamura", "Kobayashi", "Kato", "Yoshida", "Yamada", "Sasaki", "Yamaguchi", "Matsumoto", "Inoue"],
    phone: () => `+81 90-${digits(4)}-${digits(4)}`,
    addresses: [
      { street: "2-24-12 Shibuya, Shibuya-ku", city: "Tokyo", state: "Tokyo", zip: "150-6190", lat: 35.65851, lng: 139.70134 },
      { street: "1-9-1 Marunouchi, Chiyoda-ku", city: "Tokyo", state: "Tokyo", zip: "100-0005", lat: 35.68124, lng: 139.76712 },
      { street: "3-1-1 Umeda, Kita-ku", city: "Osaka", state: "Osaka", zip: "530-8202", lat: 34.70249, lng: 135.49595 },
      { street: "901 Higashishiokoji Kamadonocho, Shimogyo-ku", city: "Kyoto", state: "Kyoto", zip: "600-8216", lat: 34.98585, lng: 135.75877 },
      { street: "1-1-4 Meieki, Nakamura-ku", city: "Nagoya", state: "Aichi", zip: "450-6001", lat: 35.17092, lng: 136.88154 },
      { street: "1-1 Hakataekichuogai, Hakata-ku", city: "Fukuoka", state: "Fukuoka", zip: "812-0012", lat: 33.58973, lng: 130.42073 },
      { street: "2-16-1 Minatomirai, Nishi-ku", city: "Yokohama", state: "Kanagawa", zip: "220-0012", lat: 35.45674, lng: 139.63274 },
      { street: "2-5 Kita 5-jo Nishi, Chuo-ku", city: "Sapporo", state: "Hokkaido", zip: "060-0005", lat: 43.06866, lng: 141.35076 },
    ],
  },
  kr: {
    label: "Korea Selatan",
    country: "South Korea",
    country_code: "KR",
    maleFirst: ["Minjun", "Seojun", "Doyun", "Siwoo", "Jiwon", "Hyunwoo", "Jihoon", "Junseo", "Seungmin", "Taehyun", "Jaehyun", "Donghyun", "Sungmin", "Yechan", "Jinhyeong", "Gunwoo"],
    femaleFirst: ["Seoyeon", "Seoyun", "Jiwoo", "Haerin", "Minji", "Soojin", "Yuna", "Jisoo", "Chaeyoung", "Eunbi", "Hayeon", "Dabin", "Nayeon", "Sumin", "Yerim", "Jihye"],
    last: ["Kim", "Lee", "Park", "Choi", "Jung", "Kang", "Cho", "Yoon", "Jang", "Lim", "Han", "Oh", "Seo", "Shin", "Kwon", "Hwang"],
    phone: () => `+82 10-${digits(4)}-${digits(4)}`,
    addresses: [
      { street: "396 Gangnam-daero, Gangnam-gu", city: "Seoul", state: "Seoul", zip: "06232", lat: 37.49795, lng: 127.02762 },
      { street: "110 Sejong-daero, Jung-gu", city: "Seoul", state: "Seoul", zip: "04524", lat: 37.56654, lng: 126.97797 },
      { street: "300 Olympic-ro, Songpa-gu", city: "Seoul", state: "Seoul", zip: "05551", lat: 37.51256, lng: 127.10254 },
      { street: "35 Centumnam-daero, Haeundae-gu", city: "Busan", state: "Busan", zip: "48058", lat: 35.16889, lng: 129.12961 },
      { street: "272 Gonghang-ro, Jung-gu", city: "Incheon", state: "Incheon", zip: "22382", lat: 37.44925, lng: 126.45141 },
      { street: "161 Dongdaegu-ro, Dong-gu", city: "Daegu", state: "Daegu", zip: "41229", lat: 35.87966, lng: 128.62853 },
      { street: "215 Jungang-ro, Dong-gu", city: "Daejeon", state: "Daejeon", zip: "34618", lat: 36.33249, lng: 127.43421 },
      { street: "929 Hyowon-ro, Paldal-gu", city: "Suwon", state: "Gyeonggi-do", zip: "16455", lat: 37.26596, lng: 127.00011 },
    ],
  },
  cn: {
    label: "China",
    country: "China",
    country_code: "CN",
    maleFirst: ["Wei", "Hao", "Jun", "Lei", "Ming", "Zhiqiang", "Jian", "Peng", "Tao", "Bo", "Yu", "Zihan", "Haoran", "Chen", "Kaitian", "Yichen"],
    femaleFirst: ["Fang", "Jing", "Li", "Min", "Yan", "Xin", "Yuqi", "Zixuan", "Meng", "Yuhan", "Qing", "Xinyi", "Ruoxi", "Shuhan", "Ying", "Mei"],
    last: ["Wang", "Li", "Zhang", "Liu", "Chen", "Yang", "Huang", "Zhao", "Wu", "Zhou", "Xu", "Sun", "Ma", "Zhu", "Hu", "Guo"],
    phone: () => `+86 13${randInt(0, 9)}-${digits(4)}-${digits(4)}`,
    addresses: [
      { street: "1 Jianguomenwai Avenue, Chaoyang District", city: "Beijing", state: "Beijing", zip: "100004", lat: 39.90872, lng: 116.45849 },
      { street: "100 Century Avenue, Pudong New Area", city: "Shanghai", state: "Shanghai", zip: "200120", lat: 31.23482, lng: 121.50763 },
      { street: "6008 Shennan Boulevard, Futian District", city: "Shenzhen", state: "Guangdong", zip: "518038", lat: 22.54310, lng: 114.05787 },
      { street: "222 Tianhe Road, Tianhe District", city: "Guangzhou", state: "Guangdong", zip: "510620", lat: 23.13384, lng: 113.32491 },
      { street: "88 Yan'an Road, Shangcheng District", city: "Hangzhou", state: "Zhejiang", zip: "310002", lat: 30.25122, lng: 120.16311 },
      { street: "199 Jinjiang Road, Jinjiang District", city: "Chengdu", state: "Sichuan", zip: "610016", lat: 30.65423, lng: 104.08152 },
      { street: "18 Zhongshan Road, Xuanwu District", city: "Nanjing", state: "Jiangsu", zip: "210005", lat: 32.04388, lng: 118.78442 },
      { street: "192 Jiefang Avenue, Jianghan District", city: "Wuhan", state: "Hubei", zip: "430022", lat: 30.58435, lng: 114.27337 },
    ],
  },
  us: {
    label: "Amerika Serikat",
    country: "United States",
    country_code: "US",
    maleFirst: ["Liam", "Noah", "Oliver", "Ethan", "Lucas", "Mason", "Logan", "James", "Benjamin", "Elijah", "Caleb", "Nathan", "Owen", "Daniel", "Henry", "Jack"],
    femaleFirst: ["Olivia", "Emma", "Sophia", "Amelia", "Ava", "Mia", "Charlotte", "Harper", "Evelyn", "Abigail", "Emily", "Chloe", "Grace", "Hannah", "Lily", "Zoe"],
    last: ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Wilson", "Anderson", "Taylor", "Moore"],
    phone: () => `+1 (${randInt(201, 989)}) ${randInt(200, 999)}-${digits(4)}`,
    addresses: [
      { street: "350 Fifth Avenue", city: "New York", state: "NY", zip: "10118", lat: 40.74844, lng: -73.98566 },
      { street: "1100 Congress Avenue", city: "Austin", state: "TX", zip: "78701", lat: 30.27467, lng: -97.74035 },
      { street: "400 Broad Street", city: "Seattle", state: "WA", zip: "98109", lat: 47.62051, lng: -122.34928 },
      { street: "233 S Wacker Drive", city: "Chicago", state: "IL", zip: "60606", lat: 41.87888, lng: -87.63591 },
      { street: "6801 Hollywood Blvd", city: "Los Angeles", state: "CA", zip: "90028", lat: 34.10156, lng: -118.33873 },
      { street: "555 Market Street", city: "San Francisco", state: "CA", zip: "94105", lat: 37.78971, lng: -122.40008 },
      { street: "100 Biscayne Blvd", city: "Miami", state: "FL", zip: "33132", lat: 25.77512, lng: -80.18734 },
      { street: "800 Boylston Street", city: "Boston", state: "MA", zip: "02199", lat: 42.34721, lng: -71.08251 },
    ],
  },
  eu: {
    label: "Eropa",
    country: "Europe",
    country_code: "EU",
    maleFirst: ["Lukas", "Matteo", "Hugo", "Louis", "Finn", "Felix", "Julian", "Sebastien", "Henrik", "Oliver", "Marco", "Leon", "Gabriel", "Arthur", "Maximilian", "Stefan"],
    femaleFirst: ["Emma", "Sofia", "Clara", "Amelie", "Hannah", "Elena", "Charlotte", "Julia", "Freya", "Camille", "Lina", "Beatrice", "Mila", "Laura", "Nora", "Eva"],
    last: ["Mueller", "Schmidt", "Bernard", "Dubois", "Rossi", "Bianchi", "De Vries", "Bakker", "Garcia", "Fernandez", "Weber", "Fischer", "Meyer", "Lefevre", "Moreau", "Jansen"],
    phoneByCountry: {
      DE: () => `+49 17${randInt(0, 9)} ${digits(7)}`,
      FR: () => `+33 6 ${digits(2)} ${digits(2)} ${digits(2)} ${digits(2)}`,
      NL: () => `+31 6 ${digits(8)}`,
      GB: () => `+44 7700 ${digits(6)}`,
      ES: () => `+34 6${digits(2)} ${digits(3)} ${digits(3)}`,
      IT: () => `+39 3${digits(2)} ${digits(3)} ${digits(4)}`,
    },
    addresses: [
      { street: "Friedrichstrasse 43", city: "Berlin", state: "Berlin", zip: "10117", country: "Germany", country_code: "DE", lat: 52.50744, lng: 13.39039 },
      { street: "Marienplatz 8", city: "Munich", state: "Bavaria", zip: "80331", country: "Germany", country_code: "DE", lat: 48.13715, lng: 11.57612 },
      { street: "10 Avenue des Champs-Elysees", city: "Paris", state: "Ile-de-France", zip: "75008", country: "France", country_code: "FR", lat: 48.86697, lng: 2.31325 },
      { street: "Damrak 1", city: "Amsterdam", state: "North Holland", zip: "1012 LG", country: "Netherlands", country_code: "NL", lat: 52.37795, lng: 4.89801 },
      { street: "221B Baker Street", city: "London", state: "Greater London", zip: "NW1 6XE", country: "United Kingdom", country_code: "GB", lat: 51.52377, lng: -0.15854 },
      { street: "Paseo de la Castellana 259", city: "Madrid", state: "Madrid", zip: "28046", country: "Spain", country_code: "ES", lat: 40.47741, lng: -3.68816 },
      { street: "Via del Corso 184", city: "Rome", state: "Lazio", zip: "00186", country: "Italy", country_code: "IT", lat: 41.89941, lng: 12.48126 },
      { street: "Piazza del Duomo 1", city: "Milan", state: "Lombardy", zip: "20122", country: "Italy", country_code: "IT", lat: 45.46421, lng: 9.19002 },
    ],
  },
  sg: {
    label: "Singapura",
    country: "Singapore",
    country_code: "SG",
    maleFirst: ["Wei Ming", "Junjie", "Zhi Hao", "Marcus", "Ryan", "Bryan", "Darren", "Daniel", "Arjun", "Hafiz", "Ethan", "Kenneth", "Sean", "Kelvin", "Gabriel", "Nicholas"],
    femaleFirst: ["Xin Yi", "Jia Hui", "Chloe", "Rachel", "Cheryl", "Amanda", "Aisyah", "Nurul", "Priya", "Nicole", "Melissa", "Stephanie", "Siti", "Grace", "Hannah", "Joanne"],
    last: ["Tan", "Lim", "Lee", "Ng", "Ong", "Wong", "Goh", "Chua", "Chan", "Koh", "Teo", "Ang", "Yeo", "Ho", "Low", "Sim"],
    phone: () => `+65 ${randInt(8, 9)}${digits(3)} ${digits(4)}`,
    addresses: [
      { street: "10 Bayfront Avenue", city: "Singapore", state: "Central Region", zip: "018956", lat: 1.28341, lng: 103.86072 },
      { street: "2 Orchard Turn", city: "Singapore", state: "Central Region", zip: "238801", lat: 1.30402, lng: 103.83199 },
      { street: "1 HarbourFront Walk", city: "Singapore", state: "Southern Islands", zip: "098585", lat: 1.26438, lng: 103.82221 },
      { street: "80 Airport Boulevard", city: "Singapore", state: "East Region", zip: "819642", lat: 1.35917, lng: 103.98944 },
      { street: "10 Tampines Central 1", city: "Singapore", state: "East Region", zip: "529536", lat: 1.35412, lng: 103.94481 },
      { street: "50 Jurong Gateway Road", city: "Singapore", state: "West Region", zip: "608549", lat: 1.33315, lng: 103.74337 },
    ],
  },
  au: {
    label: "Australia",
    country: "Australia",
    country_code: "AU",
    maleFirst: ["Oliver", "Jack", "William", "Noah", "Thomas", "Lachlan", "Cooper", "Liam", "Harrison", "Samuel", "Charlie", "Max", "Ethan", "Archer", "Oscar", "Leo"],
    femaleFirst: ["Charlotte", "Olivia", "Amelia", "Isla", "Mia", "Ava", "Grace", "Chloe", "Willow", "Matilda", "Sophie", "Harper", "Ruby", "Sienna", "Zoe", "Evie"],
    last: ["Smith", "Jones", "Williams", "Brown", "Wilson", "Taylor", "Morton", "White", "Martin", "Anderson", "Thompson", "Nguyen", "Walker", "Harris", "Ryan", "Campbell"],
    phone: () => `+61 4${digits(2)} ${digits(3)} ${digits(3)}`,
    addresses: [
      { street: "488 George Street", city: "Sydney", state: "NSW", zip: "2000", lat: -33.87195, lng: 151.20671 },
      { street: "320 Flinders Street", city: "Melbourne", state: "VIC", zip: "3000", lat: -37.81827, lng: 144.96472 },
      { street: "171 Queen Street", city: "Brisbane", state: "QLD", zip: "4000", lat: -27.46941, lng: 153.02531 },
      { street: "140 St Georges Terrace", city: "Perth", state: "WA", zip: "6000", lat: -31.95472, lng: 115.85513 },
      { street: "100 King William Street", city: "Adelaide", state: "SA", zip: "5000", lat: -34.92613, lng: 138.59985 },
      { street: "148 Bunda Street", city: "Canberra", state: "ACT", zip: "2601", lat: -35.27885, lng: 149.13254 },
    ],
  },
  ca: {
    label: "Kanada",
    country: "Canada",
    country_code: "CA",
    maleFirst: ["Liam", "Noah", "Jackson", "Lucas", "Benjamin", "Oliver", "Ethan", "Nathan", "William", "Logan", "Leo", "Owen", "Gabriel", "Samuel", "Thomas", "Caleb"],
    femaleFirst: ["Olivia", "Emma", "Charlotte", "Amelia", "Sophia", "Chloe", "Maya", "Ava", "Alice", "Hannah", "Zoe", "Emily", "Claire", "Grace", "Abigail", "Mila"],
    last: ["Smith", "Brown", "Tremblay", "Martin", "Roy", "Gagnon", "Lee", "Wilson", "Johnson", "MacDonald", "Taylor", "Campbell", "Anderson", "Leblanc", "Bouchard", "Gauthier"],
    phone: () => `+1 (${pick(["416", "647", "604", "514", "403", "613"])}) ${randInt(200, 999)}-${digits(4)}`,
    addresses: [
      { street: "290 Bremner Blvd", city: "Toronto", state: "ON", zip: "M5V 3L9", lat: 43.64257, lng: -79.38706 },
      { street: "1055 Canada Place", city: "Vancouver", state: "BC", zip: "V6C 0C3", lat: 49.28882, lng: -123.11112 },
      { street: "800 Rue de la Gauchetiere Ouest", city: "Montreal", state: "QC", zip: "H5A 1K6", lat: 45.49982, lng: -73.56534 },
      { street: "111 Wellington Street", city: "Ottawa", state: "ON", zip: "K1A 0A9", lat: 45.42359, lng: -75.70093 },
      { street: "101 9th Avenue SW", city: "Calgary", state: "AB", zip: "T2P 1J9", lat: 51.04427, lng: -114.06309 },
      { street: "10235 101 Street NW", city: "Edmonton", state: "AB", zip: "T5J 3G1", lat: 53.54354, lng: -113.49451 },
    ],
  },
};

const REAL_REGION_CODES = Object.keys(REGION_DATA);

export const normalizeRegion = (raw) => {
  const code = String(raw || "random").trim().toLowerCase();
  if (code === "random" || code === "all" || code === "worldwide") return "random";
  return REGION_DATA[code] ? code : "random";
};

export const generatePersona = (requestedRegion = "random") => {
  const norm = normalizeRegion(requestedRegion);
  const region = norm === "random" ? pick(REAL_REGION_CODES) : norm;
  const spec = REGION_DATA[region];
  const gender = randInt(0, 1) === 0 ? "Male" : "Female";
  const first = pick(gender === "Male" ? spec.maleFirst : spec.femaleFirst);
  const last = pick(spec.last);
  const fullName = `${first} ${last}`;
  const year = randInt(1978, 2003);
  const month = randInt(1, 12);
  const day = randInt(1, 28);
  const dob = `${year}-${pad2(month)}-${pad2(day)}`;
  const loc = pick(spec.addresses);
  const country = loc.country || spec.country;
  const countryCode = loc.country_code || spec.country_code;
  const phone = spec.phoneByCountry
    ? spec.phoneByCountry[countryCode]()
    : spec.phone();

  return {
    region,
    region_label: spec.label,
    first_name: first,
    last_name: last,
    full_name: fullName,
    gender,
    dob,
    phone,
    street: loc.street,
    city: loc.city,
    state: loc.state,
    zip: loc.zip,
    country,
    country_code: countryCode,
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

export const parsePersonaJson = (raw) => {
  if (!raw || typeof raw !== "string") return null;
  try {
    const obj = JSON.parse(raw);
    return obj && typeof obj === "object" && obj.full_name ? obj : null;
  } catch {
    return null;
  }
};
