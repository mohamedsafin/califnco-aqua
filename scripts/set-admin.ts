/**
 * Grants the `admin` custom claim to an existing Firebase Auth user and marks role=admin.
 *   npm run set-admin -- admin@example.com
 * The user must sign out and in again (or refresh their token) for the claim to apply.
 */
import { admin } from './lib';

async function main() {
  const email = process.argv[2];
  if (!email) throw new Error('Usage: npm run set-admin -- <email>');
  const { auth, db } = admin();
  const user = await auth.getUserByEmail(email);
  await auth.setCustomUserClaims(user.uid, { ...(user.customClaims ?? {}), admin: true });
  await db.collection('users').doc(user.uid).set(
    { uid: user.uid, email, role: 'admin', name: user.displayName ?? 'Admin', fcmTokens: [], addresses: [], walletCredit: 0 },
    { merge: true },
  );
  console.log(`✓ ${email} is now an admin (uid ${user.uid}). Sign out and back in.`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
