import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, KeyRound, LockKeyhole, Mail, Moon, ShieldCheck, Sun } from 'lucide-react';
import { ApiError, apiClient } from '../api/client';
import { FormFieldError } from '../components/FormFieldError';
import { KovrLogoMark } from '../components/KovrLogoMark';
import { authErrorMessage, useAuth } from './AuthContext';
import { useTheme } from '../theme/ThemeProvider';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';
interface AuthFieldErrors {
  email?: string;
  senha?: string;
  token?: string;
  form?: string;
}

function validate(email: string, senha: string, token: string, mode: AuthMode): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  if (mode === 'login' || mode === 'register' || mode === 'forgot') {
    const normalizedEmail = email.trim();
    if (!normalizedEmail) errors.email = 'Informe seu e-mail.';
    else if (normalizedEmail.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      errors.email = 'Informe um e-mail válido.';
    }
  }

  if (mode === 'reset' && !/^[A-Za-z0-9_-]{43}$/.test(token.trim())) {
    errors.token = 'Informe um token de redefinição válido.';
  }
  if (mode !== 'forgot') {
    if (!senha) errors.senha = mode === 'reset' ? 'Informe uma nova senha.' : 'Informe sua senha.';
    else if ((mode === 'register' || mode === 'reset') && senha.length < 8) {
      errors.senha = 'A senha deve ter ao menos 8 caracteres.';
    } else if (senha.length > 72 || new TextEncoder().encode(senha).length > 72) {
      errors.senha = 'A senha deve ter no máximo 72 bytes em UTF-8.';
    }
  }
  return errors;
}

function apiFieldErrors(error: unknown): AuthFieldErrors {
  if (!(error instanceof ApiError)) return { form: authErrorMessage(error) };
  const email = error.fieldErrors.email;
  const senha = error.fieldErrors.senha ?? error.fieldErrors.novaSenha;
  const token = error.fieldErrors.token;
  return {
    ...(email ? { email } : {}),
    ...(senha ? { senha } : {}),
    ...(token ? { token } : {}),
    ...(!email && !senha && !token ? { form: authErrorMessage(error) } : {}),
  };
}

