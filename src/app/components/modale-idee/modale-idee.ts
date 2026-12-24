import { Component, input, output, signal, computed, viewChild, ElementRef } from '@angular/core';
import { Idee } from '../../models/idee.model';
import { obtenirCouleurCategorie } from '../../utils/couleur-categorie';

@Component({
  imports: [],
  selector: 'app-modale-idee',
  templateUrl: './modale-idee.html',
})
export class ModaleIdee {
  // Liste des idées transmise par le composant parent.
readonly idees = input.required<Idee[]>();

// Gestion des likes.
readonly likesAutorises = input(false);
readonly likesEnCours = input<number[]>([]);
readonly erreurLike = input('');

readonly likeDemande = output<Idee>();

// Référence vers la fenêtre de consultation.
private readonly modale =
  viewChild.required<ElementRef<HTMLDialogElement>>('modaleIdee');

// Identifiant de l'idée sélectionnée.
protected readonly ideeSelectionneeId = signal<number | null>(null);

// Toujours récupérer la version actuelle de l'idée.
protected readonly ideeSelectionnee = computed(() =>
  this.idees().find(
    idee => idee.id === this.ideeSelectionneeId()
  ) ?? null
);

// Déterminer la couleur de la catégorie.
protected readonly couleurCategorie = computed(() =>
  obtenirCouleurCategorie(
    this.ideeSelectionnee()?.categorie.nom ?? ''
  )
);

// Ouvrir la modale de consultation.
ouvrir(idee: Idee): void {
  this.ideeSelectionneeId.set(idee.id);
  this.modale().nativeElement.showModal();
}
}
