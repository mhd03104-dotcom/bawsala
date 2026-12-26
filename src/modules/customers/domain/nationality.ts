/** Countries as "2-letter 3-letter" codes: passports and Nusuk use the 3-letter one, browsers name countries by the 2-letter one. */
const PAIRS = (
  "AF AFG,AL ALB,DZ DZA,AD AND,AO AGO,AR ARG,AM ARM,AU AUS,AT AUT,AZ AZE,BH BHR,BD BGD,BY BLR,BE BEL,BJ BEN,BT BT" +
  "N,BO BOL,BA BIH,BW BWA,BR BRA,BN BRN,BG BGR,BF BFA,BI BDI,KH KHM,CM CMR,CA CAN,CV CPV,CF CAF,TD TCD,CL CHL,CN " +
  "CHN,CO COL,KM COM,CG COG,CD COD,CR CRI,CI CIV,HR HRV,CU CUB,CY CYP,CZ CZE,DK DNK,DJ DJI,DO DOM,EC ECU,EG EGY,S" +
  "V SLV,GQ GNQ,ER ERI,EE EST,SZ SWZ,ET ETH,FJ FJI,FI FIN,FR FRA,GA GAB,GM GMB,GE GEO,DE DEU,GH GHA,GR GRC,GT GTM" +
  ",GN GIN,GW GNB,GY GUY,HT HTI,HN HND,HU HUN,IS ISL,IN IND,ID IDN,IR IRN,IQ IRQ,IE IRL,IT ITA,JM JAM,JP JPN,JO J" +
  "OR,KZ KAZ,KE KEN,KW KWT,KG KGZ,LA LAO,LV LVA,LB LBN,LS LSO,LR LBR,LY LBY,LT LTU,LU LUX,MG MDG,MW MWI,MY MYS,MV" +
  " MDV,ML MLI,MT MLT,MR MRT,MU MUS,MX MEX,MD MDA,MN MNG,ME MNE,MA MAR,MZ MOZ,MM MMR,NA NAM,NP NPL,NL NLD,NZ NZL," +
  "NI NIC,NE NER,NG NGA,MK MKD,NO NOR,OM OMN,PK PAK,PS PSE,PA PAN,PY PRY,PE PER,PH PHL,PL POL,PT PRT,QA QAT,RO RO" +
  "U,RU RUS,RW RWA,SA SAU,SN SEN,RS SRB,SC SYC,SL SLE,SG SGP,SK SVK,SI SVN,SO SOM,ZA ZAF,KR KOR,SS SSD,ES ESP,LK " +
  "LKA,SD SDN,SR SUR,SE SWE,CH CHE,SY SYR,TW TWN,TJ TJK,TZ TZA,TH THA,TL TLS,TG TGO,TT TTO,TN TUN,TR TUR,TM TKM,U" +
  "G UGA,UA UKR,AE ARE,GB GBR,US USA,UY URY,UZ UZB,VE VEN,VN VNM,YE YEM,ZM ZMB,ZW ZWE"
).split(",").map((p) => p.split(" ") as [string, string]);
const TO2 = new Map(PAIRS.map(([a2, a3]) => [a3, a2]));

export const isNationality = (code: string) => TO2.has(code);
export const alpha3 = (country: string) => PAIRS.find(([a2]) => a2 === country)?.[1] ?? null;

export function nationalityName(code: string | null, locale: string): string | null {
  const a2 = code && TO2.get(code);
  return a2 ? (new Intl.DisplayNames([locale], { type: "region" }).of(a2) ?? code) : code;
}

/** Choices for the form, named in the user's language, the agency's own country first. */
export function nationalityOptions(locale: string, agencyCountry: string): { value: string; label: string }[] {
  const names = new Intl.DisplayNames([locale], { type: "region" });
  return PAIRS.map(([a2, a3]) => ({ value: a3, label: names.of(a2) ?? a3, first: a2 === agencyCountry }))
    .sort((a, b) => Number(b.first) - Number(a.first) || a.label.localeCompare(b.label, locale))
    .map(({ value, label }) => ({ value, label }));
}

/** In North Africa pilgrims nearly always hold the local passport; Gulf agencies serve many nationalities, so nothing is assumed there. */
export const usualNationality = (agencyCountry: string) => (["DZ", "MA", "TN"].includes(agencyCountry) ? alpha3(agencyCountry) : null);
