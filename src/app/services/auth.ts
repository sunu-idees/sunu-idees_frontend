import { Service, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, throwError, switchMap, finalize, catchError, of, shareReplay } from 'rxjs';
import { environment } from '../../environments/environment';
import { Inscription, ReponseInscription } from '../models/inscription.model';
import { Connexion, ReponseConnexion, ReponseCsrf } from '../models/connexion.model';
import { Profil } from '../models/profil.model';


@Service()
export class AuthService {
    private readonly http = inject(HttpClient);

    // URL de base des endpoints d'authentification.
    private readonly apiUrl = `${environment.apiUrl}/auth`;

    // Conserve en mémoire les tokens de l'utilisateur connecté.
    private readonly tokens = signal<ReponseConnexion | null>(null);

    // Partager le renouvellement entre plusieurs requêtes simultanées.
    private renouvellementEnCours$: Observable<ReponseConnexion> | null = null;

    // Expose le token d'accès en lecture seule à l'intercepteur.
    readonly accessToken = computed(() => {
    return this.tokens()?.access ?? null;
    });

    // Informations de l'utilisateur connecté.
    private readonly profilInterne = signal<Profil | null>(null);

    // Expose le profil en lecture seule aux composants.
    readonly profil = this.profilInterne.asReadonly();

    // Indique si un token d'accès est disponible en mémoire.
    readonly tokensPresents = computed(() => {
    return Boolean(this.accessToken());
    });

    /** Envoie une requête POST protégée par un token CSRF. */
    private postAvecCsrf<T>(
    action: 'login' | 'refresh' | 'logout',
    donnees: Connexion | null = null
    ): Observable<T> {

    // Récupérer le token CSRF auprès de Django.
    return this.http.get<ReponseCsrf>(
        `${this.apiUrl}/csrf/`,
        { withCredentials: true, timeout: 8000 }
    ).pipe(
        // Envoyer la requête avec les cookies et le token CSRF.
        switchMap((reponse) =>
        this.http.post<T>(
            `${this.apiUrl}/${action}/`,
            donnees,
            {
            withCredentials: true,
            timeout: 8000,
            headers: {
                'X-CSRFToken': reponse.csrfToken
            }
            }
        )
        )
    );
    }

    /** Envoie les informations d'inscription au backend. */
    inscrire(donnees: Inscription): Observable<ReponseInscription> {
    return this.http.post<ReponseInscription>(
        `${this.apiUrl}/register/`,
        donnees
    );
    }

    /** Authentifie l'utilisateur et récupère les tokens JWT. */
    connecter(donnees: Connexion): Observable<Profil> {
        return this.postAvecCsrf<ReponseConnexion>('login', donnees).pipe(
            tap((reponse) => {
            this.tokens.set(reponse);
            }),
            // Récupérer le profil après l'enregistrement des tokens.
            switchMap(() => this.getProfil()),

            // Conserver le profil ou nettoyer la session en cas d'échec.
            tap({
            next: (profil) => {
                this.profilInterne.set(profil);
            },
            error: () => {
                this.tokens.set(null);
                this.profilInterne.set(null);
            }
            })
        );
    }

    /** Renouvelle le token d'accès sans multiplier les requêtes. */
    renouvelerToken(): Observable<ReponseConnexion> {

    // Réutiliser le renouvellement déjà en cours.
    if (this.renouvellementEnCours$) {
        return this.renouvellementEnCours$;
    }

    const tokensAvant = this.tokens();

    this.renouvellementEnCours$ =
        this.postAvecCsrf<ReponseConnexion>('refresh').pipe(

        // Éviter de restaurer une session déjà fermée.
        tap((reponse) => {
            if (this.tokens() === tokensAvant) {
            this.tokens.set(reponse);
            }
        }),

        // Libérer la propriété après la requête.
        finalize(() => {
            this.renouvellementEnCours$ = null;
        }),

        // Partager la réponse entre les requêtes en attente.
        shareReplay({ bufferSize: 1, refCount: false })
        );

    return this.renouvellementEnCours$;
    }

    /** Restaure la session au démarrage de l'application. */
    restaurerSession(): Observable<Profil | null> {
    return this.renouvelerToken().pipe(

        // Récupérer le profil avec le nouveau token d'accès.
        switchMap(() => this.getProfil()),

        // Enregistrer le profil dans le signal.
        tap((profil) => {
        this.profilInterne.set(profil);
        }),

        // Permettre l'accès au mur public sans session valide.
        catchError((erreur) => {
        this.tokens.set(null);
        this.profilInterne.set(null);

        if (erreur.status !== 401) {
            console.warn('Impossible de restaurer la session.');
        }

        return of(null);
        })
    );
    }

    /** Récupère le profil de l'utilisateur connecté. */
    getProfil(): Observable<Profil> {
    if (!this.accessToken()) {
        return throwError(() => new Error("Token d'accès absent."));
    }

    return this.http.get<Profil>(
        `${this.apiUrl}/profile/`,
        { timeout: 8000 }
    );
    }

    /** Supprime les informations de session conservées en mémoire. */
    viderSession(): void {
    this.tokens.set(null);
    this.profilInterne.set(null);
    }

    /** Révoque le refresh token et nettoie la session locale. */
    deconnecter(): Observable<unknown> {
    return this.postAvecCsrf<unknown>('logout').pipe(
        finalize(() => this.viderSession())
    );
    }
}
