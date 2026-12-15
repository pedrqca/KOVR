import { useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, LockKeyhole, Mail, Moon, ShieldCheck, Sun } from 'lucide-react';
import { ApiError } from '../api/client';
import { FormFieldError } from '../components/FormFieldError';
import { KovrLogoMark } from '../components/KovrLogoMark';
import { authErrorMessage, useAuth } from './AuthContext';
import { useTheme } from '../theme/ThemeProvider';

type AuthMode = 'login' | 'register';
interface AuthFieldErrors {
  email?: string;
  senha?: string;
  form?: string;
}

function validate(email: string, senha: string, mode: AuthMode): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  const normalizedEmail = email.trim();
  if (!normalizedEmail) errors.email = 'Informe seu e-mail.';
  else if (normalizedEmail.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    errors.email = 'Informe um e-mail válido.';
  }

  if (!senha) errors.senha = 'Informe sua senha.';
  else if (mode === 'register' && senha.length < 8) errors.senha = 'A senha deve ter ao menos 8 caracteres.';
  else if (senha.length > 72 || new TextEncoder().encode(senha).length > 72) {
    errors.senha = 'A senha deve ter no máximo 72 bytes em UTF-8.';
  }
  return errors;
}

function apiFieldErrors(error: unknown): AuthFieldErrors {
  if (!(error instanceof ApiError)) return { form: authErrorMessage(error) };
  const email = error.fieldErrors.email;
  const senha = error.fieldErrors.senha;
  return {
    ...(email ? { email } : {}),
    ...(senha ? { senha } : {}),
    ...(!email && !senha ? { form: authErrorMessage(error) } : {}),
  };
}

export function AuthPage() {
  const { signIn, register, sessionNotice, clearSessionNotice } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [errors, setErrors] = useState<AuthFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const ThemeIcon = theme === 'DARK' ? Sun : Moon;

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrors({});
    clearSessionNotice();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate(email, senha, mode);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmitting(true);
    clearSessionNotice();
    try {
      if (mode === 'login') await signIn(email.trim(), senha);
      else await register(email.trim(), senha);
      const state = location.state as { from?: unknown } | null;
      const destination = typeof state?.from === 'string' && state.from.startsWith('/')
        ? state.from
        : '/';
      navigate(destination, { replace: true });
    } catch (error) {
      setErrors(apiFieldErrors(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <button
        type="button"
        className="theme-toggle auth-theme-toggle"
        onClick={() => void toggleTheme()}
        aria-label={theme === 'DARK' ? 'Ativar tema claro' : 'Ativar tema escuro'}
        title={theme === 'DARK' ? 'Ativar tema claro' : 'Ativar tema escuro'}
      >
        <ThemeIcon size={17} />
        <span>{theme === 'DARK' ? 'Tema claro' : 'Tema escuro'}</span>
      </button>

      <div className="auth-layout">
        <section className="auth-story" aria-label="KOVR">
          <div className="auth-brand">
            <KovrLogoMark size={54} className="auth-brand-mark" />
            <span>
              <strong>KOVR<span className="brand-dot">.</span></strong>
              <small>SEM RUÍDO. SÓ TREINO.</small>
            </span>
          </div>
          <div className="auth-story-copy">
            <span className="eyebrow">CONSTÂNCIA ACIMA DE TUDO</span>
            <h1>Seu próximo treino começa aqui.</h1>
            <p>
              Organize sua rotina, registre cada série e acompanhe a evolução.
              Sem ruído. Só treino.
            </p>
            <div className="auth-story-line"><span /></div>
          </div>
          <div className="auth-story-footer">
            <span className="auth-status-dot" />
            <span>SEU ESPAÇO. SEU RITMO.</span>
          </div>
        </section>

        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-card-heading">
            <span className="eyebrow">{mode === 'login' ? 'BEM-VINDO DE VOLTA' : 'COMECE SUA JORNADA'}</span>
            <h2 id="auth-title">{mode === 'login' ? 'Entre na sua conta' : 'Crie sua conta'}</h2>
            <p>
              {mode === 'login'
                ? 'Acesse seus treinos e continue de onde parou.'
                : 'Sua rotina de treino, organizada do seu jeito.'}
            </p>
          </div>

          {sessionNotice && (
            <div className="auth-notice" role="status">
              <ShieldCheck size={17} />
              <span>{sessionNotice}</span>
            </div>
          )}

          {errors.form && <div className="auth-form-error" role="alert">{errors.form}</div>}

          <form className="auth-form" noValidate onSubmit={(event) => void submit(event)}>
            <div className="form-field">
              <label htmlFor="auth-email">E-mail</label>
              <div className="auth-input-wrap">
                <Mail size={17} aria-hidden="true" />
                <input
                  id="auth-email"
                  className="form-control auth-control"
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  maxLength={320}
                  placeholder="voce@email.com"
                  value={email}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'auth-email-error' : undefined}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setErrors((current) => ({ ...current, email: undefined, form: undefined }));
                  }}
                />
              </div>
              <FormFieldError id="auth-email-error" message={errors.email} />
            </div>

            <div className="form-field">
              <label htmlFor="auth-password">Senha</label>
              <div className="auth-input-wrap">
                <LockKeyhole size={17} aria-hidden="true" />
                <input
                  id="auth-password"
                  className="form-control auth-control"
                  type="password"
                  name="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  maxLength={72}
                  placeholder={mode === 'login' ? 'Sua senha' : 'Mínimo de 8 caracteres'}
                  value={senha}
                  aria-invalid={Boolean(errors.senha)}
                  aria-describedby={errors.senha ? 'auth-password-error' : 'auth-password-hint'}
                  onChange={(event) => {
                    setSenha(event.target.value);
                    setErrors((current) => ({ ...current, senha: undefined, form: undefined }));
                  }}
                />
              </div>
              {errors.senha
                ? <FormFieldError id="auth-password-error" message={errors.senha} />
                : <span id="auth-password-hint" className="auth-password-hint">
                  {mode === 'register' ? 'Use de 8 a 72 caracteres.' : 'Sua senha é protegida com segurança.'}
                </span>}
            </div>

            <button type="submit" className="btn btn-primary auth-submit" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Aguarde...' : mode === 'login' ? 'Entrar' : 'Criar conta'}</span>
              {!isSubmitting && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="auth-mode-switch">
            <span>{mode === 'login' ? 'Ainda não tem uma conta?' : 'Já tem uma conta?'}</span>
            <button
              type="button"
              onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}
              disabled={isSubmitting}
            >
              {mode === 'login' ? 'Criar conta' : 'Entrar'}
            </button>
          </div>

          <div className="auth-security-note">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Seus dados e seu progresso pertencem à sua conta.</span>
          </div>
        </section>
      </div>
    </main>
  );
}
