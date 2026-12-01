import { put } from '@vercel/blob';
import { writeFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

/** Nama berkas aman: hanya huruf, angka, titik, garis bawah, tanda hubung. */
export function namaBerkasAman(nama: string): string {
  return (nama || 'file').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
}

/**
 * Simpan berkas unggahan:
 * 1. Jika BLOB_READ_WRITE_TOKEN tersedia -> upload ke Vercel Blob (URL HTTPS publik).
 * 2. Jika berjalan di Vercel tanpa BLOB_READ_WRITE_TOKEN -> simpan sebagai Data URL (base64)
 *    di kolom TEXT PostgreSQL agar tidak gagal EROFS (read-only filesystem).
 * 3. Jika berjalan di lokal -> simpan ke folder public/uploads.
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

  const buffer = Buffer.from(await file.arrayBuffer());

  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    const mime = file.type || 'application/octet-stream';
    return `data:${mime};base64,${buffer.toString('base64')}`;
  }

  const uploadDir = path.join(process.cwd(), 'public/uploads');
  mkdirSync(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, namaFile), buffer);
  return namaFile;
}
