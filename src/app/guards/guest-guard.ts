import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';;
import { AuthService } from '../services/auth';

export const guestGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Réserver cette page aux visiteurs non connectés.
  return authService.profil() === null
    ? true
    : router.createUrlTree(['/']);
};
