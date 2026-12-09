// Local classification following UN M49 subregions. The Americas are split
// into North America (including Central America and the Caribbean) and South
// America for the continent comparison. This does not change emission factors.
export interface Geography { continent: string; subregion: string }
export const GEOGRAPHY_SOURCE = 'https://unstats.un.org/unsd/methodology/m49/';
const groups: { continent: string; subregion: string; codes: string }[] = [
  { continent: 'Europe', subregion: 'Europe occidentale', codes: 'AT BE CH DE FR LI LU MC NL' },
  { continent: 'Europe', subregion: 'Europe orientale', codes: 'BG BY CZ HU MD PL RO RU SK UA' },
  { continent: 'Europe', subregion: 'Europe septentrionale', codes: 'AX DK EE FI FO GB GG IE IM IS JE LT LV NO SE SJ' },
  { continent: 'Europe', subregion: 'Europe méridionale', codes: 'AD AL BA ES GI GR HR IT ME MK MT PT RS SI SM VA' },
  { continent: 'Afrique', subregion: 'Afrique septentrionale', codes: 'DZ EG EH LY MA SD TN' },
  { continent: 'Afrique', subregion: 'Afrique centrale', codes: 'AO CD CF CG CM GA GQ ST TD' },
  { continent: 'Afrique', subregion: 'Afrique orientale', codes: 'BI DJ ER ET KE KM MG MU MW MZ RE RW SC SO SS TZ UG YT ZM ZW' },
  { continent: 'Afrique', subregion: 'Afrique australe', codes: 'BW LS NA SZ ZA' },
  { continent: 'Afrique', subregion: 'Afrique occidentale', codes: 'BF BJ CI CV GH GM GN GW LR ML MR NE NG SH SL SN TG' },
  { continent: 'Asie', subregion: 'Asie centrale', codes: 'KZ KG TJ TM UZ' },
  { continent: 'Asie', subregion: 'Asie orientale', codes: 'CN HK JP KP KR MN MO TW' },
  { continent: 'Asie', subregion: 'Asie méridionale', codes: 'AF BD BT IN IR LK MV NP PK' },
  { continent: 'Asie', subregion: 'Asie du Sud-Est', codes: 'BN ID KH LA MM MY PH SG TH TL VN' },
  { continent: 'Asie', subregion: 'Asie occidentale', codes: 'AE AM AZ BH CY GE IL IQ JO KW LB OM PS QA SA SY TR YE' },
  { continent: 'Amérique du Nord', subregion: 'Amérique septentrionale', codes: 'BM CA GL PM US' },
  { continent: 'Amérique du Nord', subregion: 'Amérique centrale', codes: 'BZ CR GT HN MX NI PA SV' },
  { continent: 'Amérique du Nord', subregion: 'Caraïbes', codes: 'AG AI AW BB BL BQ BS CU CW DM DO GD GP HT JM KN KY LC MF MQ MS PR SX TC TT VC VG VI' },
  { continent: 'Amérique du Sud', subregion: 'Amérique du Sud', codes: 'AR BO BR CL CO EC FK GF GY PE PY SR UY VE' },
  { continent: 'Océanie', subregion: 'Australie et Nouvelle-Zélande', codes: 'AU CC CX NF NZ' },
  { continent: 'Océanie', subregion: 'Mélanésie', codes: 'FJ NC PG SB VU' },
  { continent: 'Océanie', subregion: 'Micronésie', codes: 'FM GU KI MH MP NR PW' },
  { continent: 'Océanie', subregion: 'Polynésie', codes: 'AS CK NU PF PN TK TO TV WF WS' },
];
export const geographyByIso2: Record<string, Geography> = Object.fromEntries(groups.flatMap(group => group.codes.split(' ').map(code => [code, { continent: group.continent, subregion: group.subregion }])));
