import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { IdeeService } from '../../services/idee';
import { Idee } from '../../models/idee.model';
import { forkJoin, finalize } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { IdeeCard } from '../../components/idee-card/idee-card';
import { AuthService } from '../../services/auth';
import { ModaleIdee } from '../../components/modale-idee/modale-idee';
import { GestionLikesService } from '../../services/gestion-likes';
import { IdeeForm } from '../../components/idee-form/idee-form';
import { ModaleSuppression } from '../../components/modale-suppression/modale-suppression';
import { Pagination } from '../../components/pagination/pagination';

@Component({
  imports: [IdeeCard, ModaleIdee, IdeeForm, ModaleSuppression, Pagination],
  selector: 'app-mes-idees',
  templateUrl: './mes-idees.html',
})
export class MesIdees implements OnInit {
  private readonly ideeService = inject(IdeeService);

  private readonly gestionLikes = inject(GestionLikesService);

  protected readonly likesEnCours = this.gestionLikes.likesEnCours;
  protected readonly erreurLike = this.gestionLikes.erreurLike;

  protected readonly profil = inject(AuthService).profil;

  // Liste des idées de l'utilisateur connecté.
  protected readonly idees = signal<Idee[]>([]);

  // Filtre actif : null = toutes, false = actives, true = archivées.
  protected readonly filtreActif = signal<boolean | null>(null);

  // Compteurs des idées.
  protected readonly totalIdees = signal(0);
  protected readonly totalActives = signal(0);

  // Calcul automatique du nombre d'idées archivées.
  protected readonly totalArchivees = computed(() =>
    this.totalIdees() - this.totalActives()
  );

  // Pagination.
  protected readonly pageActuelle = signal(1);
  protected readonly taillePage = 4;

  // Nombre d'idées correspondant à l'onglet sélectionné.
protected readonly totalFiltre = computed(() => {
  switch (this.filtreActif()) {
    case true:
      return this.totalArchivees();

    case false:
      return this.totalActives();

    default:
      return this.totalIdees();
  }
});

// Calculer le nombre de pages du filtre actif.
protected readonly nombrePages = computed(() =>
  Math.ceil(this.totalFiltre() / this.taillePage)
);

  // Gestion du chargement et des erreurs.
  protected readonly chargement = signal(false);
  protected readonly erreur = signal('');

  ngOnInit(): void {
  this.chargerMesIdees();
}

/** Récupère simultanément les idées et leurs compteurs. */
private chargerMesIdees(): void {
  this.chargement.set(true);
  this.erreur.set('');

  forkJoin({
    toutes: this.ideeService.getMesIdees(),
    actives: this.ideeService.getMesIdees(1, false)
  })
    .pipe(
      finalize(() => this.chargement.set(false))
    )
    .subscribe({
      next: ({ toutes, actives }) => {
        // Afficher toutes les idées au démarrage.
        this.idees.set(toutes.results);

        // Actualiser les compteurs.
        this.totalIdees.set(toutes.count);
        this.totalActives.set(actives.count);
      },

      error: (erreur: HttpErrorResponse) => {
        if (erreur.status === 401) {
          this.erreur.set('Veuillez vous connecter pour accéder à vos idées.');
        } else if (erreur.status === 0) {
          this.erreur.set('Impossible de contacter le serveur.');
        } else {
          this.erreur.set('Impossible de récupérer vos idées.');
        }
      }
    });
}

/** Filtre les idées selon l'onglet sélectionné. */
protected changerFiltre(archivee: boolean | null): void {
  if (this.chargement() || this.filtreActif() === archivee) {
    return;
  }

  this.chargerPage(1, archivee);
}

/** Charge une page en conservant le filtre sélectionné. */
private chargerPage(
  page: number,
  archivee: boolean | null = this.filtreActif()
): void {
  this.chargement.set(true);
  this.erreur.set('');

  this.ideeService.getMesIdees(page, archivee)
    .pipe(
      finalize(() => this.chargement.set(false))
    )
    .subscribe({
      next: (donnees) => {
        this.idees.set(donnees.results);
        this.pageActuelle.set(page);
        this.filtreActif.set(archivee);
      },

      error: (erreur: HttpErrorResponse) => {
        if (erreur.status === 401) {
          this.erreur.set('Veuillez vous reconnecter.');
        } else if (erreur.status === 0) {
          this.erreur.set('Impossible de contacter le serveur.');
        } else {
          this.erreur.set('Impossible de charger vos idées.');
        }
      }
    });
}

/** Navigue vers une autre page. */
protected changerPage(page: number): void {
  if (
    page < 1 ||
    page > this.nombrePages() ||
    page === this.pageActuelle() ||
    this.chargement()
  ) {
    return;
  }

  this.chargerPage(page);
}

  /** Ajoute ou retire un like sur une idée personnelle. */
  protected basculerLike(idee: Idee): void {
    this.gestionLikes.basculerLike(idee, this.idees);
  }

  /** Actualise la carte après une modification réussie. */
protected actualiserIdee(ideeModifiee: Idee): void {
  this.idees.update(liste =>
    liste.map(idee =>
      idee.id === ideeModifiee.id ? ideeModifiee : idee
    )
  );
}

/** Retire l'idée supprimée et actualise les compteurs. */
protected retirerIdee(ideeId: number): void {
  const page = this.pageActuelle();
  const pageSuivanteExiste = page < this.nombrePages();
  this.idees.update(liste =>
    liste.filter(idee => idee.id !== ideeId)
  );

  // Seules les idées actives peuvent être supprimées.
  this.totalIdees.update(total => Math.max(0, total - 1));
  this.totalActives.update(total => Math.max(0, total - 1));

  // Revenir à la page précédente si la dernière disparaît.
if (page > 1 && page > this.nombrePages()) {
  this.chargerPage(page - 1);
  return;
}

// Compléter la page avec une idée de la page suivante.
if (pageSuivanteExiste) {
  this.chargerPage(page);
}
}

}
