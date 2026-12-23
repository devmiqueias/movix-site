// Telas reais do Movix, trocadas pelas mesmas teclas do sistema.
import { useEffect, useRef, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import type { SiteContent } from '../types/site';
import { useSeen } from '../ui/hooks.ts';
import { getWebpSrcSet, parseRichBold } from '../utils/siteData';

export function Screens({ tour }: { tour: SiteContent['tour'] }) {
  const { steps } = tour;
  const ref = useSeen<HTMLElement>();
  const zoom = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0);
  const step = steps[at];

  // As teclas só valem com esta seção no meio da janela.
  useEffect(() => {
    const el = ref.current!;
    const onKey = (ev: KeyboardEvent) => {
      if (!/^F\d+$/.test(ev.key) || document.querySelector('dialog[open]')) return;
      const box = el.getBoundingClientRect();
      const middle = window.innerHeight / 2;
      if (box.top > middle || box.bottom < middle) return;
      setAt((now) => {
        // A mesma tecla de novo passa para a outra tela dela (clientes e extrato, caixa e fechamento).
        const order = steps.map((_, i) => (now + 1 + i) % steps.length);
        const found = order.find((i) => steps[i].key === ev.key);
        if (found === undefined) return now;
        ev.preventDefault();
        return found;
      });
      if (steps.some((s) => s.key === ev.key)) ev.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ref, steps]);

  return (
    <section className="telas" id="telas" data-area="Telas" aria-labelledby="t-telas" ref={ref}>
      <div className="miolo">
        <div className="telas-topo"><h2 id="t-telas">{tour.title}</h2><p>{tour.intro}</p></div>
        <div className="teclado" role="group" aria-label="Escolha a tela">
          {steps.map((s, i) => (
            <button key={s.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)}><kbd>{s.key}</kbd><span>{s.label}</span></button>
          ))}
        </div>
        <div className="telas-corpo">
          <button type="button" className="telas-foto" onClick={() => zoom.current?.showModal()} aria-label={`Ampliar: ${step.alt}`}>
            <img key={step.image} src={step.image} srcSet={getWebpSrcSet(step.image)} sizes="(max-width: 1000px) 94vw, 860px" width={1440} height={900} alt={step.alt} loading="lazy" decoding="async" />
            <span><Maximize2 size={16} aria-hidden="true" />Ampliar</span>
          </button>
          <div className="telas-texto" key={step.id} aria-live="polite">
            <h3>{step.title}</h3>
            <p>{step.text}</p>
            <ul>{step.ticks.map((t) => <li key={t}>{parseRichBold(t).map((p, i) => (p.bold ? <b key={i}>{p.text}</b> : p.text))}</li>)}</ul>
          </div>
        </div>
      </div>
      <dialog ref={zoom} className="ampliada" aria-label={step.alt} onClick={(ev) => ev.target === ev.currentTarget && zoom.current?.close()}>
        <button type="button" onClick={() => zoom.current?.close()}><X size={20} aria-hidden="true" />Fechar</button>
        <div><img src={step.image} width={1440} height={900} alt={step.alt} loading="lazy" /></div>
      </dialog>
    </section>
  );
}
