import { describe, expect, it } from 'vitest';
import rawCatalog from '../public/data/catalog.json';
import { validateCatalog, type Catalog, type Hardware } from '../src/data/schemas';
import { calculate, decimal, formatQuantity, validateForm, type FormValues } from '../src/domain/emissions';
import { compare, paretoFront, regionEmissions, sameWork, savings } from '../src/domain/comparisons';
import { equivalences } from '../src/domain/equivalences';
import { escapeLatex, generateLatex } from '../src/domain/latexGenerator';
import { countries, findCountry, COUNTRY_DATA_VERSION } from '../src/data/countries';
import rawMixes from '../src/data/ecologitsElectricityMixes.json';

const hardware: Hardware = { id:'fixture',name:'GPU A_1 & 50%',type:'gpu',tdp_watts:250,tflops32:10,tflops16:20,memory_gb:16,power_kind:'tdp',source:'https://example.org/gpu',source_date:null,comparable:true };
const other: Hardware = {...hardware,id:'other',name:'GPU B',tdp_watts:200,tflops32:20,tflops16:40};
const region = { id:'test:current',provider:'test',provider_name:'Cloud test',region:'current',region_name:'Région courante',impact_g_per_kwh:432,offset_percent:40,country:'FR',city:'',source:'https://example.org/grid',source_date:null,offset_source:'https://example.org/offset',offset_source_date:null };
const catalog: Catalog = { schema_version:1,version:'fixture-v1',published_on:'2026-12-04',method_version:'exact-1.0',data_status:'historical',hardware:[hardware,other],regions:[region,{...region,id:'test:clean',region:'clean',region_name:'Région sobre',impact_g_per_kwh:100}],instances:[],equivalences:[{id:'car',value:.244,unit:'kg/km',source_url:'https://example.org/car',year:2024,verified:true}],equivalences_verified_on:null,excluded:[] };
const values: FormValues = {hardware:'fixture',hours:'100',intensity:'0,432',researcher:false,provider:'test',region:'test:current'};

