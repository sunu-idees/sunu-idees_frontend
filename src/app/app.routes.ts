import { Routes } from '@angular/router';
import { IdeeList } from './components/idee-list/idee-list';
import { Inscription } from './pages/inscription/inscription';
import { Connexion } from './pages/connexion/connexion';
import { MesIdees } from './pages/mes-idees/mes-idees';
import { authGuard } from './guards/auth-guard';
import { guestGuard } from './guards/guest-guard';

export const routes: Routes = [
    // Page d'accueil : mur public des idées.
    {
        path: '',
        component: IdeeList,
        title: 'Mur des idées | Sunu-Idées'
    },
    
    // Page de création d'un compte utilisateur.
    {
        path: 'inscription',
        component: Inscription,
        canActivate: [guestGuard],
        title: 'Inscription | Sunu-Idées'
    },
    // Page de connexion d'un utilisateur.
    {
        path: 'connexion',
        component: Connexion,
        canActivate: [guestGuard],
        title: 'Connexion | Sunu-Idées'
    },
    // Espace personnel de l'utilisateur connecté.
    {
    path: 'mes-idees',
    component: MesIdees,
    canActivate: [authGuard],
    title: 'Mes idées | Sunu-Idées'
    }
];
