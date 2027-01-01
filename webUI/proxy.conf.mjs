// In development, calls to the server and its pictures go to the API on this port.
// The end-to-end tests set API_PORT, because they start an API of their own.
const target = `http://localhost:${process.env.API_PORT ?? 5080}`;

export default {
  '/api': { target },
  '/uploads': { target },
};
