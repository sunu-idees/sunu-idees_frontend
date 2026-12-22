import { Component, input, computed, output } from '@angular/core';
import { Idee } from '../../models/idee.model';
import { obtenirCouleurCategorie } from '../../utils/couleur-categorie';

@Component({
  imports: [],
  selector: 'app-idee-card',
  templateUrl: './idee-card.html',
})
export class IdeeCard {
  // Idée transmise par le composant parent.
  readonly idee = input.required<Idee>();

  // Transmet au parent l'idée sélectionnée par l'utilisateur.
  readonly consulter = output<Idee>();

  // Détermine la couleur du badge de la catégorie.
  protected readonly couleurCategorie = computed(() =>
    obtenirCouleurCategorie(this.idee().categorie.nom)
  );

  // Calcule le temps écoulé depuis la publication de l'idée.
  protected readonly anciennete = computed(() => {
    const datePublication = new Date(this.idee().created_at);
    const difference = Date.now() - datePublication.getTime();

    const minutes = Math.floor(difference / 60000);
    const heures = Math.floor(minutes / 60);
    const jours = Math.floor(heures / 24);

    if (minutes < 1) return "À l'instant";
    if (heures < 1) return `${minutes} min`;
    if (jours < 1) return `${heures} h`;

    return `${jours} j`;
  });

}
