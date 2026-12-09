import rawMixes from './ecologitsElectricityMixes.json';
import { geographyByIso2 } from './geography';

export interface ElectricityCountry { code: string; iso2: string; name: string; flag: string; intensity: number; continent: string; subregion: string }

// ISO 3166 codes used by the EcoLogits snapshot. EEE and WOR are aggregates,
// so they are deliberately omitted from the country selector.
const isoPairs = `ABW:AW AFG:AF AGO:AO ALB:AL ARE:AE ARG:AR ARM:AM ASM:AS ATG:AG AUS:AU AUT:AT AZE:AZ
BDI:BI BEL:BE BEN:BJ BFA:BF BGD:BD BGR:BG BHR:BH BHS:BS BIH:BA BLR:BY BLZ:BZ BMU:BM BOL:BO BRA:BR BRB:BB BRN:BN BTN:BT BWA:BW
CAF:CF CAN:CA CHE:CH CHL:CL CHN:CN CIV:CI CMR:CM COD:CD COG:CG COK:CK COL:CO COM:KM CPV:CV CRI:CR CUB:CU CYM:KY CYP:CY CZE:CZ
DEU:DE DJI:DJ DMA:DM DNK:DK DOM:DO DZA:DZ ECU:EC EGY:EG ERI:ER ESH:EH ESP:ES EST:EE ETH:ET
FIN:FI FJI:FJ FLK:FK FRA:FR FRO:FO GAB:GA GBR:GB GEO:GE GHA:GH GIB:GI GIN:GN GLP:GP GMB:GM GNB:GW GNQ:GQ GRC:GR GRD:GD GRL:GL GTM:GT GUF:GF GUM:GU GUY:GY
HKG:HK HND:HN HRV:HR HTI:HT HUN:HU IDN:ID IND:IN IRL:IE IRN:IR IRQ:IQ ISL:IS ISR:IL ITA:IT JAM:JM JOR:JO JPN:JP
KAZ:KZ KEN:KE KGZ:KG KHM:KH KIR:KI KNA:KN KOR:KR KWT:KW LAO:LA LBN:LB LBR:LR LBY:LY LCA:LC LKA:LK LSO:LS LTU:LT LUX:LU LVA:LV
MAC:MO MAR:MA MDA:MD MDG:MG MDV:MV MEX:MX MKD:MK MLI:ML MLT:MT MMR:MM MNE:ME MNG:MN MOZ:MZ MRT:MR MSR:MS MTQ:MQ MUS:MU MWI:MW MYS:MY
NAM:NA NCL:NC NER:NE NGA:NG NIC:NI NLD:NL NOR:NO NPL:NP NRU:NR NZL:NZ OMN:OM PAK:PK PAN:PA PER:PE PHL:PH PNG:PG POL:PL PRI:PR PRK:KP PRT:PT PRY:PY PSE:PS PYF:PF QAT:QA
REU:RE ROU:RO RUS:RU RWA:RW SAU:SA SDN:SD SEN:SN SGP:SG SHN:SH SLB:SB SLE:SL SLV:SV SOM:SO SPM:PM SRB:RS SSD:SS STP:ST SUR:SR SVK:SK SVN:SI SWE:SE SWZ:SZ SYC:SC SYR:SY
TCA:TC TCD:TD TGO:TG THA:TH TJK:TJ TKM:TM TLS:TL TON:TO TTO:TT TUN:TN TUR:TR TWN:TW TZA:TZ UGA:UG UKR:UA URY:UY USA:US UZB:UZ VCT:VC VEN:VE VGB:VG VIR:VI VNM:VN VUT:VU WSM:WS YEM:YE ZAF:ZA ZMB:ZM ZWE:ZW`;
const iso2ByCode: Record<string, string> = Object.fromEntries(isoPairs.split(/\s+/).map(pair => pair.split(':')));
const names = new Intl.DisplayNames(['fr'], { type: 'region' });
export const COUNTRY_SOURCE = 'https://github.com/genai-impact/ecologits/blob/main/ecologits/data/electricity_mixes.json';
export const COUNTRY_METHOD = 'https://ourworldindata.org/electricity-mix';
export const COUNTRY_DATA_VERSION = 'ecologits-e6433ae79645';
export const countries: ElectricityCountry[] = rawMixes.electricity_mixes.filter(mix => iso2ByCode[mix.name] && Number.isFinite(mix.gwp) && mix.gwp > 0).map(mix => {
  const iso2 = iso2ByCode[mix.name];
  return { code: mix.name, iso2, name: names.of(iso2) || iso2, flag: String.fromCodePoint(...[...iso2].map(char => 127397 + char.charCodeAt(0))), intensity: mix.gwp, ...geographyByIso2[iso2] };
}).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
export function findCountry(code: string | undefined) { return countries.find(country => country.code === code); }
