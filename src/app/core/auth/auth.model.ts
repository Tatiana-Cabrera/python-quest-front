export interface AvatarOption {
  id: string;
  name: string;
  icon: string;
}

export const AVATARS: readonly AvatarOption[] = [
  { id: 'bot', name: 'CiberBot', icon: '🤖' },
  { id: 'mage', name: 'Mago', icon: '🧙‍♂️' },
  { id: 'knight', name: 'Paladín', icon: '🛡️' }
];

export function avatarIcon(id: string | undefined): string {
  return AVATARS.find((a) => a.id === id)?.icon ?? AVATARS[0].icon;
}

/** Datos públicos del jugador con sesión iniciada. */
export interface AuthUser {
  username: string;
  avatarId: string;
}

export type AuthResult = { ok: true } | { ok: false; error: string };
