import { useState } from 'react';
const links = [['compute','Calculer'],['methodology','Méthodologie'],['act','Agir'],['about','À propos']] as const;
export function Navigation({ route }: { route: string }) {
  const [open, setOpen] = useState(false);
  return <header className="site-header">
    <a className="wordmark" href="#compute" onClick={() => setOpen(false)} aria-label="ML CO₂ Impact, calculateur"><span className="brand-symbol" aria-hidden="true">M<span>↘</span></span><span>ML CO₂ Impact</span></a>
    <button className="menu-toggle" type="button" aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>Menu <span aria-hidden="true">{open ? '−' : '+'}</span></button>
    <nav id="main-navigation" aria-label="Navigation principale" className={open ? 'navigation is-open' : 'navigation'}>
      {links.map(([id,label]) => <a key={id} href={`#${id}`} aria-current={route === id ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</a>)}
    </nav>
  </header>;
}
