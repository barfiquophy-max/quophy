import { useState, type FormEvent } from 'react';
import { Lock, Mail, PackageCheck, User } from 'lucide-react';
import { loginApi, registerApi, setToken, type AuthUser } from '../api';
import '../styles/auth.css';

interface AuthPageProps {
  onAuthenticated: (user: AuthUser) => void;
}

function SocialIcons({ label, onSocialClick }: { label: string; onSocialClick: (provider: string) => void }) {
  return (
    <>
      <p className="social-caption">{label}</p>
      <div className="social-icons">
        <button type="button" className="social-btn" aria-label="Google" onClick={() => onSocialClick('Google')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.73 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.78 4.16 14.69 3.2 12.17 3.2 7.12 3.2 3.03 7.29 3.03 12.56s4.09 9.36 9.14 9.36c5.27 0 8.77-3.71 8.77-8.93 0-.6-.06-1.26-.15-1.89h.56z" />
          </svg>
        </button>
        <button type="button" className="social-btn" aria-label="Facebook" onClick={() => onSocialClick('Facebook')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
          </svg>
        </button>
        <button type="button" className="social-btn" aria-label="GitHub" onClick={() => onSocialClick('GitHub')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.73 0 0 .84-.28 2.75 1.05a9.35 9.35 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.26C22 6.58 17.52 2 12 2z" />
          </svg>
        </button>
        <button type="button" className="social-btn" aria-label="LinkedIn" onClick={() => onSocialClick('LinkedIn')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
          </svg>
        </button>
      </div>
    </>
  );
}

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginInfo, setLoginInfo] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');
  const [regInfo, setRegInfo] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError('');
    setLoginInfo('');
    setLoginLoading(true);
    try {
      const { token, user } = await loginApi(loginIdentifier, loginPassword);
      setToken(token);
      onAuthenticated(user);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setRegError('');
    setRegInfo('');
    setRegLoading(true);
    try {
      const { token, user } = await registerApi(regName, regEmail, regPassword);
      setToken(token);
      onAuthenticated(user);
    } catch (err) {
      setRegError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setRegLoading(false);
    }
  }

  function fillDemo(email: string, password: string) {
    setIsRegisterMode(false);
    setLoginIdentifier(email);
    setLoginPassword(password);
    setLoginError('');
    setLoginInfo(`Filled demo credentials for ${email}`);
  }

  function handleSocial(provider: string) {
    const msg = `${provider} OAuth can be connected later — use email/username or the demo buttons below for now.`;
    if (isRegisterMode) {
      setRegInfo(msg);
    } else {
      setLoginInfo(msg);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-brand-bar">
        <div className="auth-brand-badge">
          <PackageCheck size={19} />
        </div>
        <span>Quophy StockTake</span>
      </div>

      <div className={`auth-container${isRegisterMode ? ' active' : ''}`}>
        {/* Login Form */}
        <div className="form-box login">
          <form className="auth-form" onSubmit={handleLogin}>
            <h1>Login</h1>
            {loginError && <div className="auth-error">{loginError}</div>}
            {loginInfo && <div className="auth-info">{loginInfo}</div>}

            <div className="input-box">
              <input
                type="text"
                placeholder="Username or Email"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                required
                autoComplete="username"
              />
              <span className="input-icon">
                <User size={18} />
              </span>
            </div>

            <div className="input-box">
              <input
                type="password"
                placeholder="Password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <span className="input-icon">
                <Lock size={18} />
              </span>
            </div>

            <div className="forgot-link">
              <button
                type="button"
                onClick={() =>
                  setLoginInfo('Contact your workspace admin to reset your password, or use a demo account below.')
                }
              >
                Forgot Password?
              </button>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={loginLoading}>
              {loginLoading ? 'Signing in...' : 'Login'}
            </button>

            <SocialIcons label="or login with social platforms" onSocialClick={handleSocial} />
          </form>
        </div>

        {/* Registration Form */}
        <div className="form-box register">
          <form className="auth-form" onSubmit={handleRegister}>
            <h1>Registration</h1>
            {regError && <div className="auth-error">{regError}</div>}
            {regInfo && <div className="auth-info">{regInfo}</div>}

            <div className="input-box">
              <input
                type="text"
                placeholder="Username"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                required
                minLength={2}
                autoComplete="name"
              />
              <span className="input-icon">
                <User size={18} />
              </span>
            </div>

            <div className="input-box">
              <input
                type="email"
                placeholder="Email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
                autoComplete="email"
              />
              <span className="input-icon">
                <Mail size={18} />
              </span>
            </div>

            <div className="input-box">
              <input
                type="password"
                placeholder="Password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
              />
              <span className="input-icon">
                <Lock size={18} />
              </span>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={regLoading}>
              {regLoading ? 'Creating account...' : 'Register'}
            </button>

            <SocialIcons label="or register with social platforms" onSocialClick={handleSocial} />
          </form>
        </div>

        {/* Animated Curved Overlay Toggle Panels */}
        <div className="toggle-box">
          <div className="toggle-panel toggle-left">
            <h1>Hello, Welcome!</h1>
            <p>Don&apos;t have an Account?</p>
            <button
              type="button"
              className="toggle-outline-btn"
              onClick={() => {
                setRegError('');
                setRegInfo('');
                setIsRegisterMode(true);
              }}
            >
              Register
            </button>
          </div>

          <div className="toggle-panel toggle-right">
            <h1>Welcome Back!</h1>
            <p>Already have an Account?</p>
            <button
              type="button"
              className="toggle-outline-btn"
              onClick={() => {
                setLoginError('');
                setLoginInfo('');
                setIsRegisterMode(false);
              }}
            >
              Login
            </button>
          </div>
        </div>
      </div>

      <div className="demo-bar">
        <span>Quick demo accounts:</span>
        <button type="button" className="demo-chip" onClick={() => fillDemo('admin@stocktake.local', 'admin123')}>
          Admin
        </button>
        <button type="button" className="demo-chip" onClick={() => fillDemo('manager@stocktake.local', 'manager123')}>
          Manager
        </button>
        <button type="button" className="demo-chip" onClick={() => fillDemo('counter@stocktake.local', 'counter123')}>
          Counter
        </button>
      </div>
    </div>
  );
}
