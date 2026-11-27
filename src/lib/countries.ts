// Countries the store can show in address forms. Whether a country can actually
// be shipped to is decided by the shipping zones configured in the admin.

export const COUNTRY_CODES = [
  "MY", "SG", "BN", "TH", "ID", "PH", "VN", "KH", "LA", "MM",
  "AU", "NZ", "GB", "IE", "US", "CA",
  "DE", "FR", "NL", "BE", "LU", "ES", "PT", "IT", "AT", "CH", "SE", "NO", "DK", "FI", "PL", "CZ", "GR",
  "JP", "KR", "HK", "TW", "MO", "CN", "IN", "PK", "BD", "LK", "NP", "MV",
  "AE", "SA", "QA", "KW", "BH", "OM", "TR", "EG", "ZA", "NG", "KE", "MA",
  "MX", "BR", "AR", "CL", "CO",
] as const;

const displayNames = new Intl.DisplayNames(["en"], { type: "region" });

export function countryName(code: string) {
  try {
    return displayNames.of(code) || code;
  } catch {
    return code;
  }
}

export const MY_STATES = [
  "Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan", "Pahang", "Perak", "Perlis",
  "Pulau Pinang", "Selangor", "Terengganu", "Sabah", "Sarawak",
  "W.P. Kuala Lumpur", "W.P. Putrajaya", "W.P. Labuan",
];

export const EAST_MALAYSIA_STATES = ["Sabah", "Sarawak", "W.P. Labuan"];

export const STATE_LISTS: Record<string, string[]> = {
  MY: MY_STATES,
  AU: ["Australian Capital Territory", "New South Wales", "Northern Territory", "Queensland", "South Australia", "Tasmania", "Victoria", "Western Australia"],
  US: ["Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "District of Columbia", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming"],
  CA: ["Alberta", "British Columbia", "Manitoba", "New Brunswick", "Newfoundland and Labrador", "Northwest Territories", "Nova Scotia", "Nunavut", "Ontario", "Prince Edward Island", "Quebec", "Saskatchewan", "Yukon"],
};

// Postcode formats. Countries not listed accept any 2-10 character code;
// a few countries (HK, MO, AE, QA...) have no postcodes at all.
const POSTCODE_RULES: Record<string, RegExp> = {
  MY: /^\d{5}$/,
  SG: /^\d{6}$/,
  BN: /^[A-Z]{2}\d{4}$/i,
  TH: /^\d{5}$/,
  ID: /^\d{5}$/,
  PH: /^\d{4}$/,
  VN: /^\d{6}$/,
  AU: /^\d{4}$/,
  NZ: /^\d{4}$/,
  US: /^\d{5}(-\d{4})?$/,
  CA: /^[A-Z]\d[A-Z] ?\d[A-Z]\d$/i,
  GB: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i,
  JP: /^\d{3}-?\d{4}$/,
  KR: /^\d{5}$/,
  IN: /^\d{6}$/,
  DE: /^\d{5}$/,
  FR: /^\d{5}$/,
  NL: /^\d{4} ?[A-Z]{2}$/i,
};

export const NO_POSTCODE = new Set(["HK", "MO", "AE", "QA", "BH", "OM"]);

export function validatePostcode(country: string, postcode: string) {
  const value = postcode.trim();
  if (NO_POSTCODE.has(country)) return true;
  const rule = POSTCODE_RULES[country];
  if (rule) return rule.test(value);
  return /^[A-Za-z0-9 -]{2,10}$/.test(value);
}

export const DIAL_CODES: Record<string, string> = {
  MY: "60", SG: "65", BN: "673", TH: "66", ID: "62", PH: "63", VN: "84", KH: "855", LA: "856", MM: "95",
  AU: "61", NZ: "64", GB: "44", IE: "353", US: "1", CA: "1", DE: "49", FR: "33", NL: "31", BE: "32",
  LU: "352", ES: "34", PT: "351", IT: "39", AT: "43", CH: "41", SE: "46", NO: "47", DK: "45", FI: "358",
  PL: "48", CZ: "420", GR: "30", JP: "81", KR: "82", HK: "852", TW: "886", MO: "853", CN: "86", IN: "91",
  PK: "92", BD: "880", LK: "94", NP: "977", MV: "960", AE: "971", SA: "966", QA: "974", KW: "965",
  BH: "973", OM: "968", TR: "90", EG: "20", ZA: "27", NG: "234", KE: "254", MA: "212", MX: "52",
  BR: "55", AR: "54", CL: "56", CO: "57",
};

const EURO = new Set(["DE", "FR", "NL", "BE", "LU", "ES", "PT", "IT", "AT", "IE", "FI", "GR"]);

export function suggestedCurrency(country: string | null | undefined) {
  if (!country) return "MYR";
  if (country === "MY" || country === "BN") return "MYR";
  if (country === "SG") return "SGD";
  if (country === "GB") return "GBP";
  if (country === "AU") return "AUD";
  if (EURO.has(country)) return "EUR";
  return "USD";
}
