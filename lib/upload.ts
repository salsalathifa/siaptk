import { put } from '@vercel/blob';
import { writeFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

/** Nama berkas aman: hanya huruf, angka, titik, garis bawah, tanda hubung. */
export function namaBerkasAman(nama: string): string {
  return (nama || 'file').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
}

/**
 * Simpan berkas unggahan ke Vercel Blob (saat BLOB_READ_WRITE_TOKEN tersedia di Vercel)
 * atau fallback ke public/uploads saat berjalan di komputer lokal.
 * Mengembalikan URL HTTPS (Vercel Blob) atau nama file lokal.
 */
export async function simpanBerkasUpload(
  file: File | null | undefined,
  awalan: string
): Promise<string | null> {
  if (!file || typeof file !== 'object' || file.size === 0) return null;

  const namaFile = `${awalan}_${Date.now()}_${namaBerkasAman(file.name)}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`uploads/${namaFile}`, file, {
      access: 'public',
      addRandomSuffix: true,
    });
    return blob.url;
  }

  const uploadDir = path.join(process.cwd(), 'public/uploads');
  mkdirSync(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, namaFile), Buffer.from(await file.arrayBuffer()));
  return namaFile;
}

