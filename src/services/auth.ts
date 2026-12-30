import { UserSession } from '../types';

export interface AuthState {
  user: UserSession | null;
  loading: boolean;
  error: string | null;
}

export interface PasswordStrength {
  score: number; // 0 to 4
  label: 'Weak' | 'Fair' | 'Good' | 'Strong';
  hasMinLength: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

const STORAGE_USER_KEY = 'twinstudio_auth_user_v3';
const STORAGE_TOKEN_KEY = 'twinstudio_auth_token_v3';
const STORAGE_ATTEMPTS_KEY = 'twinstudio_login_attempts_v3';
const STORAGE_ACCOUNTS_KEY = 'twinstudio_local_accounts_v1';

const SUPABASE_URL = (import.meta as any).env?.VITE_SUPABASE_URL || '';
const SUPABASE_KEY = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';
const isSupabaseAuthReady = Boolean(SUPABASE_URL && SUPABASE_KEY);

export function calculatePasswordStrength(password: string): PasswordStrength {
  const hasMinLength = password.length >= 10;
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  const hasMixed = /[a-z]/.test(password) && /[A-Z]/.test(password);

  let score = 0;
  if (password.length >= 6) score++;
  if (hasMinLength) score++;
  if (hasNumber && hasMixed) score++;
  if (hasSpecial && hasMinLength) score++;

  let label: PasswordStrength['label'] = 'Weak';
  if (score === 2) label = 'Fair';
  else if (score === 3) label = 'Good';
  else if (score >= 4) label = 'Strong';

  return {
    score,
    label,
    hasMinLength,
    hasNumber,
    hasSpecial,
  };
}

interface LocalAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  verified: boolean;
}

class AuthService {
  private failedAttempts = 0;
  private attemptLockoutUntil: number | null = null;

