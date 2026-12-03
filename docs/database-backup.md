# Backup Database myStore

Database yang harus dibackup adalah MySQL `mystore`, termasuk seluruh tabel Prisma:
`users`, `categories`, `products`, `transactions`, dan `transaction_items`.

Lakukan backup harian paling sedikit sekali. Simpan file backup di lokasi terpisah
dari server aplikasi, gunakan enkripsi atau kontrol akses sesuai kebijakan operasional,
dan uji restore secara berkala.

Contoh backup menggunakan `mysqldump`:

```powershell
mysqldump --single-transaction --routines --triggers -u USER -p mystore > mystore-YYYYMMDD.sql
```

Jangan menyimpan password database pada file script atau repository.
Gunakan prompt password atau secret manager sesuai lingkungan server.

Contoh restore:

```powershell
mysql -u USER -p mystore < mystore-YYYYMMDD.sql
```

Hentikan atau batasi operasi tulis saat restore bila diperlukan untuk mencegah data
lama menimpa perubahan terbaru. Verifikasi jumlah transaksi dan akun pengguna setelah
restore.
