import { Injectable, Type, inject, signal } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, Router } from '@angular/router';
import type { SkeletonBlock } from '../shared/skeleton';

/** Knows which admin page is being loaded, so its skeleton can be shown. */
@Injectable({ providedIn: 'root' })
export class PageLoading {
  readonly active = signal(false);
  readonly blocks = signal<SkeletonBlock[]>([]);
  /** True when the admin menu is already on screen. */
  readonly inAdmin = signal(false);

  constructor() {
    inject(Router).events.subscribe((event) => {
      if (event instanceof NavigationEnd)
        this.inAdmin.set(event.urlAfterRedirects.startsWith('/admin'));
      if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      )
        this.active.set(false);
    });
  }
  start(blocks: SkeletonBlock[]) {
    this.blocks.set(blocks);
    this.active.set(true);
  }
}

/** Long enough that the skeleton is seen as a page loading and not as a flicker. */
const SHORTEST = 400;

/** Loads an admin page's code and shows its skeleton meanwhile. Later visits are instant. */
export function adminPage<T>(blocks: SkeletonBlock[], load: () => Promise<Type<T>>) {
  return async () => {
    inject(PageLoading).start(blocks);
    const [component] = await Promise.all([
      load(),
      new Promise((done) => setTimeout(done, SHORTEST)),
    ]);
    return component;
  };
}
