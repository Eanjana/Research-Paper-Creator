import { Routes } from '@angular/router';
import { MainLayout } from './layout/main-layout/main-layout';
import { HomePage } from './features/paper/pages/home/home';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      {
        path: 'home',
        component: HomePage,
      },
      {
        path: 'editor',
        loadComponent: () =>
          import('./features/paper/pages/editor/editor').then((m) => m.EditorPage),
      },
      {
        path: 'editor/:id',
        loadComponent: () =>
          import('./features/paper/pages/editor/editor').then((m) => m.EditorPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];

