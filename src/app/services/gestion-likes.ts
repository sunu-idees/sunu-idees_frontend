import { Service, inject, signal, WritableSignal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, finalize } from 'rxjs';
import { IdeeService } from './idee';
import { AuthService } from './auth';
import { Idee } from '../models/idee.model';

@Service()
export class GestionLikesService {
    private readonly ideeService = inject(IdeeService);
    private readonly authService = inject(AuthService);

    private readonly profil = this.authService.profil;

    // Identifiants des idées en cours de traitement.
    readonly likesEnCours = signal<number[]>([]);

    // Message d'erreur lié aux likes.
    readonly erreurLike = signal('');

    /** Ajoute ou retire un like selon son état actuel. */
  basculerLike(
    idee: Idee,
    idees: WritableSignal<Idee[]>
    ): void {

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
          idees.update(liste =>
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
              'Cette idée ou ce like n\'est plus disponible.'
            );
          } else {
            this.erreurLike.set(
              'Impossible de modifier le like. Veuillez réessayer.'
            );
          }
        }
      });
  }
}
