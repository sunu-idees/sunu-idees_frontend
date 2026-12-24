export interface Connexion {
    email: string;
    password: string;
}

/** Tokens JWT retournés après une connexion réussie. */
export interface ReponseConnexion {
  access: string;
}

/** Réponse contenant le token de protection CSRF. */
export interface ReponseCsrf {
  csrfToken: string;
}