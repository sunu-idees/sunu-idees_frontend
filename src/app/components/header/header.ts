import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { Router, RouterLink, isActive } from '@angular/router';
import { CategorieService } from '../../services/categorie';
import { AuthService } from '../../services/auth';
import { MenuProfil } from '../menu-profil/menu-profil';


@Component({
  imports: [RouterLink, MenuProfil],
  selector: 'app-header',
  templateUrl: './header.html',
})
export class Header implements OnInit {
  private readonly categorieService = inject(CategorieService);

  private readonly authService = inject(AuthService);

  // Profil de l'utilisateur actuellement connecté.
  protected readonly profil = this.authService.profil;

  private readonly router = inject(Router);

  // Vérifie si l'utilisateur se trouve sur le mur des idées.
  protected readonly surLeMur = isActive('/', this.router, {
    paths: 'exact'
  });

  // Vérifie si l'utilisateur consulte son espace personnel.
  protected readonly surMesIdees = isActive('/mes-idees', this.router, {
    paths: 'exact'
  });

  // Liste réactive des catégories récupérées depuis le backend.
  protected readonly categories = this.categorieService.categories;

  // Indique si la récupération des catégories est en cours.
  protected readonly chargement = signal(true);

  // Message d'erreur en cas d'échec de récupération des catégories.
  protected readonly erreurCategories = signal('');

  /** Génère les initiales à partir du profil de l'utilisateur connecté. */
  protected readonly initiales = computed(() => {
    const profil = this.authService.profil();

    if (!profil) {
      return '';
    }

    const prenom = profil.first_name.trim().charAt(0);
    const nom = profil.last_name.trim().charAt(0);

    return (prenom + nom).toUpperCase();
  });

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
