import { Component, inject, signal, computed, effect, linkedSignal, viewChild } from '@angular/core';
import { IdeeService } from '../../services/idee';
import { Idee } from '../../models/idee.model';
import { IdeeCard } from '../idee-card/idee-card';
import { RouterLink } from '@angular/router';
import { CategorieService } from '../../services/categorie';
import { Subscription, finalize } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService } from '../../services/auth';
import { IdeeForm } from '../idee-form/idee-form';
import { ModaleIdee } from '../modale-idee/modale-idee';
import { GestionLikesService } from '../../services/gestion-likes';
import { ModaleSuppression } from '../modale-suppression/modale-suppression';
import { Pagination } from '../pagination/pagination';


@Component({
  imports: [IdeeCard, RouterLink, IdeeForm, ModaleIdee, ModaleSuppression, Pagination],
  selector: 'app-idee-list',
  templateUrl: './idee-list.html',
})
export class IdeeList {
  private readonly ideeService = inject(IdeeService);
  private readonly gestionLikes = inject(GestionLikesService);
  private readonly categorieService = inject(CategorieService);

  private readonly authService = inject(AuthService);

  // Profil de l'utilisateur actuellement connecté.
  protected readonly profil = this.authService.profil;

  // Liste des idées de la page actuelle.
  protected readonly idees = signal<Idee[]>([]);

  // Accéder au formulaire de création et de modification des idées.
  protected readonly formulaireIdee = viewChild(IdeeForm);

  // Nombre total d'idées correspondant aux filtres.
  protected readonly totalIdees = signal(0);

  // false : idées actives, true : idées archivées.
  protected readonly afficherArchivees = signal(false);

  // Permet de demander une nouvelle récupération des idées.
  private readonly actualisation = signal(0);

  // Revenir à la première page lors d'un changement de catégorie.
  protected readonly pageActuelle = linkedSignal({
    source: () => ({
  categorie: this.categorieService.categorieSelectionnee(),
  archivee: this.afficherArchivees()
}),
    computation: () => 1
  });

  // Nombre d'idées par page défini dans le backend Django.
  protected readonly taillePage = 4;

  // Calcul automatique du nombre total de pages.
  protected readonly nombrePages = computed(() =>
    Math.ceil(this.totalIdees() / this.taillePage)
  );

  // Gestion du chargement et des erreurs.
  protected readonly chargement = signal(false);
  protected readonly erreur = signal('');

  protected readonly likesEnCours = this.gestionLikes.likesEnCours;
  protected readonly erreurLike = this.gestionLikes.erreurLike;

  constructor() {
      // Recharger les idées lorsque la page ou la catégorie change.
      effect((onCleanup) => {
        // Surveiller les demandes d'actualisation du mur.
        this.actualisation();
        const abonnement = this.chargerIdees();

        // Annuler la requête précédente si nécessaire.
        onCleanup(() => abonnement.unsubscribe());
      });
  }

  /** Récupère les idées de la page sélectionnée. */
  protected chargerIdees(): Subscription {
    this.chargement.set(true);
    this.erreur.set('');

    return this.ideeService.getIdees(
    this.pageActuelle(),
    this.categorieService.categorieSelectionnee(),
    this.afficherArchivees()
  ).subscribe({
      next: (donnees) => {
        this.idees.set(donnees.results);
        this.totalIdees.set(donnees.count);
        this.chargement.set(false);
      },
      error: (erreur) => {
        console.error('Erreur de chargement des idées', erreur);
        this.erreur.set('Impossible de charger les idées.');
        this.chargement.set(false);
      }
    });
  }

  /** Charge les idées correspondant à la page demandée. */
  protected changerPage(page: number): void {
      // Empêcher une navigation invalide ou inutile.
      if (
        page < 1 ||
        page > this.nombrePages() ||
        page === this.pageActuelle() ||
        this.chargement()
      ) {
        return;
      }

      this.pageActuelle.set(page);

    }

    /** Actualise le mur après la publication d'une idée. */
    protected actualiserMur(): void {
      // Afficher les idées actives après une nouvelle publication.
      if (this.afficherArchivees()) {
        this.afficherArchivees.set(false);
        return;
      }

      // Revenir à la première page si nécessaire.
      if (this.pageActuelle() !== 1) {
        this.pageActuelle.set(1);
        return;
      }

      // Forcer une actualisation si nous sommes déjà en page 1.
      this.actualisation.update(valeur => valeur + 1);
    }

    /** Actualise le mur après la modification d'une idée. */
protected actualiserIdee(ideeModifiee: Idee): void {
  const categorie = this.categorieService.categorieSelectionnee();

  // Vérifier si l'idée ne correspond plus au filtre actif.
  if (categorie !== null && ideeModifiee.categorie.id !== categorie) {

    // Retirer uniquement une idée présente sur la page actuelle.
    if (this.idees().some(idee => idee.id === ideeModifiee.id)) {
      this.retirerIdeeDeLaListe(ideeModifiee.id);
    }

    return;
  }

  // Actualiser uniquement la carte modifiée.
  this.idees.update(liste =>
    liste.map(idee =>
      idee.id === ideeModifiee.id ? ideeModifiee : idee
    )
  );
}

  /** Délègue la gestion du like au service partagé. */
  protected basculerLike(idee: Idee): void {
    this.gestionLikes.basculerLike(idee, this.idees);
  }


/** Retire une idée du mur et ajuste la pagination. */
protected retirerIdeeDuMur(ideeId: number): void {
  this.formulaireIdee()?.quitterEditionSiSupprimee(ideeId);
    this.retirerIdeeDeLaListe(ideeId);
}

/** Retire une idée de la liste et ajuste la pagination. */
private retirerIdeeDeLaListe(ideeId: number): void {
  const page = this.pageActuelle();
  const pageSuivanteExiste = page < this.nombrePages();

  // Retirer la carte supprimée.
  this.idees.update(liste =>
    liste.filter(idee => idee.id !== ideeId)
  );

  // Mettre à jour le nombre total d'idées.
  this.totalIdees.update(total => Math.max(0, total - 1));

  // Revenir à la page précédente si la dernière page disparaît.
  if (page > 1 && page > this.nombrePages()) {
    this.pageActuelle.set(page - 1);
    return;
  }

  // Compléter la page avec les idées de la page suivante.
  if (pageSuivanteExiste) {
    this.actualisation.update(valeur => valeur + 1);
  }
}

}
