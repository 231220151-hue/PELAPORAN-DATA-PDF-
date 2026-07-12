/*
|--------------------------------------------------------------------------
| ALAMAT API OTOMATIS
|--------------------------------------------------------------------------
|
| Kode ini otomatis mengikuti lokasi folder proyek.
|
| Cocok untuk:
| http://localhost/api-toko/
| http://api-toko.test/
| http://nama-proyek.test/
|
*/

const API_BASE = new URL('.', window.location.href)
    .href
    .replace(/\/$/, '');

const myToken = localStorage.getItem('token_toko');

let halamanSaatIni = 1;
let totalHalaman = 1;
let keywordCari = '';
let chartInstance = null;


/*
|--------------------------------------------------------------------------
| CEK LOGIN
|--------------------------------------------------------------------------
*/

if (!myToken) {
    alert('Anda harus login terlebih dahulu!');
    window.location.href = 'login.html';
}


/*
|--------------------------------------------------------------------------
| LOGOUT
|--------------------------------------------------------------------------
*/

function logout() {
    localStorage.removeItem('token_toko');
    window.location.href = 'login.html';
}


/*
|--------------------------------------------------------------------------
| BUKA LAPORAN PDF
|--------------------------------------------------------------------------
*/

function bukaLaporan() {
    const tokenSekarang = localStorage.getItem('token_toko');

    if (!tokenSekarang) {
        alert('Token tidak ditemukan. Silakan login kembali.');
        window.location.href = 'login.html';
        return;
    }

    const alamatCetak = new URL(
        'cetak.html?v=' + Date.now(),
        window.location.href
    ).href;

    const tabCetak = window.open(
        alamatCetak,
        '_blank'
    );

    if (!tabCetak) {
        alert(
            'Tab laporan diblokir browser. ' +
            'Izinkan pop-up untuk alamat Laragon, lalu coba lagi.'
        );
    }
}


/*
|--------------------------------------------------------------------------
| MENGAMANKAN TEKS HTML
|--------------------------------------------------------------------------
*/

function escapeHTML(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}


/*
|--------------------------------------------------------------------------
| FORMAT RUPIAH
|--------------------------------------------------------------------------
*/

function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(Number(angka) || 0);
}


/*
|--------------------------------------------------------------------------
| FUNGSI FETCH JSON
|--------------------------------------------------------------------------
|
| Fungsi ini membantu menampilkan pesan error yang lebih jelas jika:
| - file PHP tidak ditemukan;
| - koneksi database gagal;
| - PHP mengeluarkan warning;
| - respons bukan JSON.
|
*/

async function fetchJSON(url, options = {}) {
    const response = await fetch(url, {
        cache: 'no-store',
        ...options
    });

    const responseText = await response.text();

    let result;

    try {
        result = JSON.parse(responseText);
    } catch (error) {
        console.error('URL bermasalah:', url);
        console.error('Respons server:', responseText);

        throw new Error(
            'Respons server bukan JSON. ' +
            'Periksa URL API atau error pada file PHP.'
        );
    }

    if (!response.ok) {
        throw new Error(
            result.message ||
            'Request gagal dengan status HTTP ' + response.status
        );
    }

    return result;
}


/*
|--------------------------------------------------------------------------
| MEMUAT DAFTAR BARANG
|--------------------------------------------------------------------------
*/

