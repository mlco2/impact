import { CalculatorForm } from '../components/calculator/CalculatorForm';
import { PrimaryResults } from '../components/results/PrimaryResults';
import { Comparisons } from '../components/results/Comparisons';
import { PublicationSection } from '../components/publish/PublicationSection';
import { useCalculator } from '../hooks/useCalculatorState';
export function ComputePage() {
  const { result } = useCalculator();
  return <div className={result ? 'compute-page has-result' : 'compute-page is-pending'}>
    <header className="compute-heading"><h1>Calculer les émissions</h1></header>
    <div className="calculator-grid"><CalculatorForm />{result && <PrimaryResults />}</div>
    {result && <PublicationSection />}
    <Comparisons />
  </div>;
}
