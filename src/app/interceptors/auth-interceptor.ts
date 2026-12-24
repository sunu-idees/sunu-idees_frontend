import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth';
import { environment } from '../../environments/environment';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';


export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Récupérer le service d'authentification.
  const authService = inject(AuthService);

  const router = inject(Router);
  const profilInitial = authService.profil();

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

    return next(requeteAuthentifiee).pipe(

  catchError((erreur: HttpErrorResponse) => {

    // Traiter uniquement les erreurs d'authentification.
    if (
      erreur.status !== 401 ||
      !profilInitial ||
      authService.profil() !== profilInitial
    ) {
      return throwError(() => erreur);
    }

    const tokenActuel = authService.accessToken();

    // Réutiliser un token déjà renouvelé par une autre requête.
    if (tokenActuel && tokenActuel !== access) {
      return next(req.clone({
        setHeaders: {
          Authorization: `Bearer ${tokenActuel}`
        }
      }));
    }

    // Demander un nouveau token d'accès.
    return authService.renouvelerToken().pipe(

      catchError((erreurRefresh: HttpErrorResponse) => {

        // La session a expiré ou a été révoquée.
        if (
          erreurRefresh.status === 401 &&
          authService.profil() === profilInitial
        ) {
          authService.viderSession();
          router.navigateByUrl('/connexion', {
            replaceUrl: true
          });
        }

        return throwError(() => erreurRefresh);
      }),

      // Rejouer la requête initiale avec le nouveau token.
      switchMap((reponse) => {

        if (authService.profil() !== profilInitial) {
          return throwError(() => erreur);
        }

        const nouvelleRequete = req.clone({
          setHeaders: {
            Authorization: `Bearer ${reponse.access}`
          }
        });

        return next(nouvelleRequete);
      })
    );
  })
);
  }

  return next(req);
};
