import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Inscription, ReponseInscription } from '../models/inscription.model';


@Service()
export class AuthService {
    private readonly http = inject(HttpClient);

    // URL de base des endpoints d'authentification.
    private readonly apiUrl = `${environment.apiUrl}/auth`;

    /** Envoie les informations d'inscription au backend. */
    inscrire(donnees: Inscription): Observable<ReponseInscription> {
    return this.http.post<ReponseInscription>(
        `${this.apiUrl}/register/`,
        donnees
    );
    }
}
