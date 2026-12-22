/** Retourne les classes Tailwind associées à une catégorie. */
export function obtenirCouleurCategorie(nom: string): string {
  switch (nom) {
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
}