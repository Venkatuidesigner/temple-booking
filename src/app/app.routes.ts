import { Routes } from '@angular/router';
import { roleGuard } from './core/auth';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./public/shell').then(m => m.PublicShell), children: [
    { path: '', loadComponent: () => import('./public/home').then(m => m.Home) },
    { path: 'festivals', loadComponent: () => import('./public/festivals').then(m => m.Festivals) },
    { path: 'festivals/:id', loadComponent: () => import('./public/festival').then(m => m.FestivalPage) },
    { path: 'book', loadComponent: () => import('./public/book').then(m => m.Book) },
    { path: 'book/:id', loadComponent: () => import('./public/book').then(m => m.Book) },
    { path: 'my-booking', loadComponent: () => import('./public/my-booking').then(m => m.MyBooking) },
    { path: 'services', loadComponent: () => import('./public/services').then(m => m.Services) },
    { path: 'temple', loadComponent: () => import('./public/temple').then(m => m.TemplePage) },
    { path: 'login', loadComponent: () => import('./public/login').then(m => m.Login) },
  ] },
  { path: 'admin', canActivate: [roleGuard('super', 'admin')], loadComponent: () => import('./admin/shell').then(m => m.AdminShell), children: [
    { path: '', loadComponent: () => import('./admin/dashboard').then(m => m.Dashboard) },
    { path: 'festivals', loadComponent: () => import('./admin/festivals').then(m => m.AdminFestivals) },
    { path: 'slots', loadComponent: () => import('./admin/slots').then(m => m.AdminSlots) },
    { path: 'bookings', loadComponent: () => import('./admin/bookings').then(m => m.AdminBookings) },
    { path: 'services', loadComponent: () => import('./admin/services').then(m => m.AdminServices) },
    { path: 'notices', loadComponent: () => import('./admin/notices').then(m => m.AdminNotices) },
    { path: 'audit', loadComponent: () => import('./admin/audit').then(m => m.AdminAudit) },
    { path: 'settings', loadComponent: () => import('./admin/settings').then(m => m.AdminSettings) },
  ] },
  { path: 'gate', canActivate: [roleGuard('super', 'admin', 'staff')], loadComponent: () => import('./gate/gate').then(m => m.Gate) },
  { path: '**', redirectTo: '' },
];
