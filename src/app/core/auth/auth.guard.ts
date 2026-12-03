import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Solo deja entrar a quien tiene sesión; si no, lo manda a /login. */
export const authGuard: CanActivateFn = () => {
  const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  const auth = inject(AuthService);
  const router = inject(Router);

  // En el servidor no existe la sesión (vive en el navegador): la comprobación real es en el cliente.
  if (!isBrowser) return true;
  return auth.isLoggedIn() ? true : router.createUrlTree(['/login']);
};

/** Para /login y /registro: quien ya tiene sesión va directo al mapa. */
export const guestGuard: CanActivateFn = () => {
  const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!isBrowser) return true;
  return auth.isLoggedIn() ? router.createUrlTree(['/menu']) : true;
};
