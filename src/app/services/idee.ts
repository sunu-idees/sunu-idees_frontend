import { Service, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Idee, CreationIdee, ModificationIdee, PaginationIdees } from '../models/idee.model';


@Service()
export class IdeeService {
    private readonly http = inject(HttpClient);

    // Adresse de l'API de gestion des idées.
    private readonly apiUrl = `${environment.apiUrl}/idees/`;

    /** Récupère les idées paginées selon les filtres sélectionnés. */
    getIdees(
        page: number = 1, 
        categorieId: number | null = null, 
        archivee: boolean = false
    ): Observable<PaginationIdees> {

        // Définir les paramètres de pagination et d'archivage.
        let params = new HttpParams()
            .set('page', page)
            .set('archivee', archivee);

        // Ajouter le filtre uniquement si une catégorie est sélectionnée.
        if (categorieId !== null) {
            params = params.set('categorie', categorieId);
        }

        return this.http.get<PaginationIdees>(this.apiUrl, { params });
    }

    /** Récupère les idées de l'utilisateur connecté. */
    getMesIdees(
    page: number = 1,
    archivee: boolean | null = null
    ): Observable<PaginationIdees> {

    let params = new HttpParams().set('page', page);

    // Ajouter le filtre uniquement pour les idées actives ou archivées.
    if (archivee !== null) {
        params = params.set('archivee', archivee);
    }

    return this.http.get<PaginationIdees>(
        `${environment.apiUrl}/mes-idees/`,
        { params }
    );
    }

    /** Publie une nouvelle idée avec une catégorie manuelle ou automatique. */
    creerIdee(donnees: CreationIdee): Observable<Idee> {
    return this.http.post<Idee>(this.apiUrl, donnees);
    }

    /** Ajoute un like à une idée active. */
    ajouterLike(ideeId: number): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
        `${this.apiUrl}${ideeId}/like/`,
        null
    );
    }

    /** Retire le like de l'utilisateur connecté sur une idée. */
    retirerLike(ideeId: number): Observable<void> {
    return this.http.delete<void>(
        `${this.apiUrl}${ideeId}/like/`
    );
    }

    /** Modifie partiellement une idée active appartenant à l'utilisateur. */
    modifierIdee(
    ideeId: number,
    donnees: ModificationIdee
    ): Observable<Idee> {
    return this.http.patch<Idee>(
        `${this.apiUrl}${ideeId}/`,
        donnees
    );
    }

    /** Supprime une idée active appartenant à l'utilisateur. */
    supprimerIdee(ideeId: number): Observable<void> {
    return this.http.delete<void>(
        `${this.apiUrl}${ideeId}/`
    );
    }
}
