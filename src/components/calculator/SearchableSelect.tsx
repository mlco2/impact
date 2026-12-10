import { useLanguage } from '../../i18n/LanguageContext';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

export interface SelectOption { value: string; label: string; searchText?: string; detail?: string }
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr').trim();

export function SearchableSelect({ id, value, options, onChange, placeholder, invalid, describedBy }: {
  id: string; value: string; options: SelectOption[]; onChange: (value: string) => void;
  placeholder: string; invalid?: boolean; describedBy?: string;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const selected = options.find(option => option.value === value);
  const filtered = options.filter(option => normalize(`${option.label} ${option.searchText || ''}`).includes(normalize(query)));
  const activeIndex = Math.min(active, Math.max(0, filtered.length - 1));
  const activeId = open && filtered.length ? `${id}-option-${activeIndex}` : undefined;
  useEffect(() => {
    if (open) list.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);
  function close() { setOpen(false); setQuery(''); setActive(0); }
  function choose(option: SelectOption) { onChange(option.value); close(); }
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); setOpen(true);
      setActive(open ? Math.max(0, Math.min(filtered.length - 1, activeIndex + (event.key === 'ArrowDown' ? 1 : -1))) : 0);
    } else if (event.key === 'Enter' && open) {
      event.preventDefault(); if (filtered[activeIndex]) choose(filtered[activeIndex]);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault(); event.stopPropagation(); close();
    } else if ((event.key === 'Home' || event.key === 'End') && open) {
      event.preventDefault(); setActive(event.key === 'Home' ? 0 : Math.max(0, filtered.length - 1));
    } else if (event.key === 'Tab') close();
  }
  return <div className="searchable-select">
    <div className="searchable-select-control">
      <input ref={input} id={id} role="combobox" type="text" autoComplete="off" spellCheck={false}
        value={open ? query : selected?.label || ''} placeholder={open ? t("Rechercher…") : placeholder}
        aria-expanded={open} aria-controls={`${id}-options`} aria-autocomplete="list" aria-activedescendant={activeId}
        aria-invalid={!!invalid} aria-describedby={describedBy}
        onFocus={() => { setOpen(true); setActive(0); }} onClick={() => { if (!open) { setOpen(true); setQuery(''); setActive(0); } }} onBlur={close}
        onChange={event => { setQuery(event.target.value); setActive(0); setOpen(true); }} onKeyDown={keyDown} />
      <button type="button" className="select-toggle" tabIndex={-1} aria-label={open ? t("Fermer les options") : t("Ouvrir les options")} aria-controls={`${id}-options`} aria-expanded={open}
        onMouseDown={event => event.preventDefault()} onClick={() => { input.current?.focus(); if (open) close(); else { setOpen(true); setActive(0); } }}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg></button>
    </div>
    <ul ref={list} id={`${id}-options`} role="listbox" aria-labelledby={id} hidden={!open} className="select-options">
      {filtered.map((option, index) => <li key={option.value} id={`${id}-option-${index}`} role="option" aria-selected={option.value === value}
        className={index === activeIndex ? 'is-active' : ''} onMouseDown={event => event.preventDefault()} onClick={() => choose(option)} onMouseMove={() => setActive(index)}>
        <span>{option.label}</span>{option.detail && <small>{option.detail}</small>}{option.value === value && <span className="option-check" aria-hidden="true">✓</span>}
      </li>)}
      {!filtered.length && <li className="select-empty" role="presentation">{t("Aucun résultat pour «") + " "}{query} ».</li>}
    </ul>
    <span className="sr-only" role="status" aria-live="polite">{open ? ("" + (filtered.length) + t(" résultat") + (filtered.length > 1 ? 's' : '') + "") : ''}</span>
  </div>;
}
