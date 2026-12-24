import { Component, input, output, computed } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-pagination',
  templateUrl: './pagination.html',
})
export class Pagination {
  // Informations reçues du composant parent.
  readonly pageActuelle = input.required<number>();
  readonly nombrePages = input.required<number>();
  readonly chargement = input(false);

  // Transmettre au parent la page sélectionnée.
  readonly pageDemandee = output<number>();

  // Générer automatiquement les numéros de page.
  protected readonly pages = computed(() =>
    Array.from(
      { length: this.nombrePages() },
      (_, index) => index + 1
    )
  );
}