async function loadData(page = 1) {
    const tbody = document.getElementById('dataBarang');

    if (!tbody) {
        return;
    }

    const inputCari = document.getElementById('inputCari');

    keywordCari = inputCari
        ? inputCari.value.trim()
        : '';

    const url =
        API_BASE +
        '/get_barang.php?cari=' +
        encodeURIComponent(keywordCari) +
        '&page=' +
        encodeURIComponent(page) +
        '&v=' +
        Date.now();

    tbody.innerHTML = `
        <tr>
            <td colspan="6">
                Memuat data barang...
            </td>
        </tr>
    `;

    try {
        const hasil = await fetchJSON(url);

        if (hasil.status !== 'success') {
            throw new Error(
                hasil.message ||
                'Data barang gagal diambil.'
            );
        }

        tbody.innerHTML = '';

        halamanSaatIni =
            Number(hasil.halaman_saat_ini) || 1;

        totalHalaman =
            Number(hasil.total_halaman) || 1;

        const dataBarang = Array.isArray(hasil.data)
            ? hasil.data
            : [];

        if (dataBarang.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6">
                        Data tidak ditemukan
                    </td>
                </tr>
            `;

            aturPagination();
            return;
        }

        dataBarang.forEach(function (item) {
            const id = Number(item.id) || 0;
            const nama = String(item.nama_barang ?? '');
            const harga = Number(item.harga) || 0;
            const stok = Number(item.stok) || 0;

            const baris = document.createElement('tr');

            const kolomID = document.createElement('td');
            kolomID.textContent = id;

            const kolomGambar = document.createElement('td');

            if (item.gambar) {
                const gambar = document.createElement('img');

                gambar.className = 'thumbnail';

                gambar.src = new URL(
                    String(item.gambar).replace(/^\/+/, ''),
                    API_BASE + '/'
                ).href;

                gambar.alt = nama;

                gambar.onerror = function () {
                    kolomGambar.innerHTML = '';

                    const teksKosong =
                        document.createElement('span');

                    teksKosong.className = 'gambar-kosong';
                    teksKosong.textContent = 'Gambar gagal dimuat';

                    kolomGambar.appendChild(teksKosong);
                };

                kolomGambar.appendChild(gambar);
            } else {
                const teksKosong =
                    document.createElement('span');

                teksKosong.className = 'gambar-kosong';
                teksKosong.textContent = 'Tidak ada';

                kolomGambar.appendChild(teksKosong);
            }

            const kolomNama = document.createElement('td');
            kolomNama.textContent = nama;

            const kolomHarga = document.createElement('td');
            kolomHarga.textContent = formatRupiah(harga);

            const kolomStok = document.createElement('td');
            kolomStok.textContent = stok;

            const kolomAksi = document.createElement('td');

            const tombolEdit = document.createElement('button');

            tombolEdit.type = 'button';
            tombolEdit.className = 'btn-edit';
            tombolEdit.textContent = 'Edit';

            tombolEdit.addEventListener('click', function () {
                editBarang(
                    id,
                    nama,
                    harga,
                    stok
                );
            });

            const tombolHapus = document.createElement('button');

            tombolHapus.type = 'button';
            tombolHapus.className = 'btn-hapus';
            tombolHapus.textContent = 'Hapus';

            tombolHapus.addEventListener('click', function () {
                hapusBarang(id);
            });

            kolomAksi.appendChild(tombolEdit);
            kolomAksi.appendChild(tombolHapus);

            baris.appendChild(kolomID);
            baris.appendChild(kolomGambar);
            baris.appendChild(kolomNama);
            baris.appendChild(kolomHarga);
            baris.appendChild(kolomStok);
            baris.appendChild(kolomAksi);

            tbody.appendChild(baris);
        });

        aturPagination();

    } catch (error) {
        console.error('Gagal memuat daftar barang:', error);

        tbody.innerHTML = `
            <tr>
                <td colspan="6">
                    Gagal memuat data: ${escapeHTML(error.message)}
                </td>
            </tr>
        `;

        halamanSaatIni = 1;
        totalHalaman = 1;

        aturPagination();
    }
}


/*
|--------------------------------------------------------------------------
| MENGATUR PAGINATION
|--------------------------------------------------------------------------
*/

function aturPagination() {
    const infoHalaman =
        document.getElementById('infoHalaman');

    const btnPrev =
        document.getElementById('btnPrev');

    const btnNext =
        document.getElementById('btnNext');

    if (infoHalaman) {
        infoHalaman.textContent =
            'Halaman ' +
            halamanSaatIni +
            ' dari ' +
            totalHalaman;
    }

    if (btnPrev) {
        btnPrev.disabled =
            halamanSaatIni <= 1;
    }

    if (btnNext) {
        btnNext.disabled =
            halamanSaatIni >= totalHalaman;
    }
}


/*
|--------------------------------------------------------------------------
| PINDAH HALAMAN
|--------------------------------------------------------------------------
*/

function pindahHalaman(arah) {
    if (
        arah === 'prev' &&
        halamanSaatIni > 1
    ) {
        loadData(halamanSaatIni - 1);
    }

    if (
        arah === 'next' &&
        halamanSaatIni < totalHalaman
    ) {
        loadData(halamanSaatIni + 1);
    }
}


/*
|--------------------------------------------------------------------------
| PENCARIAN BARANG
|--------------------------------------------------------------------------
*/

let timerPencarian = null;

function cariBarang() {
    clearTimeout(timerPencarian);

    timerPencarian = setTimeout(function () {
        loadData(1);
    }, 300);
}


/*
|--------------------------------------------------------------------------
| MENAMPILKAN PESAN PADA AREA GRAFIK
|--------------------------------------------------------------------------
*/

function tampilkanPesanGrafik(pesan) {
    const chartWrapper =
        document.getElementById('chartWrapper');

    if (!chartWrapper) {
        return;
    }

    chartWrapper.innerHTML = `
        <div style="
            height:100%;
            display:flex;
            align-items:center;
            justify-content:center;
            padding:20px;
            text-align:center;
            color:#64748b;
        ">
            ${escapeHTML(pesan)}
        </div>
    `;
}


/*
|--------------------------------------------------------------------------
| MEMUAT DASHBOARD GRAFIK
|--------------------------------------------------------------------------
*/

async function renderDashboard() {
    const chartTypeElement =
        document.getElementById('chartType');

    const chartWrapper =
        document.getElementById('chartWrapper');

    if (
        !chartTypeElement ||
        !chartWrapper
    ) {
        return;
    }

    if (typeof Chart === 'undefined') {
        tampilkanPesanGrafik(
            'Chart.js gagal dimuat. Periksa koneksi internet.'
        );

        return;
    }

    const url =
        API_BASE +
        '/statistik.php?v=' +
        Date.now();

    try {
        const json = await fetchJSON(url);

        if (json.status !== 'success') {
            throw new Error(
                json.message ||
                'Data statistik gagal diambil.'
            );
        }

        if (
            !json.chart_data ||
            !Array.isArray(json.chart_data.labels) ||
            !Array.isArray(json.chart_data.values)
        ) {
            throw new Error(
                'Format data statistik tidak sesuai.'
            );
        }

        if (json.chart_data.labels.length === 0) {
            tampilkanPesanGrafik(
                'Belum ada data barang untuk ditampilkan.'
            );

            return;
        }

        const chartType = chartTypeElement.value;

        if (chartInstance !== null) {
            chartInstance.destroy();
            chartInstance = null;
        }

        chartWrapper.innerHTML =
            '<canvas id="myChart"></canvas>';

        const canvas =
            document.getElementById('myChart');

        const chartOptions = {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: true,

                    position:
                        chartType === 'pie' ||
                        chartType === 'doughnut'
                            ? 'bottom'
                            : 'top'
                },

                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return (
                                'Harga: ' +
                                formatRupiah(context.raw)
                            );
                        }
                    }
                }
            }
        };

        if (
            chartType === 'bar' ||
            chartType === 'line'
        ) {
            chartOptions.scales = {
                y: {
                    beginAtZero: true,

                    ticks: {
                        callback: function (value) {
                            return formatRupiah(value);
                        }
                    }
                }
            };
        }

        chartInstance = new Chart(canvas, {
            type: chartType,

            data: {
                labels: json.chart_data.labels,

                datasets: [
                    {
                        label: 'Harga Barang',

                        data: json.chart_data.values,

                        backgroundColor: [
                            'rgba(54, 162, 235, 0.65)',
                            'rgba(255, 99, 132, 0.65)',
                            'rgba(255, 206, 86, 0.65)',
                            'rgba(75, 192, 192, 0.65)',
                            'rgba(153, 102, 255, 0.65)'
                        ],

                        borderColor: [
                            'rgba(54, 162, 235, 1)',
                            'rgba(255, 99, 132, 1)',
                            'rgba(255, 206, 86, 1)',
                            'rgba(75, 192, 192, 1)',
                            'rgba(153, 102, 255, 1)'
                        ],

                        borderWidth: 1,
                        tension: 0.35,
                        fill: false,
                        pointRadius: 5,
                        pointHoverRadius: 7
                    }
                ]
            },

            options: chartOptions
        });

    } catch (error) {
        console.error('Gagal memuat grafik:', error);

        tampilkanPesanGrafik(
            'Gagal memuat grafik: ' + error.message
        );
    }
}


/*
|--------------------------------------------------------------------------
| PROSES SIMPAN DAN UPDATE BARANG
|--------------------------------------------------------------------------
*/

async function simpanBarang(event) {
    event.preventDefault();

    const tokenSekarang =
        localStorage.getItem('token_toko');

    if (!tokenSekarang) {
        alert(
            'Token tidak ditemukan. Silakan login ulang.'
        );

        window.location.href = 'login.html';
        return;
    }

    const idBarang =
        document.getElementById('id_barang');

    const inputNama =
        document.getElementById('nama_barang');

    const inputHarga =
        document.getElementById('harga');

    const inputStok =
        document.getElementById('stok');

    const inputGambar =
        document.getElementById('gambar');

    const btnSubmit =
        document.getElementById('btnSubmit');

    const id = idBarang.value;

    const formData = new FormData();

    formData.append(
        'id',
        id
    );

    formData.append(
        'nama_barang',
        inputNama.value
    );

    formData.append(
        'harga',
        inputHarga.value
    );

    formData.append(
        'stok',
        inputStok.value
    );

    if (
        inputGambar.files &&
        inputGambar.files[0]
    ) {
        formData.append(
            'gambar',
            inputGambar.files[0]
        );
    }

    const url =
        id === ''
            ? API_BASE + '/tambah_barang.php'
            : API_BASE + '/edit_barang.php';

    btnSubmit.disabled = true;

    btnSubmit.textContent =
        id === ''
            ? 'Menyimpan...'
            : 'Memperbarui...';

    try {
        const result = await fetchJSON(url, {
            method: 'POST',

            headers: {
                'Authorization': tokenSekarang,
                'X-Authorization': tokenSekarang
            },

            body: formData
        });

        alert(result.message);

        if (result.status !== 'success') {
            return;
        }

        document
            .getElementById('formBarang')
            .reset();

        idBarang.value = '';

        btnSubmit.textContent =
            'Simpan Barang';

        await loadData(halamanSaatIni);
        await renderDashboard();

    } catch (error) {
        console.error('Gagal menyimpan barang:', error);

        alert(
            'Gagal menyimpan barang: ' +
            error.message
        );
    } finally {
        btnSubmit.disabled = false;

        if (idBarang.value === '') {
            btnSubmit.textContent =
                'Simpan Barang';
        }
    }
}


/*
|--------------------------------------------------------------------------
| MENGISI FORM EDIT
|--------------------------------------------------------------------------
*/

function editBarang(id, nama, harga, stok) {
    document
        .getElementById('id_barang')
        .value = id;

    document
        .getElementById('nama_barang')
        .value = nama;

    document
        .getElementById('harga')
        .value = harga;

    document
        .getElementById('stok')
        .value = stok;

    document
        .getElementById('btnSubmit')
        .textContent = 'Update Barang';

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}


/*
|--------------------------------------------------------------------------
| MENGHAPUS BARANG
|--------------------------------------------------------------------------
*/

async function hapusBarang(id) {
    const tokenSekarang =
        localStorage.getItem('token_toko');

    if (!tokenSekarang) {
        alert(
            'Token tidak ditemukan. Silakan login ulang.'
        );

        window.location.href = 'login.html';
        return;
    }

    const konfirmasi = confirm(
        'Yakin ingin menghapus barang ini?'
    );

    if (!konfirmasi) {
        return;
    }

    const formData = new FormData();

    formData.append(
        'id',
        id
    );

    try {
        const result = await fetchJSON(
            API_BASE + '/hapus_barang.php',
            {
                method: 'POST',

                headers: {
                    'Authorization': tokenSekarang,
                    'X-Authorization': tokenSekarang
                },

                body: formData
            }
        );

        alert(result.message);

        if (result.status !== 'success') {
            return;
        }

        await loadData(halamanSaatIni);
        await renderDashboard();

    } catch (error) {
        console.error('Gagal menghapus barang:', error);

        alert(
            'Gagal menghapus barang: ' +
            error.message
        );
    }
}


/*
|--------------------------------------------------------------------------
| MENJALANKAN HALAMAN
|--------------------------------------------------------------------------
*/

document.addEventListener(
    'DOMContentLoaded',
    function () {
        const chartTypeElement =
            document.getElementById('chartType');

        if (chartTypeElement) {
            chartTypeElement.addEventListener(
                'change',
                renderDashboard
            );
        }

        const formBarang =
            document.getElementById('formBarang');

        if (formBarang) {
            formBarang.addEventListener(
                'submit',
                simpanBarang
            );
        }

        loadData(1);
        renderDashboard();
    }
);