export function AuthPage() {
  const { signIn, register, sessionNotice, clearSessionNotice } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryResetToken = searchParams.get('resetToken') ?? '';
  const [mode, setMode] = useState<AuthMode>(queryResetToken ? 'reset' : 'login');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [resetToken, setResetToken] = useState(queryResetToken);
  const [errors, setErrors] = useState<AuthFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [flowNotice, setFlowNotice] = useState<string | null>(null);
  const ThemeIcon = theme === 'DARK' ? Sun : Moon;
  const isEmailMode = mode === 'login' || mode === 'register' || mode === 'forgot';
  const isPasswordMode = mode !== 'forgot';
  const heading = {
    login: ['BEM-VINDO DE VOLTA', 'Entre na sua conta', 'Acesse seus treinos e continue de onde parou.'],
    register: ['COMECE SUA JORNADA', 'Crie sua conta', 'Sua rotina de treino, organizada do seu jeito.'],
    forgot: ['RECUPERAR ACESSO', 'Esqueceu sua senha?', 'Informe seu e-mail para receber um link seguro de redefinição.'],
    reset: ['NOVAS CREDENCIAIS', 'Redefina sua senha', 'Escolha uma nova senha para voltar ao seu espaço de treino.'],
  }[mode];
  const submitLabel = {
    login: 'Entrar',
    register: 'Criar conta',
    forgot: 'Enviar link',
    reset: 'Redefinir senha',
  }[mode];

  useEffect(() => {
    if (!queryResetToken) return;
    setResetToken(queryResetToken);
    setMode('reset');
    setErrors({});
  }, [queryResetToken]);

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrors({});
    setFlowNotice(null);
    clearSessionNotice();
    if (nextMode !== 'reset' && searchParams.has('resetToken')) {
      setSearchParams({}, { replace: true });
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate(email, senha, resetToken, mode);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmitting(true);
    clearSessionNotice();
    setFlowNotice(null);
    try {
      if (mode === 'login') await signIn(email.trim(), senha);
      else if (mode === 'register') await register(email.trim(), senha);
      else if (mode === 'forgot') {
        await apiClient.post<void>('/auth/forgot-password', { email: email.trim() });
        setFlowNotice('Se esse e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.');
        return;
      } else {
        await apiClient.post<void>('/auth/reset-password', {
          token: resetToken.trim(),
          novaSenha: senha,
        });
        setSearchParams({}, { replace: true });
        setResetToken('');
        setSenha('');
        setMode('login');
        setFlowNotice('Senha redefinida. Entre com sua nova senha.');
        return;
      }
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
            <span className="eyebrow">{heading[0]}</span>
            <h2 id="auth-title">{heading[1]}</h2>
            <p>{heading[2]}</p>
          </div>

          {sessionNotice && (
            <div className="auth-notice" role="status">
              <ShieldCheck size={17} />
              <span>{sessionNotice}</span>
            </div>
          )}

          {errors.form && <div className="auth-form-error" role="alert">{errors.form}</div>}
          {flowNotice && <div className="auth-notice" role="status"><ShieldCheck size={17} /><span>{flowNotice}</span></div>}

          <form className="auth-form" noValidate onSubmit={(event) => void submit(event)}>
            {isEmailMode && (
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
            )}

            {mode === 'reset' && (
              <div className="form-field">
                <label htmlFor="auth-reset-token">Código de redefinição</label>
                <div className="auth-input-wrap">
                  <KeyRound size={17} aria-hidden="true" />
                  <input
                    id="auth-reset-token"
                    className="form-control auth-control"
                    type="text"
                    name="token"
                    autoComplete="one-time-code"
                    autoCapitalize="off"
                    spellCheck={false}
                    maxLength={43}
                    placeholder="Cole o token recebido"
                    value={resetToken}
                    aria-invalid={Boolean(errors.token)}
                    aria-describedby={errors.token ? 'auth-reset-token-error' : 'auth-reset-token-hint'}
                    onChange={(event) => {
                      setResetToken(event.target.value);
                      setErrors((current) => ({ ...current, token: undefined, form: undefined }));
                    }}
                  />
                </div>
                {errors.token
                  ? <FormFieldError id="auth-reset-token-error" message={errors.token} />
                  : <span id="auth-reset-token-hint" className="auth-password-hint">
                    O token é preenchido automaticamente quando você abre o link do e-mail.
                  </span>}
              </div>
            )}

            {isPasswordMode && (
              <div className="form-field">
                <label htmlFor="auth-password">{mode === 'reset' ? 'Nova senha' : 'Senha'}</label>
                <div className="auth-input-wrap">
                  <LockKeyhole size={17} aria-hidden="true" />
                  <input
                    id="auth-password"
                    className="form-control auth-control"
                    type="password"
                    name={mode === 'reset' ? 'novaSenha' : 'password'}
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
                    {mode === 'login'
                      ? 'Sua senha é protegida com segurança.'
                      : 'Use de 8 a 72 caracteres (limite de 72 bytes UTF-8).'}
                  </span>}
              </div>
            )}

            {mode === 'login' && (
              <button type="button" className="auth-forgot-link" onClick={() => changeMode('forgot')}>
                Esqueci minha senha
              </button>
            )}

            <button type="submit" className="btn btn-primary auth-submit" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Aguarde...' : submitLabel}</span>
              {!isSubmitting && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="auth-mode-switch">
            {mode === 'login' && <>
              <span>Ainda não tem uma conta?</span>
              <button type="button" onClick={() => changeMode('register')} disabled={isSubmitting}>Criar conta</button>
            </>}
            {mode === 'register' && <>
              <span>Já tem uma conta?</span>
              <button type="button" onClick={() => changeMode('login')} disabled={isSubmitting}>Entrar</button>
            </>}
            {(mode === 'forgot' || mode === 'reset') && <>
              <span>Lembrou da senha?</span>
              <button type="button" onClick={() => changeMode('login')} disabled={isSubmitting}>Voltar para entrar</button>
            </>}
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
