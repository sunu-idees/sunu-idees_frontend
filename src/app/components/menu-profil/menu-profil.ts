import { Component, inject, input, signal, ElementRef } from '@angular/core';
import { AuthService } from '../../services/auth';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

@Component({
  imports: [],
  host: {
    '(document:click)': 'fermerSiExterieur($event)',
    '(document:focusin)': 'fermerSiExterieur($event)'
  },
  selector: 'app-menu-profil',
  templateUrl: './menu-profil.html',
})
export class MenuProfil {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly element = inject(ElementRef<HTMLElement>);

  // Récupérer le profil de l'utilisateur connecté.
  protected readonly profil = this.authService.profil;

  // Recevoir les initiales calculées dans le Header.
  readonly initiales = input.required<string>();

  // Gérer l'ouverture et la fermeture du menu.
  protected readonly menuOuvert = signal(false);

  // Empêcher plusieurs demandes de déconnexion simultanées.
  protected readonly deconnexionEnCours = signal(false);

  // Afficher une erreur lorsque la déconnexion échoue.
  protected readonly erreurDeconnexion = signal('');

  /** Inverse l'état du menu. */
  protected basculerMenu(): void {
    this.menuOuvert.update(ouvert => !ouvert);
  }

  /** Ferme le menu lorsque l'utilisateur clique à l'extérieur. */
  protected fermerSiExterieur(event: Event): void {
    if (
      this.menuOuvert() &&
      event.target instanceof Node &&
      !this.element.nativeElement.contains(event.target)
    ) {
      this.menuOuvert.set(false);
    }
  }

  /** Déconnecte l'utilisateur après confirmation du serveur. */
protected seDeconnecter(): void {
  if (this.deconnexionEnCours()) {
    return;
  }

  this.erreurDeconnexion.set('');
  this.deconnexionEnCours.set(true);

  this.authService.deconnecter()
    .pipe(
      finalize(() => {
        this.deconnexionEnCours.set(false);
      })
    )
    .subscribe({
      next: () => {
        // Fermer le menu après une déconnexion réussie.
        this.menuOuvert.set(false);

        this.router.navigateByUrl('/connexion', {
          replaceUrl: true
        });
      },

      error: () => {
        this.erreurDeconnexion.set(
          'Déconnexion non confirmée. Vérifiez votre connexion et réessayez.'
        );
      }
    });
}
}
