/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from '@/lib/prisma';

let initialized = false;

export async function inisialisasiDatabaseAlumni() {
  if (initialized) return;
  try {
    // Buat tabel arsip alumni di PostgreSQL jika belum ada
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS alumni_siswa (
        id_alumni VARCHAR(191) PRIMARY KEY,
        id_anak VARCHAR(191) NOT NULL,
        nama VARCHAR(191) NOT NULL,
        nik VARCHAR(50) NOT NULL,
        tgl_lahir VARCHAR(50) NOT NULL,
        jenis_kelamin VARCHAR(20) NOT NULL,
        nama_ayah VARCHAR(191),
        nama_ibu VARCHAR(191),
        no_hp VARCHAR(50),
        alamat TEXT,
        tahun_lulus VARCHAR(50) NOT NULL,
        kelompok_terakhir VARCHAR(50) NOT NULL,
        tgl_lulus TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        catatan TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    initialized = true;
  } catch (err) {
    console.error('Inisialisasi Database Alumni Error:', err);
  }
}

export type DataAlumni = {
  idAlumni: string;
  idAnak: string;
  nama: string;
  nik: string;
  tglLahir: string;
  jenisKelamin: string;
  namaAyah?: string | null;
  namaIbu?: string | null;
  noHp?: string | null;
  alamat?: string | null;
  tahunLulus: string;
  kelompokTerakhir: string;
  tglLulus: string;
  catatan?: string | null;
  created_at?: string;
};

// Ambil seluruh data alumni
export async function ambilDaftarAlumni(): Promise<DataAlumni[]> {
  await inisialisasiDatabaseAlumni();
  try {
    const rows = await prisma.$queryRawUnsafe<any[]>(`
      SELECT
        id_alumni AS "idAlumni",
        id_anak AS "idAnak",
        nama,
        nik,
        tgl_lahir AS "tglLahir",
        jenis_kelamin AS "jenisKelamin",
        nama_ayah AS "namaAyah",
        nama_ibu AS "namaIbu",
        no_hp AS "noHp",
        alamat,
        tahun_lulus AS "tahunLulus",
        kelompok_terakhir AS "kelompokTerakhir",
        TO_CHAR(tgl_lulus, 'YYYY-MM-DD HH24:MI:SS') AS "tglLulus",
        catatan,
        TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') AS "created_at"
      FROM alumni_siswa
      ORDER BY tgl_lulus DESC
    `);
    return rows || [];
  } catch (err) {
    console.error('Ambil Alumni Error:', err);
    return [];
  }
}

// Proses kelulusan: Simpan ke tabel alumni_siswa dan perbarui status siswa menjadi LULUS
export async function luluskanSiswaKeDatabaseAlumni(param: {
  idAnak: string;
  tahunLulus: string;
  catatan?: string;
}) {
  await inisialisasiDatabaseAlumni();

  const anak: any = await prisma.anak.findUnique({
    where: { idAnak: param.idAnak },
    include: {
      keluarga: true,
      riwayatKelompok: {
        include: { kelompok: true },
        take: 1,
      },
    },
  });

  if (!anak) {
    throw new Error('Data siswa tidak ditemukan.');
  }

  const kelompokTerakhir =
    anak.riwayatKelompok?.[0]?.kelompok?.nama || 'TK B';

  const idAlumni = `ALUMNI-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const tglLahirStr = anak.tglLahir ? new Date(anak.tglLahir).toISOString().slice(0, 10) : '';

  await prisma.$executeRawUnsafe(
    `
      INSERT INTO alumni_siswa (
        id_alumni, id_anak, nama, nik, tgl_lahir, jenis_kelamin,
        nama_ayah, nama_ibu, no_hp, alamat,
        tahun_lulus, kelompok_terakhir, tgl_lulus, catatan
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), $13)
      ON CONFLICT (id_alumni) DO UPDATE SET
        tahun_lulus = EXCLUDED.tahun_lulus,
        kelompok_terakhir = EXCLUDED.kelompok_terakhir,
        catatan = EXCLUDED.catatan
    `,
    idAlumni,
    anak.idAnak,
    anak.nama,
    anak.nik,
    tglLahirStr,
    anak.jenisKelamin || 'L',
    anak.keluarga?.namaAyah || null,
    anak.keluarga?.namaIbu || null,
    anak.keluarga?.noHp || null,
    anak.keluarga?.alamat || null,
    param.tahunLulus,
    kelompokTerakhir,
    param.catatan || 'Siswa dinyatakan lulus secara resmi.'
  );

  await prisma.anak.update({
    where: { idAnak: param.idAnak },
    data: { status: 'LULUS' },
  });

  return {
    success: true,
    idAlumni,
    nama: anak.nama,
    database: 'alumni_siswa (PostgreSQL)',
  };
}
