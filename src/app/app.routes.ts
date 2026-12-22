import { Routes } from '@angular/router';
import { IdeeList } from './components/idee-list/idee-list';
import { Inscription } from './pages/inscription/inscription';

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
        title: 'Inscription | Sunu-Idées'
    }
];
