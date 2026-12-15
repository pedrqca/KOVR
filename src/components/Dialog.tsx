import { useEffect, useId, useRef } from 'react';
import type { PropsWithChildren } from 'react';
import { X } from 'lucide-react';

const dialogStack: string[] = [];

export function Dialog({
  title,
  description,
  onClose,
  children,
  wide = false,
  className = '',
}: PropsWithChildren<{
  title: string;
  description?: string;
  onClose: () => void;
  wide?: boolean;
  className?: string;
}>) {
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    dialogStack.push(titleId);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && dialogStack.at(-1) === titleId) {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      const index = dialogStack.indexOf(titleId);
      if (index >= 0) dialogStack.splice(index, 1);
    };
  }, [titleId]);

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className={`dialog-panel ${wide ? 'dialog-wide' : ''} ${className}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="dialog-heading">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button type="button" className="icon-button" aria-label="Fechar" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
