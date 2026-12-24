import { Component, inject, signal, computed, effect, linkedSignal, viewChild } from '@angular/core';
import { IdeeService } from '../../services/idee';
import { Idee } from '../../models/idee.model';
import { IdeeCard } from '../idee-card/idee-card';
import { RouterLink } from '@angular/router';
import { CategorieService } from '../../services/categorie';
import { Subscription, Observable, finalize } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { obtenirCouleurCategorie } from '../../utils/couleur-categorie';
import { AuthService } from '../../services/auth';
import { IdeeForm } from '../idee-form/idee-form';



@Component({
  imports: [IdeeCard, RouterLink, IdeeForm],
  selector: 'app-idee-list',
  templateUrl: './idee-list.html',
})
export class IdeeList {
  private readonly ideeService = inject(IdeeService);
  private readonly categorieService = inject(CategorieService);

  private readonly authService = inject(AuthService);

  // Profil de l'utilisateur actuellement connecté.
  protected readonly profil = this.authService.profil;

  // Liste des idées de la page actuelle.
  protected readonly idees = signal<Idee[]>([]);

  // Identifiant de l'idée actuellement consultée.
  protected readonly ideeSelectionneeId = signal<number | null>(null);

  // Accéder au formulaire de création et de modification des idées.
  protected readonly formulaireIdee = viewChild(IdeeForm);

  // Récupérer automatiquement la version actuelle de l'idée.
  protected readonly ideeSelectionnee = computed(() =>
    this.idees().find(
      idee => idee.id === this.ideeSelectionneeId()
    ) ?? null
  );

  // Détermine la couleur de la catégorie dans la modale.
  protected readonly couleurCategorie = computed(() =>
    obtenirCouleurCategorie(this.ideeSelectionnee()?.categorie.nom ?? '')
  );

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

  // Génère les numéros de page à afficher.
  protected readonly pages = computed(() =>
    Array.from({ length: this.nombrePages() }, (_, index) => index + 1)
  );

  // Gestion du chargement et des erreurs.
  protected readonly chargement = signal(false);
  protected readonly erreur = signal('');

  // Identifiants des idées dont le like est en cours de traitement.
  protected readonly likesEnCours = signal<number[]>([]);

  // Message d'erreur lié aux likes.
  protected readonly erreurLike = signal('');

  // Idée sélectionnée pour la suppression.
  protected readonly ideeASupprimer = signal<Idee | null>(null);

  // Gestion de la suppression.
  protected readonly suppressionEnCours = signal(false);
  protected readonly erreurSuppression = signal('');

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

    /** Actualise la carte après la modification d'une idée. */
protected actualiserIdee(ideeModifiee: Idee): void {
  const categorie = this.categorieService.categorieSelectionnee();

  // Retirer la carte si elle ne correspond plus au filtre actif.
  if (categorie !== null && ideeModifiee.categorie.id !== categorie) {
    if (this.idees().some(idee => idee.id === ideeModifiee.id)) {
      this.idees.update(liste =>
        liste.filter(idee => idee.id !== ideeModifiee.id)
      );

      this.totalIdees.update(total => total - 1);
    }
    return;
  }

  // Remplacer uniquement l'idée modifiée.
  this.idees.update(liste =>
    liste.map(idee =>
      idee.id === ideeModifiee.id ? ideeModifiee : idee
    )
  );
}

    /** Ajoute ou retire un like selon son état actuel. */
  protected basculerLike(idee: Idee): void {

    // Vérifier les permissions et empêcher les doubles clics.
    if (
      !this.profil() ||
      idee.archivee ||
      this.likesEnCours().includes(idee.id)
    ) {
      return;
    }

    this.erreurLike.set('');

    // Marquer cette idée comme étant en cours de traitement.
    this.likesEnCours.update(ids => [...ids, idee.id]);

    // Choisir la requête selon l'état actuel du like.
    const requete: Observable<unknown> = idee.a_like
      ? this.ideeService.retirerLike(idee.id)
      : this.ideeService.ajouterLike(idee.id);

    requete
      .pipe(
        finalize(() => {
          // Réactiver le bouton après la requête.
          this.likesEnCours.update(ids =>
            ids.filter(id => id !== idee.id)
          );
        })
      )
      .subscribe({
        next: () => {
          // Actualiser uniquement l'idée concernée.
          this.idees.update(liste =>
            liste.map(publication => {
              if (publication.id !== idee.id) {
                return publication;
              }

              return {
                ...publication,
                a_like: !idee.a_like,
                nombre_likes: Math.max(
                  0,
                  publication.nombre_likes + (idee.a_like ? -1 : 1)
                )
              };
            })
          );
        },

        error: (erreur: HttpErrorResponse) => {
          if (erreur.status === 401) {
            this.erreurLike.set(
              'Votre session a expiré. Veuillez vous reconnecter.'
            );
          } else if (erreur.status === 400) {
            this.erreurLike.set('Vous avez déjà liké cette idée.');
          } else if (erreur.status === 404) {
            this.erreurLike.set(
              'Cette idée ou ce like n’est plus disponible.'
            );
          } else {
            this.erreurLike.set(
              'Impossible de modifier le like. Veuillez réessayer.'
            );
          }
        }
      });
  }

    /** Affiche le contenu intégral de l'idée sélectionnée. */
    protected ouvrirModale(idee: Idee, modale: HTMLDialogElement): void {
    this.ideeSelectionneeId.set(idee.id);
    this.erreurLike.set('');
    modale.showModal();
  }

  /** Ouvre la fenêtre de confirmation de suppression. */
  protected ouvrirSuppression(
    idee: Idee,
    modale: HTMLDialogElement
  ): void {
    if (!this.profil() || !idee.est_auteur || idee.archivee) {
      return;
    }

    this.ideeASupprimer.set(idee);
    this.erreurSuppression.set('');
    modale.showModal();
  }

  /** Supprime définitivement l'idée sélectionnée. */
protected confirmerSuppression(modale: HTMLDialogElement): void {
  const idee = this.ideeASupprimer();

  // Vérifier les permissions et empêcher les doubles clics.
  if (
    !idee ||
    !this.profil() ||
    !idee.est_auteur ||
    idee.archivee ||
    this.suppressionEnCours()
  ) {
    return;
  }

  this.suppressionEnCours.set(true);
  this.erreurSuppression.set('');

  this.ideeService.supprimerIdee(idee.id)
    .pipe(
      finalize(() => this.suppressionEnCours.set(false))
    )
    .subscribe({
      next: () => {
        // Fermer la modale après confirmation du backend.
        modale.close();

        // Quitter le mode modification si nécessaire.
        this.formulaireIdee()?.quitterEditionSiSupprimee(idee.id);

        // Actualiser les cartes et la pagination.
        this.retirerIdeeDuMur(idee.id);
      },

      error: (erreur: HttpErrorResponse) => {
        if (erreur.status === 401) {
          this.erreurSuppression.set(
            'Votre session a expiré. Veuillez vous reconnecter.'
          );
        } else if (erreur.status === 403) {
          this.erreurSuppression.set(
            'Vous ne pouvez pas supprimer cette idée.'
          );
        } else if (erreur.status === 404) {
          this.erreurSuppression.set(
            'Cette idée n’existe plus.'
          );
        } else if (erreur.status === 0) {
          this.erreurSuppression.set(
            'Impossible de contacter le serveur.'
          );
        } else {
          this.erreurSuppression.set(
            'Impossible de supprimer cette idée.'
          );
        }
      }
    });
}

/** Retire une idée du mur et ajuste la pagination. */
private retirerIdeeDuMur(ideeId: number): void {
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