  constructor() {
    try {
      const stored = localStorage.getItem(STORAGE_ATTEMPTS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.failedAttempts = parsed.count || 0;
        this.attemptLockoutUntil = parsed.lockoutUntil || null;
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveAttempts() {
    try {
      localStorage.setItem(
        STORAGE_ATTEMPTS_KEY,
        JSON.stringify({
          count: this.failedAttempts,
          lockoutUntil: this.attemptLockoutUntil,
        })
      );
    } catch {
      // ignore
    }
  }

  private getLocalAccounts(): LocalAccount[] {
    try {
      const raw = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private saveLocalAccounts(accounts: LocalAccount[]) {
    try {
      localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
      // ignore
    }
  }

  private mapSupabaseUser(sbUser: any, fallbackEmail: string): UserSession {
    const email = sbUser?.email || fallbackEmail;
    const metaName = sbUser?.user_metadata?.full_name || sbUser?.user_metadata?.name;
    const fallbackName = email.split('@')[0] || 'Creator';
    const name = metaName || fallbackName.charAt(0).toUpperCase() + fallbackName.slice(1);
    return {
      id: sbUser?.id || `usr_${Date.now()}`,
      name,
      email,
      role: sbUser?.user_metadata?.role || 'Creator',
      company: sbUser?.user_metadata?.company || 'TwinStudio Workspace',
    };
  }

  public getCurrentUser(): UserSession | null {
    try {
      const data = localStorage.getItem(STORAGE_USER_KEY);
      if (data) return JSON.parse(data);
    } catch {
      // ignore
    }
    return null;
  }

  public async signIn(email: string, password: string): Promise<UserSession> {
    if (this.attemptLockoutUntil && Date.now() < this.attemptLockoutUntil) {
      const secondsLeft = Math.ceil((this.attemptLockoutUntil - Date.now()) / 1000);
      throw new Error(`Too many failed attempts. Please wait ${secondsLeft} seconds before trying again.`);
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (isSupabaseAuthReady) {
      try {
        const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email: normalizedEmail, password }),
        });

        const data = await res.json();
        if (res.ok && data.user) {
          this.failedAttempts = 0;
          this.attemptLockoutUntil = null;
          this.saveAttempts();
          if (data.access_token) {
            localStorage.setItem(STORAGE_TOKEN_KEY, data.access_token);
          }
          const user = this.mapSupabaseUser(data.user, normalizedEmail);
          localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
          return user;
        }

        // Real Supabase auth error (wrong password, unverified email, etc.)
        if (res.status >= 400 && res.status < 500) {
          this.recordFailedAttempt();
          throw new Error(data.error_description || data.msg || 'Invalid email or password.');
        }
      } catch (err: any) {
        // If it was an auth rejection we threw above, rethrow it
        if (err?.message && !err.message.includes('fetch') && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
          throw err;
        }
        // Otherwise network/DNS unreachable -> fall through to local account store
      }
    }

    // Local account store fallback when Supabase is offline/unreachable
    const accounts = this.getLocalAccounts();
    const matched = accounts.find((a) => a.email === normalizedEmail);
    if (!matched || matched.password !== password) {
      this.recordFailedAttempt();
      throw new Error(
        matched
          ? 'Incorrect password. Please try again.'
          : 'No account found for this email. Please create an account first.'
      );
    }

    this.failedAttempts = 0;
    this.attemptLockoutUntil = null;
    this.saveAttempts();

    const user: UserSession = {
      id: matched.id,
      name: matched.name,
      email: matched.email,
      role: 'Creator',
      company: 'TwinStudio Workspace',
    };
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
    return user;
  }

  private recordFailedAttempt() {
    this.failedAttempts++;
    if (this.failedAttempts >= 5) {
      this.attemptLockoutUntil = Date.now() + 60000;
      this.saveAttempts();
      throw new Error('Too many failed attempts. Your account is temporarily locked for 60 seconds.');
    }
    this.saveAttempts();
  }

  public async signUp(name: string, email: string, password: string): Promise<{ pendingVerification: boolean; email: string }> {
    const normalizedEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (isSupabaseAuthReady) {
      try {
        const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: normalizedEmail,
            password,
            data: { full_name: cleanName },
          }),
        });
        const data = await res.json();
        if (res.ok) {
          // Also save locally so offline fallback works seamlessly
          this.upsertLocalAccount(cleanName, normalizedEmail, password, Boolean(data.access_token));
          if (data.access_token && data.user) {
            localStorage.setItem(STORAGE_TOKEN_KEY, data.access_token);
            const user = this.mapSupabaseUser(data.user, normalizedEmail);
            localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
          }
          return { pendingVerification: !data.access_token, email: normalizedEmail };
        }
        if (res.status >= 400 && res.status < 500) {
          throw new Error(data.msg || data.error_description || 'Could not create account.');
        }
      } catch (err: any) {
        if (err?.message && !err.message.includes('fetch') && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
          throw err;
        }
      }
    }

    const existing = this.getLocalAccounts().find((a) => a.email === normalizedEmail);
    if (existing) {
      throw new Error('An account with this email already exists. Please sign in.');
    }

    this.upsertLocalAccount(cleanName, normalizedEmail, password, false);
    return { pendingVerification: true, email: normalizedEmail };
  }

  private upsertLocalAccount(name: string, email: string, password: string, verified: boolean) {
    const accounts = this.getLocalAccounts();
    const idx = accounts.findIndex((a) => a.email === email);
    const record: LocalAccount = {
      id: idx >= 0 ? accounts[idx].id : `usr_${Date.now()}`,
      name: name || email.split('@')[0],
      email,
      password,
      verified,
    };
    if (idx >= 0) accounts[idx] = record;
    else accounts.push(record);
    this.saveLocalAccounts(accounts);
  }

  public async completeVerification(name: string, email: string): Promise<UserSession> {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = this.getCurrentUser();
    if (existing && existing.email === normalizedEmail) {
      return existing;
    }

    const accounts = this.getLocalAccounts();
    const matched = accounts.find((a) => a.email === normalizedEmail);
    if (matched) {
      matched.verified = true;
      this.saveLocalAccounts(accounts);
    }

    const user: UserSession = {
      id: matched?.id || `usr_${Date.now()}`,
      name: name.trim() || matched?.name || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      role: 'Creator',
      company: 'TwinStudio Workspace',
    };
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
    return user;
  }

  public async sendPasswordReset(email: string): Promise<boolean> {
    const normalizedEmail = email.trim().toLowerCase();
    if (isSupabaseAuthReady) {
      try {
        await fetch(`${SUPABASE_URL}/auth/v1/recover`, {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email: normalizedEmail }),
        });
      } catch {
        // fallback handled below
      }
    }
    return true;
  }

  public async resetPassword(email: string, newPass: string): Promise<boolean> {
    const normalizedEmail = email.trim().toLowerCase();
    const accounts = this.getLocalAccounts();
    const matched = accounts.find((a) => a.email === normalizedEmail);
    if (matched) {
      matched.password = newPass;
      this.saveLocalAccounts(accounts);
    }
    return true;
  }

  public async signInWithGoogle(): Promise<UserSession> {
    if (!isSupabaseAuthReady) {
      throw new Error('Google Sign-In requires Supabase configuration. Please sign in with your email and password.');
    }
    try {
      const check = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
        headers: { 'apikey': SUPABASE_KEY },
      });
      if (!check.ok) {
        throw new Error('Supabase Auth is unreachable.');
      }
      const redirectTo = encodeURIComponent(window.location.origin);
      window.location.href = `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${redirectTo}`;
      return new Promise(() => {});
    } catch {
      throw new Error('Supabase Auth server is currently unreachable. Please sign in with email and password.');
    }
  }

  public signOut(): void {
    const token = localStorage.getItem(STORAGE_TOKEN_KEY);
    if (isSupabaseAuthReady && token) {
      fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${token}`,
        },
      }).catch(() => {});
    }
    localStorage.removeItem(STORAGE_USER_KEY);
    localStorage.removeItem(STORAGE_TOKEN_KEY);
  }
}

export const auth = new AuthService();
