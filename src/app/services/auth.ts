import { Service, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, throwError, switchMap, finalize, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { Inscription, ReponseInscription } from '../models/inscription.model';
import { Connexion, ReponseConnexion } from '../models/connexion.model';
import { Profil } from '../models/profil.model';


@Service()
export class AuthService {
    private readonly http = inject(HttpClient);

    // URL de base des endpoints d'authentification.
    private readonly apiUrl = `${environment.apiUrl}/auth`;

    // Conserve en mémoire les tokens de l'utilisateur connecté.
    private readonly tokens = signal<ReponseConnexion | null>(null);

    // Expose le token d'accès en lecture seule à l'intercepteur.
    readonly accessToken = computed(() => {
    return this.tokens()?.access ?? null;
    });

    // Informations de l'utilisateur connecté.
    private readonly profilInterne = signal<Profil | null>(null);

    // Expose le profil en lecture seule aux composants.
    readonly profil = this.profilInterne.asReadonly();

    // Indique si les deux tokens JWT sont disponibles en mémoire.
    readonly tokensPresents = computed(() => {
    const tokens = this.tokens();
    return Boolean(tokens?.access && tokens?.refresh);
    });

    /** Envoie les informations d'inscription au backend. */
    inscrire(donnees: Inscription): Observable<ReponseInscription> {
    return this.http.post<ReponseInscription>(
        `${this.apiUrl}/register/`,
        donnees
    );
    }

    /** Authentifie l'utilisateur et récupère les tokens JWT. */
    connecter(donnees: Connexion): Observable<Profil> {
        return this.http.post<ReponseConnexion>(
            `${this.apiUrl}/login/`,
            donnees
        ).pipe(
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

    /** Récupère le profil de l'utilisateur connecté. */
    getProfil(): Observable<Profil> {
    if (!this.accessToken()) {
        return throwError(() => new Error("Token d'accès absent."));
    }

    return this.http.get<Profil>(
        `${this.apiUrl}/profile/`
    );
    }

    /** Déconnecte l'utilisateur et nettoie la session locale. */
    deconnecter(): Observable<unknown> {
    const refresh = this.tokens()?.refresh;

    // Demander au backend de révoquer le refresh token.
    const requete = refresh
        ? this.http.post<unknown>(
            `${this.apiUrl}/logout/`,
            { refresh },
            { timeout: 8000 }
        )
        : of(null);

    return requete.pipe(
        finalize(() => {
        // Supprimer les tokens et le profil en mémoire.
        this.tokens.set(null);
        this.profilInterne.set(null);
        })
    );
    }
}
