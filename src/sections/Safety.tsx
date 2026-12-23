// Segurança: a tela de bloqueio do Movix para o visitante tentar abrir, as regras e as videoaulas.
import { useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import type { SiteContent } from '../types/site';
import { MovixMark } from '../components/MovixLogo';
import { STORE } from '../movix/data.ts';
import { useSeen } from '../ui/hooks.ts';

const TRIES = 5;

function LockScreen() {
  const [wrong, setWrong] = useState(0);
  const card = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const locked = wrong >= TRIES;

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (locked || !field.current?.value) return field.current?.focus();
    field.current.value = '';
    setWrong(wrong + 1);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      card.current?.animate([{ translate: '0' }, { translate: '-9px' }, { translate: '8px' }, { translate: '-5px' }, { translate: '3px' }, { translate: '0' }], { duration: 380 });
  };

  return (
    <form className="trava" ref={card} onSubmit={submit} autoComplete="off">
      <p className="trava-marca"><MovixMark size={40} />movix</p>
      <h3>Caixa bloqueado</h3>
      <p>Sessão de <b>{STORE.operator}</b> bloqueada por segurança.</p>
      <label htmlFor="trava-senha">Senha</label>
      <input id="trava-senha" ref={field} type="password" disabled={locked} autoComplete="new-password" aria-describedby="trava-aviso" data-1p-ignore data-lpignore="true" />
      <p id="trava-aviso" className="trava-aviso" role="status">
        {locked ? `Senha incorreta ${TRIES} vezes. Usuário bloqueado por 5 minutos.` : wrong ? `Senha incorreta. Tentativa ${wrong} de ${TRIES}.` : 'Tente adivinhar a senha do Davi. É só uma simulação.'}
      </p>
      {locked
        ? <button type="button" onClick={() => { setWrong(0); requestAnimationFrame(() => field.current?.focus()); }}>Tentar outra vez</button>
        : <button type="submit">Desbloquear</button>}
    </form>
  );
}

export function Safety({ security }: { security: SiteContent['security'] }) {
  const ref = useSeen<HTMLElement>();
  return (
    <section className="seguranca" id="seguranca" data-area="Segurança" aria-labelledby="t-seg" ref={ref}>
      <div className="miolo">
        <div className="seguranca-topo"><h2 id="t-seg">{security.title}</h2><p>{security.intro}</p></div>
        <LockScreen />
        <ul>{security.items.map((i) => <li key={i.title}><h3>{i.title}</h3><p>{i.text}</p></li>)}</ul>
      </div>
    </section>
  );
}

const length = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function Lessons({ lessons }: { lessons: NonNullable<SiteContent['lessons']> }) {
  const [at, setAt] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const ref = useSeen<HTMLElement>();
  const lesson = lessons.items[at];
  const pick = (i: number) => {
    setAt(i);
    requestAnimationFrame(() => void video.current?.play().catch(() => {}));
  };
  return (
    <section className="aulas" id="aulas" data-area="Videoaulas" aria-labelledby="t-aulas" ref={ref}>
      <div className="miolo">
        <div className="aulas-topo">
          <h2 id="t-aulas">{lessons.items.length} aulas curtas e a equipe já sabe usar</h2>
          <a href={`${lessons.slug}/`}>Abrir a página das aulas<ArrowRight size={18} aria-hidden="true" /></a>
        </div>
        <div className="aulas-corpo">
          <figure>
            <video ref={video} key={lesson.video} controls preload="none" playsInline poster={lesson.poster} src={lesson.video} width={1280} height={720} aria-label={`Aula ${lesson.number}: ${lesson.title}`} />
            <figcaption><b>Aula {lesson.number}: {lesson.title}</b>{lesson.summary}</figcaption>
          </figure>
          <ol>
            {lessons.items.map((l, i) => (
              <li key={l.number}><button type="button" aria-pressed={i === at} onClick={() => pick(i)}><Play size={15} aria-hidden="true" /><span>{l.title}</span><time>{length(l.seconds)}</time></button></li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
