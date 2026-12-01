// Seed data awal SIAP TK untuk PostgreSQL (Vercel Postgres / Neon / Prisma Postgres).
// Jalankan: node prisma/seed-pg.mjs  (pastikan DATABASE_URL di .env mengarah ke PostgreSQL)
import 'dotenv/config';
import { Client } from 'pg';
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';

function hashSandi(sandi) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(sandi, salt, 64).toString('hex')}`;
}

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.PRISMA_DATABASE_URL;

if (!connectionString) {
  console.error('DATABASE_URL belum diatur di environment / .env');
  process.exit(1);
}

const client = new Client({ connectionString });
await client.connect();

const sandiDefault = hashSandi('123456');

// 1. Tahun ajaran aktif
const taRes = await client.query('SELECT id_tahun_ajaran FROM tahun_ajaran WHERE status_aktif = true LIMIT 1');
if (taRes.rows.length === 0) {
  await client.query(
    'INSERT INTO tahun_ajaran (id_tahun_ajaran, periode, status_aktif) VALUES ($1, $2, true)',
    [randomUUID(), '2026/2027']
  );
  console.log('Tahun ajaran 2026/2027 dibuat.');
}

// 2. Kelompok standar (KB, TK A, TK B)
const kelompokList = [
  { nama: 'Kelompok Bermain (KB)', usiaMin: 3, usiaMaks: 4 },
  { nama: 'TK A', usiaMin: 4, usiaMaks: 5 },
  { nama: 'TK B', usiaMin: 5, usiaMaks: 6 },
];
for (const k of kelompokList) {
  const ada = await client.query('SELECT id_kelompok FROM kelompok WHERE nama = $1 LIMIT 1', [k.nama]);
  if (ada.rows.length === 0) {
    await client.query(
      'INSERT INTO kelompok (id_kelompok, nama, usia_min, usia_maks) VALUES ($1, $2, $3, $4)',
      [randomUUID(), k.nama, k.usiaMin, k.usiaMaks]
    );
    console.log(`Kelompok "${k.nama}" dibuat.`);
  }
}

// 3. Akun Staf (Super Admin, Kepala Sekolah, Bendahara, Guru) — sandi default: 123456
const daftarStaf = [
  { nama: 'Super Admin SIAP TK', email: 'superadmin@siaptk.sch.id', peran: 'SUPER_ADMIN' },
  { nama: 'Yohana, S.Pd.', email: 'yohana@siaptk.sch.id', peran: 'KEPALA_SEKOLAH' },
  { nama: 'Fatimah, S.Pd.', email: 'fatimah@siaptk.sch.id', peran: 'BENDAHARA' },
  { nama: 'Aminah, S.Pd.', email: 'aminah@siaptk.sch.id', peran: 'GURU' },
];

for (const s of daftarStaf) {
  const ada = await client.query('SELECT id_akun FROM akun_staf WHERE email = $1', [s.email]);
  if (ada.rows.length === 0) {
    await client.query(
      'INSERT INTO akun_staf (id_akun, nama, email, kata_sandi, peran, aktif, created_at) VALUES ($1, $2, $3, $4, $5, true, NOW())',
      [randomUUID(), s.nama, s.email, sandiDefault, s.peran]
    );
    console.log(`Akun staf dibuat: ${s.email} (${s.peran}) — sandi: 123456`);
  } else {
    console.log(`Akun staf sudah ada: ${s.email}`);
  }
}

await client.end();
console.log('Seed PostgreSQL SIAP TK selesai!');

