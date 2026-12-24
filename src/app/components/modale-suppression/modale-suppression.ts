import {
  Component, inject, signal, output,
  viewChild, ElementRef
} from '@angular/core';

import { Idee } from '../../models/idee.model';
import { IdeeService } from '../../services/idee';
import { AuthService } from '../../services/auth';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

@Component({
  imports: [],
  selector: 'app-modale-suppression',
  templateUrl: './modale-suppression.html',
})
export class ModaleSuppression {
  private readonly ideeService = inject(IdeeService);
  private readonly authService = inject(AuthService);

  private readonly profil = this.authService.profil;

  // Référence vers la modale de confirmation.
  private readonly modale =
    viewChild.required<ElementRef<HTMLDialogElement>>(
      'modaleSuppression'
    );

  // Informer le parent après une suppression réussie.
  readonly ideeSupprimee = output<number>();

  // Gestion de la suppression.
  protected readonly ideeASupprimer = signal<Idee | null>(null);
  protected readonly suppressionEnCours = signal(false);
  protected readonly erreurSuppression = signal('');

  /** Ouvre la confirmation de suppression. */
  ouvrir(idee: Idee): void {
    if (!this.profil() || !idee.est_auteur || idee.archivee) {
      return;
    }

    this.ideeASupprimer.set(idee);
    this.erreurSuppression.set('');
    this.modale().nativeElement.showModal();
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
      modale.close();

      // Transmettre l'identifiant de l'idée supprimée au parent.
      this.ideeSupprimee.emit(idee.id);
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
}
