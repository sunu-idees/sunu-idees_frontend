import { Component, inject, signal, output, viewChild, computed } from '@angular/core';
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  Validators,
  FormGroupDirective
} from '@angular/forms';
import { CategorieService } from '../../services/categorie';
import { IdeeService } from '../../services/idee';
import { CreationIdee, Idee, ModificationIdee } from '../../models/idee.model';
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

  // Accéder à la directive du formulaire réactif.
  private readonly formulaire = viewChild.required(FormGroupDirective);

  // Gestion de l'état de la publication.
  protected readonly chargement = signal(false);
  protected readonly erreur = signal('');
  protected readonly succes = signal('');

  // Idée actuellement en cours de modification.
  protected readonly ideeEnEdition = signal<Idee | null>(null);

  // Indique au parent si le formulaire est en mode modification.
  readonly enModification = computed(() =>
    this.ideeEnEdition() !== null
  );

  // Informer le parent après une modification réussie.
  readonly ideeModifiee = output<Idee>();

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

  // Conserver un éventuel brouillon de création.
private brouillon = this.ideeForm.getRawValue();

/** Préremplit le formulaire existant pour modifier une idée. */
preparerModification(idee: Idee): void {
  if (!idee.est_auteur || idee.archivee || this.chargement()) {
    return;
  }

  if (!this.ideeEnEdition()) {
    this.brouillon = this.ideeForm.getRawValue();
  }

  this.ideeEnEdition.set(idee);
  this.erreur.set('');
  this.succes.set('');

  this.ideeForm.reset();

  this.ideeForm.patchValue({
    titre: idee.titre,
    categorie_id: idee.categorie.id,
    description: idee.description
  });

  // Ramener l'utilisateur vers le formulaire, notamment sur mobile.
    requestAnimationFrame(() => {
    document.getElementById('titre-idee')?.focus();
  });
}

  /** Quitte le mode modification et restaure le brouillon. */
  protected annulerModification(form: FormGroupDirective): void {
    this.ideeEnEdition.set(null);
    this.erreur.set('');
    this.succes.set('');
    form.resetForm(this.brouillon);
  }

  /** Quitte le mode modification si l'idée éditée est supprimée. */
  quitterEditionSiSupprimee(ideeId: number): void {
    if (this.ideeEnEdition()?.id === ideeId) {
      this.annulerModification(this.formulaire());
    }
  }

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

    const originale = this.ideeEnEdition();
const modifications: ModificationIdee = {};

// Identifier uniquement les champs modifiés.
if (originale) {
  if (donnees.titre !== originale.titre) {
    modifications.titre = donnees.titre;
  }

  if (donnees.description !== originale.description) {
    modifications.description = donnees.description;
  }

  if (categorie_id !== null && categorie_id !== originale.categorie.id) {
    modifications.categorie_id = categorie_id;
  }

  // Éviter une requête inutile.
  if (Object.keys(modifications).length === 0) {
    this.erreur.set('Aucune modification détectée.');
    return;
  }
}

// Choisir la requête selon le mode du formulaire.
const requete = originale
  ? this.ideeService.modifierIdee(originale.id, modifications)
  : this.ideeService.creerIdee(donnees);

    // Démarrer la publication.
    this.chargement.set(true);

    requete
      .pipe(
        finalize(() => this.chargement.set(false))
      )
      .subscribe({
        next: (idee) => {
  // Cas d'une modification.
  if (originale) {
    this.ideeEnEdition.set(null);
    form.resetForm(this.brouillon);
    this.ideeModifiee.emit(idee);
    return;
  }

  // Cas d'une création.
  this.succes.set('Votre idée a été publiée avec succès.');
  form.resetForm();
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
            ); } else if (erreur.status === 403) {
            this.erreur.set('Vous ne pouvez pas modifier cette idée.');
          } else if (erreur.status === 404) {
            this.erreur.set('Cette idée est introuvable.');
          } else if (erreur.status === 0) {
            this.erreur.set('Impossible de contacter le serveur.');
          } else {
            this.erreur.set('Impossible d\'enregistrer votre idée. Veuillez réessayer.');
          }
        }
      });
  }

}
