import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

export function FieldHelp({ id, label, text }: { id: string; label: string; text: string }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  return <span className={`field-help${open ? ' is-open' : ''}${dismissed ? ' is-dismissed' : ''}`}
    onMouseEnter={() => setDismissed(false)} onMouseLeave={() => { setOpen(false); setDismissed(false); }}
    onKeyDown={event => { if (event.key === 'Escape') { setOpen(false); setDismissed(true); event.stopPropagation(); } }}>
    <button type="button" className="help-trigger" aria-label={`${t('Aide : ')}${label}`} aria-describedby={id}
      onFocus={() => setDismissed(false)} onBlur={() => setOpen(false)}
      onClick={() => { const next = !open; setOpen(next); setDismissed(!next); }}>?</button>
    <span id={id} role="tooltip" className="help-tooltip">{text}</span>
  </span>;
}
