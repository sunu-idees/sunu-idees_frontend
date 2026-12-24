import { CanActivateFn, Router  } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Autoriser uniquement les utilisateurs connectés.
  return authService.profil() !== null
    ? true
    : router.createUrlTree(['/connexion']);
};
