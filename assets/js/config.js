// Where the booking Worker lives: wrangler dev locally, the api subdomain everywhere else.
const local = ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname);
export const API_BASE = local ? 'http://localhost:8787' : 'https://api.drwaseem.online';
