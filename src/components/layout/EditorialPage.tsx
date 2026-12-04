import type { ReactNode } from 'react';
export function EditorialPage({ title, intro, children }: { number?: string; title: string; intro?: string; children: ReactNode }) {
  return <div className="editorial-page"><header className="page-heading"><h1>{title}</h1>{intro && <p className="page-intro">{intro}</p>}</header><div className="reading-column">{children}</div></div>;
}
