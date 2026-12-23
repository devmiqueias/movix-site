// Celular com a conversa: usado na cobrança do crediário e na prévia do pedido de orçamento.
import { ArrowLeft, CheckCheck } from 'lucide-react';

interface PhoneProps {
  name: string;
  initials: string;
  time: string;
  message: string;
  className?: string;
}

/** *negrito* como no WhatsApp. */
const rich = (text: string) => text.split(/(\*[^*\n]+\*)/).map((part, i) => (/^\*[^*]+\*$/.test(part) ? <b key={i}>{part.slice(1, -1)}</b> : part));

export function Phone({ name, initials, time, message, className = '' }: PhoneProps) {
  return (
    <div className={`fone ${className}`}>
      <div className="fone-tela">
        <div className="fone-topo"><ArrowLeft size={16} /><span className="fone-foto">{initials}</span><strong>{name}<small>WhatsApp</small></strong></div>
        <div className="fone-conversa">
          <p>{rich(message)}<small>{time}<CheckCheck size={13} /></small></p>
        </div>
      </div>
    </div>
  );
}
