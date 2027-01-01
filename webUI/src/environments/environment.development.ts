/** Settings for `npm start`. They take the place of environment.ts, so keep the same names in both. */
export const environment = {
  production: false,
  /** proxy.conf.mjs passes these calls to the API on port 5080. */
  apiAddress: '/api/',
};
