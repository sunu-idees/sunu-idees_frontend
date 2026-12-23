import { HttpClient } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { environment } from '../../environments/environment';
import { Categorie } from '../models/categorie.model';
import { Observable } from 'rxjs';


@Service()
export class CategorieService {
    private readonly http = inject(HttpClient);

    // Adresse de l'API permettant de récupérer les catégories.
    private readonly apiUrl = `${environment.apiUrl}/categories/`;

    // Catégorie sélectionnée dans le Header pour filtrer les idées.
    readonly categorieSelectionnee = signal<number | null>(null);

    // Liste des catégories partagée entre le header et le formulaire.
    readonly categories = signal<Categorie[]>([]);

    // Récupère toutes les catégories actives depuis le backend.
    getCategories(): Observable<Categorie[]> {
    return this.http.get<Categorie[]>(this.apiUrl);
    }

}
