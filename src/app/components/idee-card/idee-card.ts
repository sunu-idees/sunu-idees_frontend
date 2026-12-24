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

  // Indique si un utilisateur est connecté.
  readonly connecte = input(false);

  // Adapte l'affichage de la carte dans l'espace personnel.
  readonly modePersonnel = input(false);

  // Indique si une requête de like est en cours.
  readonly likeEnCours = input(false);

  // Transmet au parent l'idée sélectionnée par l'utilisateur.
  readonly consulter = output<Idee>();

  // Informe le parent que l'utilisateur souhaite modifier son like.
  readonly likeDemande = output<Idee>();

  // Transmet au parent l'idée que l'auteur souhaite modifier.
  readonly modificationDemandee = output<Idee>();

  // Transmettre au parent l'idée à supprimer.
  readonly suppressionDemandee = output<Idee>();

  // Autorise les likes uniquement sur les idées actives.
  protected readonly peutLiker = computed(() => {
    return this.connecte()
      && !this.idee().archivee
      && !this.likeEnCours();
  });

  // Autorise uniquement l'auteur à modifier son idée active.
  protected readonly peutModifier = computed(() => {
    return this.connecte()
      && this.idee().est_auteur
      && !this.idee().archivee;
  });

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
