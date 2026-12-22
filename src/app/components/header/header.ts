import { Component, inject, signal, OnInit } from '@angular/core';
import { Router, RouterLink, isActive } from '@angular/router';
import { CategorieService } from '../../services/categorie';
import { Categorie } from '../../models/categorie.model';

@Component({
  imports: [RouterLink],
  selector: 'app-header',
  templateUrl: './header.html',
})
export class Header implements OnInit {
  private readonly categorieService = inject(CategorieService);

  private readonly router = inject(Router);

  // Vérifie si l'utilisateur se trouve sur le mur des idées.
  protected readonly surLeMur = isActive('/', this.router, {
    paths: 'exact'
  });

  // Liste réactive des catégories récupérées depuis le backend.
  protected readonly categories = signal<Categorie[]>([]);

  // Indique si la récupération des catégories est en cours.
  protected readonly chargement = signal(true);

  // Message d'erreur en cas d'échec de récupération des catégories.
  protected readonly erreurCategories = signal('');

  /** Charge les catégories dès l'initialisation du composant. */
  ngOnInit(): void {
    this.categorieService.getCategories().subscribe({
      next: (donnees) => {
        this.categories.set(donnees);
        this.chargement.set(false);
      },
      error: (erreur) => {
        console.error('Erreur de chargement des catégories', erreur);
        this.chargement.set(false);
        this.erreurCategories.set('Impossible de charger les catégories.');
      }
    });
  }

  /** Met à jour la catégorie sélectionnée pour filtrer les idées. */
  protected changerCategorie(valeur: string): void {
    const categorieId = valeur === '' ? null : Number(valeur);

    this.categorieService.categorieSelectionnee.set(categorieId);
  }
}
