import { Provider } from '@angular/core';
import { DummyTempleApi } from './dummy-temple-api';
import { TempleApi } from './temple-api';

/** Sample data kept in the browser, for the demo website, which has no server. See angular.json. */
export const dataSource: Provider = { provide: TempleApi, useClass: DummyTempleApi };
