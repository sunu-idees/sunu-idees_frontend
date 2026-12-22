import { Routes } from '@angular/router';
import { IdeeList } from './components/idee-list/idee-list';

export const routes: Routes = [
    // Page d'accueil : mur public des idées.
    {
        path: '',
        component: IdeeList,
        title: 'Mur des idées | Sunu-Idées'
    }
];
