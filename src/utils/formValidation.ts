import type { Dispatch, SetStateAction } from 'react';

export type FieldErrors = Record<string, string>;

export function numericFieldError(
  value: string,
  label: string,
  rules: { min?: number; max?: number; step?: number; integer?: boolean; optional?: boolean } = {},
): string | null {
  const normalized = value.trim();
  if (!normalized) return rules.optional ? null : `Informe ${label}.`;

  const number = Number(normalized);
  if (!Number.isFinite(number)) return `Informe um valor válido para ${label}.`;
  if ((rules.min !== undefined && number < rules.min) || (rules.max !== undefined && number > rules.max)) {
    if (rules.min !== undefined && rules.max !== undefined) return `${label} deve ficar entre ${rules.min} e ${rules.max}.`;
    if (rules.min !== undefined) return `${label} deve ser no mínimo ${rules.min}.`;
    return `${label} deve ser no máximo ${rules.max}.`;
  }
  if (rules.integer && !Number.isInteger(number)) return `${label} deve ser um número inteiro.`;
  if (rules.step !== undefined && Math.abs(number / rules.step - Math.round(number / rules.step)) > 1e-8) {
    return `${label} deve usar incrementos de ${rules.step}.`;
  }
  return null;
}

export function setFieldError(
  setter: Dispatch<SetStateAction<FieldErrors>>,
  field: string,
  message: string | null,
  onlyIfPresent = false,
) {
  setter((current) => {
    if (onlyIfPresent && !(field in current)) return current;
    if (!message && !(field in current)) return current;
    if (message && current[field] === message) return current;
    const next = { ...current };
    if (message) next[field] = message;
    else delete next[field];
    return next;
  });
}
