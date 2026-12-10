import { useLanguage } from '../i18n/LanguageContext';
import { CalculatorForm } from '../components/calculator/CalculatorForm';
import { PrimaryResults } from '../components/results/PrimaryResults';
import { Comparisons } from '../components/results/Comparisons';
import { PublicationSection } from '../components/publish/PublicationSection';
import { useCalculator } from '../hooks/useCalculatorState';
export function ComputePage() {
  const { t } = useLanguage();
  const { result } = useCalculator();
  return <div className={result ? 'compute-page has-result' : 'compute-page is-pending'}>
    <header className="compute-heading"><h1>{t("Calculer les émissions")}</h1><p className="compute-intro">{t("Tout matériel informatique, en particulier un processeur graphique, consomme de l'électricité lorsqu'il fonctionne, et cette électricité a un impact carbone qui dépend de sa production. Cet outil estime les émissions de CO₂ de votre matériel selon sa puissance, sa durée d'utilisation et le pays où il tourne, notamment pour le machine learning.")}</p></header>
    <div className="calculator-grid"><CalculatorForm />{result && <PrimaryResults />}</div>
    <Comparisons />
    {result && <PublicationSection />}
  </div>;
}
