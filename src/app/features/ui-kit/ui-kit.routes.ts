import { Routes } from '@angular/router';

export const UI_KIT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./ui-kit.page').then((m) => m.UiKitPageComponent),
  },
];
