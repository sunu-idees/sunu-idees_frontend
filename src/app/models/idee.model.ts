import { Categorie } from './categorie.model';
export interface Idee {
    id: number;
    titre: string;
    description: string;
    categorie: Categorie;
    archivee: boolean;
    nombre_likes: number;
    est_auteur: boolean;
    a_like: boolean;
    created_at: string;
    updated_at: string;
}

/** Données nécessaires à la publication d'une idée. */
export interface CreationIdee {
  titre: string;
  description: string;
  categorie_id?: number;
}

/** Données permettant la modification partielle d'une idée. */
export type ModificationIdee = Partial<CreationIdee>;

/** Représente une réponse paginée contenant des idées. */
export interface PaginationIdees {
  count: number;
  next: string | null;
  previous: string | null;
  results: Idee[];
}