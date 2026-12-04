import { useEffect, useState } from 'react';
import { generateLatex } from '../../domain/latexGenerator';
import { useCalculator } from '../../hooks/useCalculatorState';
export function LatexBlock() {
  const { result, stale } = useCalculator();
  const [status, setStatus] = useState('');
  useEffect(() => { setStatus(''); }, [result, stale]);
  if (!result) return <div className="status-block"><p>Calculez d'abord un scénario pour générer votre texte de publication.</p><a className="button primary" href="#compute">Ouvrir le calculateur →</a></div>;
  if (stale) return <div className="status-block" role="status"><p>Les paramètres ont changé. Le texte précédent n'est plus à jour.</p><a className="button primary" href="#compute">Actualiser le calcul →</a></div>;
  const latex = generateLatex(result);
  async function copy() {
    try { await navigator.clipboard.writeText(latex); setStatus('Code copié'); }
    catch { setStatus('Copie indisponible : sélectionnez le texte.'); }
  }
  return <div className="latex-block"><div className="latex-toolbar"><span className="eyebrow">LaTeX / dernier scénario valide</span><button type="button" className="button" onClick={copy}>{status === 'Code copié' ? 'Code copié ✓' : 'Copier le code LaTeX'}</button></div><pre tabIndex={0} aria-label="Modèle LaTeX sélectionnable"><code>{latex}</code></pre><p className="field-hint" role="status">{status}</p></div>;
}
