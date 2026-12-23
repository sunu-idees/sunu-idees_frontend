import { Component, inject, signal, output } from '@angular/core';
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  Validators,
  FormGroupDirective
} from '@angular/forms';
import { CategorieService } from '../../services/categorie';
import { IdeeService } from '../../services/idee';
import { CreationIdee } from '../../models/idee.model';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-idee-form',
  templateUrl: './idee-form.html',
})
export class IdeeForm {
  private readonly categorieService = inject(CategorieService);

  private readonly ideeService = inject(IdeeService);

  // Gestion de l'état de la publication.
  protected readonly chargement = signal(false);
  protected readonly erreur = signal('');
  protected readonly succes = signal('');

  // Informe le composant parent qu'une idée a été publiée.
  readonly ideeCreee = output<void>();

  // Récupérer les catégories déjà chargées par le header.
  protected readonly categories =
    this.categorieService.categories.asReadonly();

  // Formulaire de publication d'une idée.
  protected readonly ideeForm = new FormGroup({
    titre: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(60),
        Validators.pattern(/\S/)
      ]
    }),

    categorie_id: new FormControl<number | null>(null),

    description: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(300),
        Validators.pattern(/\S/)
      ]
    })
  });

  // Accès simplifié aux champs du formulaire.
  protected readonly champs = this.ideeForm.controls;

  /** Valide et publie une nouvelle idée. */
  protected soumettre(form: FormGroupDirective): void {

    // Empêcher les soumissions multiples.
    if (this.chargement()) {
      return;
    }

    // Réinitialiser les messages précédents.
    this.erreur.set('');
    this.succes.set('');

    // Vérifier la validité du formulaire.
    if (this.ideeForm.invalid) {
      this.ideeForm.markAllAsTouched();
      return;
    }

    // Récupérer les valeurs du formulaire.
    const { titre, description, categorie_id } =
      this.ideeForm.getRawValue();

    // Préparer les données obligatoires à envoyer au backend.
    const donnees: CreationIdee = {
      titre: titre.trim(),
      description: description.trim()
    };

    // Ajouter la catégorie uniquement en cas de sélection manuelle.
    if (categorie_id !== null) {
      donnees.categorie_id = categorie_id;
    }

    // Démarrer la publication.
    this.chargement.set(true);

    this.ideeService.creerIdee(donnees)
      .pipe(
        finalize(() => this.chargement.set(false))
      )
      .subscribe({
        next: () => {
          this.succes.set('Votre idée a été publiée avec succès.');

          // Réinitialiser les champs et l'état du formulaire.
          form.resetForm();
          // Prévenir le parent pour actualiser le mur.
          this.ideeCreee.emit();
        },

        error: (erreur: HttpErrorResponse) => {
          if (erreur.status === 400) {
            this.erreur.set(
              erreur.error?.categorie_id?.[0] ??
              erreur.error?.titre?.[0] ??
              erreur.error?.description?.[0] ??
              'Vérifiez les informations saisies.'
            );
          } else if (erreur.status === 401) {
            this.erreur.set(
              'Votre session a expiré. Veuillez vous reconnecter.'
            );
          } else if (erreur.status === 0) {
            this.erreur.set('Impossible de contacter le serveur.');
          } else {
            this.erreur.set(
              'Impossible de publier votre idée. Veuillez réessayer.'
            );
          }
        }
      });
  }

}
