import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
	{ path: '', redirectTo: '/dashboard', pathMatch: 'full' },
	{
		path: '',
		data: { preload: true },
		loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
	},
	{
		path: 'dashboard',
		canActivate: [authGuard],
		data: { preload: true },
		loadChildren: () =>
			import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
	},
	{
		path: 'ui-kit',
		loadChildren: () => import('./features/ui-kit/ui-kit.routes').then((m) => m.UI_KIT_ROUTES),
	},
	{ path: '**', redirectTo: '' },
];
