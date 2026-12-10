import { useLanguage } from '../i18n/LanguageContext';
import { EditorialPage } from '../components/layout/EditorialPage';
import { SOURCES } from '../data/sources';
const actions = [
  ['Éviter les calculs inutiles', 'Réutiliser un modèle et ses résultats lorsque c’est adapté. Préparer les expériences sur un périmètre réduit avant de lancer les entraînements coûteux.'],
  ['Choisir un matériel adapté', 'Un matériel qui consomme davantage peut terminer plus tôt. Comparez l’énergie totale, les performances réelles de votre tâche et les besoins mémoire, plutôt que la puissance seule.'],
  ['Limiter la recherche d’hyperparamètres', 'S’appuyer sur la littérature, encadrer le budget d’expérimentation et privilégier des stratégies de recherche adaptées. Une exploration exhaustive peut multiplier les calculs sans gain proportionnel.'],
  ['Examiner la région d’exécution', 'À matériel identique, une intensité carbone plus faible réduit l’estimation. Vérifiez aussi la disponibilité, les contraintes de résidence des données, la latence et la pertinence de la référence électrique.'],
  ['Mesurer et documenter', 'Le suivi de la consommation pendant l’expérience est plus informatif qu’un calcul a posteriori fondé sur le TDP. Indiquez toujours le périmètre, la méthode et les sources de votre estimation.'],
];
export function ActPage() {
  const { t } = useLanguage(); return <EditorialPage title={t("Agir")}><ol className="action-list">{actions.map(([title,text])=><li key={title}><h2>{t(title)}</h2><p>{t(text)}</p></li>)}</ol><section className="codecarbon-callout"><p className="eyebrow">{t("Dans votre workflow Python")}</p><h2>{t("Mesurer avec CodeCarbon")}</h2><p>{t("CodeCarbon permet de suivre et d’estimer les émissions pendant vos expériences. Ses mesures et hypothèses doivent elles aussi être documentées.")}</p><a className="button primary" href={SOURCES.codecarbon} target="_blank" rel="noreferrer">{t("Consulter CodeCarbon ↗")}</a></section></EditorialPage>; }
