import { Component, DestroyRef, signal, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  Validators,
  ValidatorFn,
} from '@angular/forms';
import { AuthService } from '../../services/auth';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

/** Vérifie que les deux mots de passe sont identiques. */
const verifierMotsDePasse: ValidatorFn = (groupe) => {
  const password = groupe.get('password')?.value;
  const confirmation = groupe.get('confirm_password')?.value;

  if (!password || !confirmation) {
    return null;
  }

  return password === confirmation
    ? null
    : { motsDePasseDifferents: true };
};

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-inscription',
  templateUrl: './inscription.html',
})
export class Inscription {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // Gestion de l'état de la requête d'inscription.
  protected readonly chargement = signal(false);
  protected readonly erreur = signal('');

  // Gestion de la visibilité des mots de passe.
  protected readonly motDePasseVisible = signal(false);
  protected readonly confirmationVisible = signal(false);

  // Formulaire réactif d'inscription et règles de validation.
  protected readonly inscriptionForm = new FormGroup({

    first_name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)]
    }),

    last_name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)]
    }),

    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email]
    }),

    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)]
    }),

    confirm_password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
    }, {
    validators: verifierMotsDePasse
  });

  /** Valide le formulaire et envoie les données au backend. */
  protected soumettre(): void {

    // Empêcher une double soumission.
    if (this.chargement()) return;

    this.erreur.set('');

    // Vérifier la validité de tous les champs.
    if (this.inscriptionForm.invalid) {
      this.inscriptionForm.markAllAsTouched();
      return;
    }

    this.chargement.set(true);

    // Récupérer les données saisies dans le formulaire.
    const donnees = this.inscriptionForm.getRawValue();

    this.authService.inscrire(donnees)
  .pipe(
    takeUntilDestroyed(this.destroyRef),
    finalize(() => this.chargement.set(false))
  )
  .subscribe({
    next: () => {
      // Rediriger vers la connexion après une inscription réussie.
      void this.router.navigateByUrl('/connexion', {
        replaceUrl: true,
        info: 'inscription-reussie'
      });
    },

        error: (erreur: HttpErrorResponse) => {
          if (erreur.status === 400) {
            // Parcourir les erreurs de validation retournées par Django.
            for (const [champ, messages] of Object.entries(erreur.error)) {
              const controle = this.inscriptionForm.get(champ);

              if (controle && Array.isArray(messages)) {
                controle.setErrors({ serveur: messages.join(' ') });
              } else {
                this.erreur.set(
                  Array.isArray(messages) ? messages.join(' ') : String(messages)
                );
              }
            }
          } else if (erreur.status === 0) {
            this.erreur.set('Impossible de contacter le serveur.');
          } else {
            this.erreur.set('Une erreur est survenue. Veuillez réessayer.');
          }
        }
      });
  }
}
