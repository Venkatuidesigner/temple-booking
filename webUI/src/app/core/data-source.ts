import { Provider } from '@angular/core';
import { HttpTempleApi } from './http-temple-api';
import { TempleApi } from './temple-api';

/** Where the data comes from: the server in webapi. The demo build uses data-source.demo.ts instead. */
export const dataSource: Provider = { provide: TempleApi, useClass: HttpTempleApi };
