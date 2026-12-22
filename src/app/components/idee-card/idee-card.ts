import { Component, input, computed } from '@angular/core';
import { Idee } from '../../models/idee.model';

@Component({
  imports: [],
  selector: 'app-idee-card',
  templateUrl: './idee-card.html',
})
export class IdeeCard {
  // Idée transmise par le composant parent.
  readonly idee = input.required<Idee>();

  // Détermine la couleur du badge selon la catégorie de l'idée.
  protected readonly couleurCategorie = computed(() => {
    switch (this.idee().categorie.nom) {
      case 'Événement':
        return 'bg-pink-100 text-pink-700';

      case 'Amélioration technique':
        return 'bg-purple-100 text-purple-800';

      case 'Pédagogie':
        return 'bg-blue-100 text-blue-700';

      case 'Vie de campus':
        return 'bg-green-100 text-green-700';

      default:
        return 'bg-slate-100 text-slate-700';
    }
  });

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
