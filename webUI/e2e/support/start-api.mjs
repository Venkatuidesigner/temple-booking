// Starts the API from webapi for the end-to-end tests, with an empty folder for its database,
// pictures and log. The API fills the new database with the sample data.
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const folder = join(import.meta.dirname, '..', '.server');
const project = join(import.meta.dirname, '..', '..', '..', 'webapi', 'TempleBooking.Api');

rmSync(folder, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });

// The installer without administrator rights puts .NET in the home folder, outside PATH.
const ownDotnet = join(homedir(), '.dotnet', 'dotnet');
const dotnet = existsSync(ownDotnet) ? ownDotnet : 'dotnet';

const api = spawn(dotnet, ['run', '--project', project, '--no-launch-profile'], {
  env: {
    ...process.env,
    ASPNETCORE_ENVIRONMENT: 'Development',
    ASPNETCORE_URLS: `http://localhost:${process.env.API_PORT}`,
    // Also when this computer is set up to use SQL Server.
    Database: 'Sqlite',
    ConnectionStrings__Temple: `Data Source=${join(folder, 'temple.db')}`,
    Uploads__Folder: join(folder, 'uploads'),
    // All tests come from one address, so the limits on tries would stop them.
    Limits__SignInsPerMinute: '10000',
    Limits__LookupsPerMinute: '10000',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

// One-time codes are written here instead of sent by SMS. codeSentTo() reads them.
const log = createWriteStream(join(folder, 'api.log'));
api.stdout.pipe(log);
api.stderr.pipe(log);
api.stderr.pipe(process.stderr);
api.on('error', () => {
  console.error('The API could not be started. Is the .NET 10 SDK installed?');
  process.exit(1);
});
api.on('exit', (code) => process.exit(code ?? 1));
process.on('SIGTERM', () => api.kill());
process.on('SIGINT', () => api.kill());
