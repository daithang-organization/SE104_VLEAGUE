'use strict';

/**
 * Dual secret loader for VLeague API & Prisma Migration Job (CIS GKE 4.4.1).
 *
 * - Hardened mode: reads mounted Kubernetes Secret files from SECRETS_DIR
 *   (default: /run/secrets/vleague) into Node process memory before NestJS/Prisma boots.
 * - Baseline mode: if SECRETS_DIR does not exist, keeps existing environment variables untouched.
 */
const fs = require('node:fs');
const path = require('node:path');

const secretsDir = process.env.SECRETS_DIR || '/run/secrets/vleague';
const secretKeys = [
  'DATABASE_URL',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'MAIL_PASS',
  'GOOGLE_CLIENT_SECRET',
  'FACEBOOK_APP_SECRET',
];

if (fs.existsSync(secretsDir)) {
  for (const key of secretKeys) {
    const filePath = path.join(secretsDir, key);
    if (fs.existsSync(filePath)) {
      const value = fs.readFileSync(filePath, 'utf8').trim();
      if (value.length > 0) {
        process.env[key] = value;
      }
    }
  }
}
