import bcrypt from 'bcryptjs';
import { pool } from '../config/database.js';

const DEMO_PASSWORDS = [
  { email: 'ortu@demo.id', plain: 'demo1234' },
  { email: 'admin@demo.id', plain: 'admin1234' },
];

async function seedDemoPasswords() {
  try {
    for (const account of DEMO_PASSWORDS) {
      const hash = await bcrypt.hash(account.plain, 10);
      const [result] = await pool.execute(
        'UPDATE users SET password_hash = ? WHERE email = ?',
        [hash, account.email]
      );
      console.log(`[Seed] ${account.email}: updated rows = ${result.affectedRows}`);
    }
  } finally {
    await pool.end();
  }
}

seedDemoPasswords().catch((error) => {
  console.error('[Seed] Gagal memperbarui password akun demo:', error.message);
  process.exit(1);
});
