import { describe, expect, it } from 'vitest';
import rawCatalog from '../public/data/catalog.json';
import { validateCatalog, type Catalog, type Hardware } from '../src/data/schemas';
import { calculate, decimal, formatQuantity, validateForm, type FormValues } from '../src/domain/emissions';
import { compare, paretoFront, regionEmissions, sameWork, savings } from '../src/domain/comparisons';
import { equivalences } from '../src/domain/equivalences';
import { escapeLatex, generateLatex } from '../src/domain/latexGenerator';

const hardware: Hardware = { id:'fixture',name:'GPU A_1 & 50%',type:'gpu',tdp_watts:250,tflops32:10,tflops16:20,memory_gb:16,power_kind:'tdp',source:'https://example.org/gpu',source_date:null,comparable:true };
const other: Hardware = {...hardware,id:'other',name:'GPU B',tdp_watts:200,tflops32:20,tflops16:40};
const region = { id:'test:current',provider:'test',provider_name:'Cloud test',region:'current',region_name:'Région courante',impact_g_per_kwh:432,offset_percent:40,country:'FR',city:'',source:'https://example.org/grid',source_date:null,offset_source:'https://example.org/offset',offset_source_date:null };
const catalog: Catalog = { schema_version:1,version:'fixture-v1',published_on:'2026-12-04',method_version:'exact-1.0',data_status:'historical',hardware:[hardware,other],regions:[region,{...region,id:'test:clean',region:'clean',region_name:'Région sobre',impact_g_per_kwh:100}],instances:[],equivalences:[{id:'car',value:.244,unit:'kg/km',source_url:'https://example.org/car',year:2024,verified:true}],equivalences_verified_on:null,excluded:[] };
const values: FormValues = {hardware:'fixture',hours:'100',intensity:'0,432',researcher:false,provider:'test',region:'test:current'};

describe('Calcul et validation fonctionnelle', () => {
  it('REC-02 : énergie et émissions exactes sans arrondi intermédiaire', () => {
    const result=calculate(values,catalog);
    expect(result.energy).toBe(25); expect(result.gross).toBe(10.8);
    const exact=calculate({...values,hours:'1,5',intensity:'0,123456'},catalog);
    expect(exact.energy).toBe(.375); expect(exact.gross).toBe(.375*.123456);
  });
  it('REC-03 : compensation documentée et séparation des émissions brutes', () => {
    const result=calculate({...values,researcher:true,intensity:'invalide'},catalog);
    expect(result.gross).toBe(10.8); expect(result.offsetPercent).toBe(40); expect(result.offset).toBeCloseTo(4.32); expect(result.net).toBeCloseTo(6.48);
  });
  it('ne transforme pas un taux historique non sourcé en compensation documentée', () => {
    const data={...catalog,regions:catalog.regions.map(r=>({...r,offset_source:null}))};
    expect(calculate({...values,researcher:true},data).offsetPercent).toBeNull();
    expect(calculate(values,catalog).offsetPercent).toBeNull();
  });
  it('REC-04 : intensité nulle', () => { expect(calculate({...values,intensity:'0'},catalog).gross).toBe(0); });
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
    expect(compare(calculate({...values,researcher:true},zero),zero).region!.savings).toBe(0);
    expect(savings(0,0).percent).toBeNull();
  });
  it('REC-13 : performances absentes, résultats par TFLOP-heure', () => {
    const data={...catalog,hardware:[{...hardware,comparable:false,tflops32:null,tflops16:null},other]};
    const model=compare(calculate(values,data),data);
    expect(model.anchored).toBe(false); expect(model.rows[0].hours).toBe(.05);
    expect(model.rows[0].gross).toBeCloseTo(.00432);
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
  it('absence d’alternative et émissions nulles sans valeurs inventées', () => {
    const data={...catalog,hardware:[hardware]};
    const model=compare(calculate({...values,intensity:'0'},data),data);
    expect(model.rows).toHaveLength(1); expect(model.rows[0].gross).toBe(0);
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
