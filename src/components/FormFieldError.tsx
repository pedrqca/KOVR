import { CircleAlert } from 'lucide-react';

export function FormFieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="field-error" role="alert">
      <CircleAlert size={13} aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
