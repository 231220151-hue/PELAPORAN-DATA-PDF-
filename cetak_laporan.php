<?php
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/koneksi.php';
require_once __DIR__ . '/auth.php';

date_default_timezone_set('Asia/Jakarta');

/*
|--------------------------------------------------------------------------
| VALIDASI TOKEN
|--------------------------------------------------------------------------
|
| Fungsi wajib_login() akan mengambil token dari header Authorization
| atau X-Authorization, kemudian mencocokkannya dengan tabel users.
|
*/

wajib_login($koneksi);

/*
|--------------------------------------------------------------------------
| AMBIL SEMUA DATA BARANG
|--------------------------------------------------------------------------
|
| Tidak menggunakan LIMIT dan OFFSET karena laporan harus mengambil
| seluruh data barang.
|
*/

$sql = "
    SELECT
        id,
        nama_barang,
        harga,
        stok
    FROM barang
    ORDER BY nama_barang ASC
";

$hasil = mysqli_query($koneksi, $sql);

if (!$hasil) {
    http_response_code(500);

    echo json_encode([
        "status" => "error",
        "message" => "Gagal mengambil data laporan: " . mysqli_error($koneksi)
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

/*
|--------------------------------------------------------------------------
| HITUNG TOTAL STOK DAN TOTAL NILAI ASET
|--------------------------------------------------------------------------
|
| Nilai aset per barang = harga satuan × stok
|
*/

$data = [];
$total_stok = 0;
$total_aset = 0;

while ($row = mysqli_fetch_assoc($hasil)) {
    $harga = (int) $row['harga'];
    $stok = (int) $row['stok'];

    $subtotal = $harga * $stok;

    $data[] = [
        "id" => (int) $row['id'],
        "nama_barang" => $row['nama_barang'],
        "harga" => $harga,
        "stok" => $stok,
        "subtotal" => $subtotal
    ];

    $total_stok += $stok;
    $total_aset += $subtotal;
}

mysqli_free_result($hasil);

/*
|--------------------------------------------------------------------------
| KIRIM RESPONS JSON
|--------------------------------------------------------------------------
*/

echo json_encode([
    "status" => "success",
    "tanggal_cetak" => date(DATE_ATOM),
    "jumlah_barang" => count($data),
    "total_stok" => $total_stok,
    "total_aset" => $total_aset,
    "data" => $data
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
?>