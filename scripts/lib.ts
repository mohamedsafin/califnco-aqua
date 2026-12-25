import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

export function admin() {
  if (!getApps().length) {
    const path = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    if (!path) throw new Error('Set GOOGLE_APPLICATION_CREDENTIALS in scripts/.env');
    const sa = JSON.parse(readFileSync(resolve(path), 'utf8'));
    initializeApp({ credential: cert(sa) });
  }
  return { db: getFirestore(), auth: getAuth() };
}

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env ${name} (see scripts/.env.example)`);
  return v;
}

/** Insert Cloudinary delivery transforms so images are auto-format, compressed and resized. */
export function cloudinaryOptimized(url: string, transform = 'f_auto,q_auto,w_800'): string {
  return url.replace('/upload/', `/upload/${transform}/`);
}