describe('Pays et intensités EcoLogits', () => {
  it('importe tous les pays et territoires sans les agrégats mondiaux', () => {
    expect(countries).toHaveLength(rawMixes.electricity_mixes.filter(m => !['EEE', 'WOR'].includes(m.name) && m.gwp > 0).length);
    expect(new Set(countries.map(c => c.code)).size).toBe(countries.length);
    expect(countries.every(c => /^[A-Z]{2}$/.test(c.iso2) && Number.isFinite(c.intensity) && c.intensity > 0)).toBe(true);
    expect(findCountry('CAF')).toBeUndefined();
    expect(findCountry('WOR')).toBeUndefined(); expect(findCountry('EEE')).toBeUndefined();
    expect(findCountry('FRA')).toMatchObject({ name: 'France', flag: '🇫🇷', intensity: .04144 });
  });
  it('calcule avec la moyenne du pays, indépendamment de l’ancien champ manuel', () => {
    const result = calculate({ ...values, country: 'FRA', intensity: 'invalide' }, catalog);
    expect(result.intensity).toBe(.04144); expect(result.gross).toBe(25 * .04144);
    expect(result.country?.code).toBe('FRA'); expect(result.region).toBeNull();
    expect(result.dataVersion).toContain(COUNTRY_DATA_VERSION);
    expect(generateLatex(result)).toContain('France'); expect(generateLatex(result)).toContain('EcoLogits');
  });
  it('exige une sélection valide et garde la référence cloud en mode chercheur', () => {
    for (const country of ['', 'inconnu', 'France']) expect(validateForm({ ...values, country }, catalog).country).toBeTruthy();
    const cloud = calculate({ ...values, researcher: true, country: 'FRA' }, catalog);
    expect(cloud.intensity).toBe(.432); expect(cloud.country).toBeNull();
    expect(calculate({ ...values, researcher: true, provider: 'custom', country: 'FRA' }, catalog).intensity).toBe(.432);
    expect(validateForm({ ...values, researcher: true, provider: 'custom', country: 'FRA', intensity: '' }, catalog).intensity).toBeTruthy();
    const custom = calculate({ ...values, researcher: true, intensity: '0,123' }, catalog);
    expect(custom.intensity).toBe(.123); expect(custom.intensityCustomized).toBe(true);
    expect(compare(custom, catalog).region?.current.impact_g_per_kwh).toBe(123);
  });
  it('compare les pays avec la même énergie consommée', () => {
    const result = calculate({ ...values, country: 'FRA' }, catalog);
    const model = compare(result, catalog);
    expect(model.region?.current.region_name).toBe('France');
    expect(model.region?.gross).toBe(result.energy * Math.min(...countries.map(c => c.intensity)));
    expect(model.region?.nearby).toHaveLength(2);
    const continental = model.region!.nearby!.find(option => option.scope === 'continent')!;
    const subregional = model.region!.nearby!.find(option => option.scope === 'subregion')!;
    expect(continental.scopeName).toBe('Europe');
    expect(continental.gross).toBe(result.energy * Math.min(...countries.filter(c => c.continent === 'Europe').map(c => c.intensity)));
    expect(subregional.scopeName).toBe('Europe occidentale');
    expect(subregional.gross).toBe(result.energy * Math.min(...countries.filter(c => c.subregion === 'Europe occidentale').map(c => c.intensity)));
  });
  it('classe tous les pays disponibles et conserve les territoires dans leur zone géographique', () => {
    expect(countries.every(c => c.continent && c.subregion)).toBe(true);
    expect(findCountry('DEU')).toMatchObject({ continent: 'Europe', subregion: 'Europe occidentale' });
    expect(findCountry('POL')).toMatchObject({ continent: 'Europe', subregion: 'Europe orientale' });
    expect(findCountry('GUF')).toMatchObject({ continent: 'Amérique du Sud' });
    expect(findCountry('REU')).toMatchObject({ continent: 'Afrique' });
    expect(findCountry('LSO')).toMatchObject({ continent: 'Afrique', subregion: 'Afrique australe' });
  });
  it('n’ajoute pas une sous-région identique au continent et ne suppose pas de gain si le pays est déjà le minimum', () => {
    const south = calculate({ ...values, country: 'BRA' }, catalog);
    expect(compare(south, catalog).region?.nearby).toHaveLength(1);
    const best = countries.filter(c => c.continent === 'Europe').sort((a,b) => a.intensity - b.intensity)[0];
    const result = calculate({ ...values, country: best.code }, catalog);
    expect(compare(result, catalog).region?.nearby?.find(option => option.scope === 'continent')?.savings).toBe(0);
  });
});

