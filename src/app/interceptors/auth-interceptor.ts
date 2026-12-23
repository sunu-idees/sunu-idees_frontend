import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth';
import { environment } from '../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Récupérer le service d'authentification.
  const authService = inject(AuthService);

  // Récupérer le token d'accès actuel.
  const access = authService.accessToken();

  // Identifier les routes de notre API qui utilisent le JWT.
  const routesAvecJwt = [
    'auth/profile/',
    'idees/',
    'mes-idees/'
  ];

  const utiliseJwt = routesAvecJwt.some(route =>
    req.url.startsWith(`${environment.apiUrl}/${route}`)
  );

  // Ajouter le token uniquement aux requêtes concernées.
  if (access && utiliseJwt && !req.headers.has('Authorization')) {
    const requeteAuthentifiee = req.clone({
      setHeaders: {
        Authorization: `Bearer ${access}`
      }
    });

    return next(requeteAuthentifiee);
  }

  return next(req);
};
