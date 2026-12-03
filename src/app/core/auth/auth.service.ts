import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AuthResult, AuthUser } from './auth.model';

interface StoredUser {
  username: string;
  avatarId: string;
  salt: string;
  hash: string;
  createdAt: string;
}

const USERS_KEY = 'pq.users.v1';
const SESSION_KEY = 'pq.session.v1';

/**
 * Cuentas de jugador.
 *
 * ⚠️ MIENTRAS NO EXISTA EL BACKEND: las cuentas viven en el navegador (localStorage) y la clave
 * se guarda con hash + sal, nunca en texto plano. Sirve para que cada jugador conserve su avance
 * entre sesiones, pero NO es seguridad real: cualquiera con acceso a este navegador puede borrar
 * o copiar los datos. Cuando haya API, solo hay que reemplazar los cuerpos de register(), login()
 * y logout() por llamadas HTTP; el resto de la app no cambia.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly listeners: (() => void)[] = [];

  /** Jugador con sesión iniciada (null si nadie ha entrado). */
  readonly user = signal<AuthUser | null>(null);

  constructor() {
    this.user.set(this.restoreSession());
  }

  get username(): string | null {
    return this.user()?.username ?? null;
  }

  isLoggedIn(): boolean {
    return this.user() !== null;
  }

  /** Para que otros servicios (progreso, métricas) recarguen sus datos al cambiar de jugador. */
  onUserChange(callback: () => void): void {
    this.listeners.push(callback);
  }

  async register(input: { username: string; password: string; avatarId: string }): Promise<AuthResult> {
    const key = input.username.trim().toLowerCase();
    if (!key) return { ok: false, error: 'Escribe un nombre de aventurero.' };

    const users = this.readUsers();
    if (users[key]) {
      return { ok: false, error: 'Ese nombre de aventurero ya existe. Elige otro.' };
    }

    const salt = this.randomSalt();
    users[key] = {
      username: input.username.trim(),
      avatarId: input.avatarId,
      salt,
      hash: await this.hash(salt, input.password),
      createdAt: new Date().toISOString()
    };
    if (!this.writeUsers(users)) {
      return { ok: false, error: 'No se pudo guardar tu cuenta en este navegador.' };
    }

    this.startSession(users[key]);
    return { ok: true };
  }

  async login(username: string, password: string): Promise<AuthResult> {
    const stored = this.readUsers()[username.trim().toLowerCase()];
    const generic: AuthResult = { ok: false, error: 'Nombre de aventurero o clave incorrectos.' };
    if (!stored) return generic;

    const hash = await this.hash(stored.salt, password);
    if (hash !== stored.hash) return generic;

    this.startSession(stored);
    return { ok: true };
  }

  logout(): void {
    if (this.isBrowser) {
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        /* nada que borrar */
      }
    }
    this.user.set(null);
    this.notify();
  }

  // ---------------------------------------------------------------- privado

  private startSession(stored: StoredUser): void {
    if (this.isBrowser) {
      try {
        localStorage.setItem(SESSION_KEY, stored.username.toLowerCase());
      } catch {
        /* la sesión durará solo mientras la página siga abierta */
      }
    }
    this.user.set({ username: stored.username, avatarId: stored.avatarId });
    this.notify();
  }

  private restoreSession(): AuthUser | null {
    if (!this.isBrowser) return null;
    try {
      const key = localStorage.getItem(SESSION_KEY);
      const stored = key ? this.readUsers()[key] : undefined;
      return stored ? { username: stored.username, avatarId: stored.avatarId } : null;
    } catch {
      return null;
    }
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb());
  }

  private readUsers(): Record<string, StoredUser> {
    if (!this.isBrowser) return {};
    try {
      const raw = localStorage.getItem(USERS_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, StoredUser>) : {};
    } catch {
      return {};
    }
  }

  private writeUsers(users: Record<string, StoredUser>): boolean {
    if (!this.isBrowser) return false;
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      return true;
    } catch {
      return false;
    }
  }

  private randomSalt(): string {
    const bytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  /** SHA-256 con sal. Si el navegador no ofrece SubtleCrypto (páginas sin HTTPS), usa un hash simple de respaldo. */
  private async hash(salt: string, password: string): Promise<string> {
    const text = salt + ':' + password;
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'fnv-' + (h >>> 0).toString(16);
  }
}
