import { Routes } from '@angular/router';
import { cardsSkeleton, dashboardSkeleton, formSkeleton, tableSkeleton } from './admin/skeletons';
import { areaGuard } from './core/access';
import { adminPage } from './core/page-loading';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./public/shell').then((m) => m.PublicShell),
    children: [
      { path: '', loadComponent: () => import('./public/home').then((m) => m.Home) },
      {
        path: 'festivals',
        loadComponent: () => import('./public/festivals').then((m) => m.Festivals),
      },
      {
        path: 'festivals/:id',
        loadComponent: () => import('./public/festival').then((m) => m.FestivalPage),
      },
      {
        path: 'book',
        loadComponent: () => import('./public/book').then((m) => m.Book),
      },
      {
        path: 'book/:id',
        loadComponent: () => import('./public/book').then((m) => m.Book),
      },
      {
        path: 'my-booking',
        loadComponent: () => import('./public/my-booking').then((m) => m.MyBooking),
      },
      {
        path: 'services',
        loadComponent: () => import('./public/services').then((m) => m.Services),
      },
      {
        path: 'temple',
        loadComponent: () => import('./public/temple').then((m) => m.TemplePage),
      },
      {
        path: 'login',
        loadComponent: () => import('./public/login').then((m) => m.Login),
      },
    ],
  },
  {
    path: 'admin',
    loadComponent: () => import('./admin/shell').then((m) => m.AdminShell),
    children: [
      {
        path: '',
        canActivate: [areaGuard('dashboard')],
        loadComponent: adminPage(dashboardSkeleton, () =>
          import('./admin/dashboard').then((m) => m.Dashboard),
        ),
      },
      {
        path: 'festivals',
        canActivate: [areaGuard('festivals')],
        loadComponent: adminPage(tableSkeleton, () =>
          import('./admin/festivals').then((m) => m.AdminFestivals),
        ),
      },
      {
        path: 'pictures',
        canActivate: [areaGuard('pictures')],
        loadComponent: adminPage(cardsSkeleton, () =>
          import('./admin/pictures').then((m) => m.AdminPictures),
        ),
      },
      {
        path: 'slots',
        canActivate: [areaGuard('slots')],
        loadComponent: adminPage(cardsSkeleton, () =>
          import('./admin/slots').then((m) => m.AdminSlots),
        ),
      },
      {
        path: 'bookings',
        canActivate: [areaGuard('bookings')],
        loadComponent: adminPage(tableSkeleton, () =>
          import('./admin/bookings').then((m) => m.AdminBookings),
        ),
      },
      {
        path: 'services',
        canActivate: [areaGuard('services')],
        loadComponent: adminPage(cardsSkeleton, () =>
          import('./admin/services').then((m) => m.AdminServices),
        ),
      },
      {
        path: 'notices',
        canActivate: [areaGuard('notices')],
        loadComponent: adminPage(formSkeleton, () =>
          import('./admin/notices').then((m) => m.AdminNotices),
        ),
      },
      {
        path: 'settings',
        canActivate: [areaGuard('settings')],
        loadComponent: adminPage(formSkeleton, () =>
          import('./admin/settings').then((m) => m.AdminSettings),
        ),
      },
      {
        path: 'settings/users',
        canActivate: [areaGuard('users')],
        loadComponent: adminPage(tableSkeleton, () =>
          import('./admin/users').then((m) => m.AdminUsers),
        ),
      },
      {
        path: 'settings/roles',
        canActivate: [areaGuard('roles')],
        loadComponent: adminPage(tableSkeleton, () =>
          import('./admin/roles').then((m) => m.AdminRoles),
        ),
      },
    ],
  },
  {
    path: 'gate',
    canActivate: [areaGuard('gate')],
    loadComponent: () => import('./gate/gate').then((m) => m.Gate),
  },
  { path: '**', redirectTo: '' },
];
