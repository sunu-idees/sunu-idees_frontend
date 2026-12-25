import { Component, signal, inject } from '@angular/core';
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  Validators
} from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../services/auth';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-connexion',
  templateUrl: './connexion.html',
})
export class Connexion {
  private readonly authService = inject(AuthService);

  private readonly router = inject(Router);

  // Vérifier si l'utilisateur arrive après une inscription réussie.
  protected readonly inscriptionReussie =
    this.router.currentNavigation()?.extras.info === 'inscription-reussie';

  // Gestion de l'état de la requête de connexion.
  protected readonly chargement = signal(false);
  protected readonly erreur = signal('');

  // Gestion de la visibilité du mot de passe.
  protected readonly motDePasseVisible = signal(false);

  /** Formulaire réactif de connexion. */
  readonly connexionForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email]
    }),

    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });

  /** Accès simplifié aux champs du formulaire. */
  readonly champs = this.connexionForm.controls;

  /** Envoie les identifiants au backend pour authentifier l'utilisateur. */
  protected soumettre(): void {
    // Effacer les anciennes erreurs.
    this.erreur.set('');

    // Empêcher les soumissions multiples.
    if (this.chargement()) {
      return;
    }

    // Vérifier la validité du formulaire.
    if (this.connexionForm.invalid) {
      this.connexionForm.markAllAsTouched();
      return;
    }

    // Démarrer le chargement.
    this.chargement.set(true);

    // Envoyer les identifiants au backend.
    this.authService.connecter(this.connexionForm.getRawValue())
      .pipe(
        finalize(() => this.chargement.set(false))
      )
      .subscribe({
        next: () => {
          this.motDePasseVisible.set(false);
          // Rediriger vers le mur si les tokens ont bien été enregistrés.
          if (this.authService.tokensPresents()) {
            void this.router.navigateByUrl('/', { replaceUrl: true });
          }
        },

        error: (erreur: HttpErrorResponse) => {
          if (erreur.status === 401 && erreur.url?.endsWith('/login/')) {
            this.erreur.set('Adresse e-mail ou mot de passe incorrect.');
          } else if (erreur.status === 0) {
            this.erreur.set('Impossible de contacter le serveur.');
          } else {
            this.erreur.set('Une erreur est survenue. Veuillez réessayer.');
          }
        }
      });
  }
}
