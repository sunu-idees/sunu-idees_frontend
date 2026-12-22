export interface Inscription {
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    confirm_password: string;
}

/** Données retournées après une inscription réussie. */
export interface ReponseInscription {
  first_name: string;
  last_name: string;
  email: string;
}