describe('Calcul et validation fonctionnelle', () => {
  it('REC-02 : énergie et émissions exactes sans arrondi intermédiaire', () => {
    const result=calculate(values,catalog);
    expect(result.energy).toBe(25); expect(result.gross).toBe(10.8);
    const exact=calculate({...values,hours:'1,5',intensity:'0,123456'},catalog);
    expect(exact.energy).toBe(.375); expect(exact.gross).toBe(.375*.123456);
  });
  it('REC-03 : compensation documentée et séparation des émissions brutes', () => {
    const result=calculate({...values,researcher:true},catalog);
    expect(result.gross).toBe(10.8); expect(result.offsetPercent).toBe(40); expect(result.offset).toBeCloseTo(4.32); expect(result.net).toBeCloseTo(6.48);
  });
  it('ne transforme pas un taux historique non sourcé en compensation documentée', () => {
    const data={...catalog,regions:catalog.regions.map(r=>({...r,offset_source:null}))};
    expect(calculate({...values,researcher:true},data).offsetPercent).toBeNull();
    expect(calculate(values,catalog).offsetPercent).toBeNull();
  });
  it('REC-04 : intensité nulle refusée', () => { expect(validateForm({...values,intensity:'0'},catalog).intensity).toBeTruthy(); });
  it.each(['','-1','Infinity','abc','0','1,25','1000000'])('REC-05 : durée refusée %s', hours => {
    expect(validateForm({...values,hours},catalog).hours).toBeTruthy();
  });
  it.each(['','-1','Infinity','abc'])('REC-05 : intensité refusée %s', intensity => {
    expect(validateForm({...values,intensity},catalog).intensity).toBeTruthy();
  });
  it('REC-06 : champs inactifs ignorés et région incompatible refusée', () => {
    expect(validateForm({...values,region:'invalid',provider:'invalid'},catalog)).toEqual({});
    expect(validateForm({...values,researcher:true,region:'wrong'},catalog).region).toBeTruthy();
  });
  it('accepte les bornes et la virgule, distingue zéro et valeur très faible', () => {
    expect(decimal(' 0,432 ')).toBe(.432);
    expect(validateForm({...values,hours:'0,5'},catalog)).toEqual({});
    expect(validateForm({...values,hours:'999999,5'},catalog)).toEqual({});
    expect(formatQuantity(.001)).toBe('< 0,01'); expect(formatQuantity(0)).toBe('0,00');
  });
  it('refuse un résultat non fini et ne dépend pas du réseau', () => {
    expect(()=>calculate({...values,intensity:'1e308'},catalog)).toThrow('limites numériques');
  });
});
describe('Comparaisons', () => {
  it('REC-10 : même travail, 200 W et performance double', () => {
    const c=calculate(values,catalog),row=sameWork(hardware,other,c,'FP32');
    expect(row.hours).toBe(50); expect(row.energy).toBe(10); expect(row.gross).toBe(4.32);
    expect(savings(c.gross,row.gross).kg).toBeCloseTo(6.48); expect(savings(c.gross,row.gross).percent).toBeCloseTo(60);
  });
  it('REC-11/12 : régions et intensité courante nulle', () => {
    const model=compare(calculate({...values,researcher:true},catalog),catalog);
    expect(model.region!.gross).toBe(2.5); expect(model.region!.savings).toBeCloseTo(8.3);
    expect(savings(10.8,2.5).percent).toBeCloseTo(76.85185);
    expect(regionEmissions(25,0)).toBe(0); expect(regionEmissions(25,.1)).toBe(2.5);
    const zero={...catalog,regions:catalog.regions.map(r=>({...r,impact_g_per_kwh:0}))};
    expect(() => validateCatalog(zero)).toThrow('strictement positive');
    expect(compare(calculate({...values,researcher:true},catalog),zero).region).toBeNull();
    expect(savings(0,0).percent).toBeNull();
  });
  it('REC-13 : performances absentes, résultats par TFLOP-heure', () => {
    const data={...catalog,hardware:[{...hardware,comparable:false,tflops32:null,tflops16:null},other]};
    const model=compare(calculate(values,data),data);
    expect(model.anchored).toBe(false); expect(model.rows[0].hours).toBe(.05);
    expect(model.rows[0].gross).toBeCloseTo(.00432);
    expect(model.rows.some(r => r.user)).toBe(false);
  });
  it('conserve l’AGX Xavier par unité de calcul malgré sa mémoire absente', () => {
    const data = validateCatalog(rawCatalog);
    const result = calculate({ ...values, hardware: 'AGX Xavier', country: 'FRA' }, data);
    const model = compare(result, data);
    expect(model.anchored).toBe(false);
    const selected = model.bars.find(row => row.user)!;
    expect(selected.name).toBe('AGX Xavier');
    const performance = model.precision === 'FP32' ? result.hardware.tflops32! : result.hardware.tflops16!;
    expect(selected.hours).toBe(1 / performance);
    expect(selected.energy).toBe(result.hardware.tdp_watts / (1000 * performance));
    expect(selected.gross).toBe(selected.energy * result.intensity);
    expect(selected.gross).not.toBe(result.gross);
  });
  it('garde le matériel choisi dans les dix barres même s’il est loin du minimum par unité', () => {
    const user = { ...hardware, comparable: false, memory_gb: null };
    const alternatives = Array.from({ length: 12 }, (_, i) => ({ ...other, id: `option-${i}`, name: `Option ${i}`, tdp_watts: 1 }));
    const data = { ...catalog, hardware: [user, ...alternatives] };
    const model = compare(calculate(values, data), data);
    expect(model.anchored).toBe(false);
    expect(model.bars).toHaveLength(10);
    expect(model.bars.some(row => row.user && row.id === user.id)).toBe(true);
  });
  it('REC-14 : mémoire et précision, sans mélange FP32/FP16', () => {
    const data={...catalog,hardware:[hardware,{...other,memory_gb:8},{...other,id:'half',name:'FP16',tflops32:null}]};
    const model=compare(calculate(values,data),data);
    expect(model.precision).toBe('FP16'); expect(model.rows.some(r=>r.id==='other')).toBe(false);
    expect(model.rows.some(r=>r.id==='half')).toBe(true);
  });
  it('filtre les instances cloud, conserve le choix utilisateur', () => {
    const data={...catalog,instances:[{provider:'test',id:'instance',gpu:other.name,gpu_alias:other.name,ambiguous:false}]};
    const model=compare(calculate({...values,researcher:true},data),data);
    expect(model.providerChecked).toBe(true); expect(model.bars.some(r=>r.user)).toBe(true);
  });
  it('classe les recommandations et garde une frontière non dominée', () => {
    const model=compare(calculate(values,catalog),catalog);
    expect(model.recommendations.every(rec=>rec.row.id===other.id)).toBe(true);
    expect(paretoFront(model.rows).map(r=>r.id)).toEqual([other.id]);
  });
  it('absence d’alternative sans valeurs inventées', () => {
    const data={...catalog,hardware:[hardware]};
    const model=compare(calculate(values,data),data);
    expect(model.rows).toHaveLength(1); expect(model.rows[0].gross).toBe(10.8);
  });
  it('Tesla V100-PCIE-16GB, 100 h, Google Cloud asia-east1 : comparaisons disponibles', () => {
    const data = validateCatalog(rawCatalog);
    const result = calculate({ hardware: 'Tesla V100-PCIE-16GB', hours: '100', intensity: '0,557', researcher: true, provider: 'gcp', region: 'gcp:asia-east1' }, data);
    expect(result.gross).toBeCloseTo(16.71);
    const model = compare(result, data);
    expect(model.bars.some(row => row.user)).toBe(true);
    expect(model.alternativesCount).toBeGreaterThan(0);
    expect(model.region?.current.region_name).toBe('asia-east1');
    expect(model.region?.alternative.impact_g_per_kwh).toBeGreaterThan(0);
    expect(data.regions.every(r => r.impact_g_per_kwh > 0)).toBe(true);
  });
});
describe('Catalogue et publication', () => {
  it('REC-07/20 : catalogue réel cohérent, sans ligne A10G mal formée', () => {
    const data=validateCatalog(rawCatalog);
    expect(data.hardware.length).toBeGreaterThan(30); expect(data.hardware.some(h=>h.name==='A10G')).toBe(false);
    expect(()=>validateCatalog({...rawCatalog,hardware:[{...rawCatalog.hardware[0],tdp_watts:-1}]})).toThrow();
    expect(()=>validateCatalog({...rawCatalog,regions:[]})).toThrow();
    expect(()=>validateCatalog({...rawCatalog,hardware:[rawCatalog.hardware[0],rawCatalog.hardware[0]]})).toThrow('dupliqués');
  });
  it('REC-15 : facteur invalide ou non vérifié isolé du calcul principal', () => {
    const malformed=validateCatalog({...rawCatalog,equivalences:[{id:'car',value:0}]});
    expect(malformed.equivalences).toEqual([]);
    const result=equivalences(10.8,{...catalog,equivalences:catalog.equivalences.map(e=>({...e,verified:false}))});
    expect(result.every(e=>e.value===null)).toBe(true);
  });
  it('REC-16 : échappement LaTeX, valeurs exactes, versions et sources', () => {
    expect(escapeLatex('A_1 & 50%')).toBe('A\\_1 \\& 50\\%');
    expect(escapeLatex('\\{}$#~^')).toBe('\\textbackslash{}\\{\\}\\$\\#\\textasciitilde{}\\textasciicircum{}');
    const text=generateLatex(calculate({...values,researcher:true},catalog));
    expect(text).toContain('10.8 kgCO'); expect(text).toContain('fixture-v1'); expect(text).toContain('lacoste2019quantifying');
    expect(text).toContain('greenpeace.fr'); expect(text).toContain('GPU A\\_1 \\& 50\\%');
  });
});
