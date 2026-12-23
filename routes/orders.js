const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// ===== HELPER KIRIM WA VIA FONNTE =====
async function kirimFonnte(target, message) {
    const token = process.env.FONNTE_TOKEN; // <-- GANTI kalau nama env lo beda
    if (!token) throw new Error('FONNTE_TOKEN belum di-set di env');

    const body = new URLSearchParams();
    body.append('target', target);
    body.append('message', message);

    const res = await fetch('https://api.fonnte.com/send', {
        method: 'POST',
        headers: {
            'Authorization': token,
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body.toString()
    });
    return res.json();
}

// ===== FORMAT NOMOR: 0812... -> 62812... =====
function formatNomor(raw) {
    let d = String(raw).replace(/\D/g, '');
    if (d.startsWith('0')) d = '62' + d.substring(1);
    else if (!d.startsWith('62')) d = '62' + d;
    return d;
}

// ===== POST /api/orders =====
router.post('/', async (req, res) => {
    const { nama, klinik, wa, alamat, jumlah, catatan, produk, harga } = req.body;

    if (!nama || !wa || !alamat || !jumlah) {
        return res.status(400).json({ success: false, message: 'Data tidak lengkap' });
    }

    const waKlien = formatNomor(wa);
    const ADMIN_WA = process.env.ADMIN_WA || '6281229098655'; // nomor lo

    try {
        // 1. SIMPAN KE DATABASE
        await pool.query(
            `INSERT INTO orders (nama, klinik, wa, alamat, jumlah, catatan, produk, harga)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [nama, klinik || '', waKlien, alamat, jumlah, catatan || '', produk || '', harga || '']
        );

        // 2. PESAN KE ADMIN (notif orderan baru)
        let msgAdmin = `🔔 *ORDERAN BARU MASUK!*\n\n`;
        msgAdmin += `📦 Produk: ${produk}\n`;
        msgAdmin += `💰 Harga: ${harga}\n`;
        msgAdmin += `🔢 Jumlah: ${jumlah}\n\n`;
        msgAdmin += `👤 Nama: ${nama}\n`;
        if (klinik) msgAdmin += `🏥 Klinik: ${klinik}\n`;
        msgAdmin += `📱 WA: ${wa}\n`;
        msgAdmin += `📍 Alamat: ${alamat}\n`;
        if (catatan) msgAdmin += `📝 Catatan: ${catatan}\n`;
        await kirimFonnte(ADMIN_WA, msgAdmin);

        // 3. PESAN KONFIRMASI KE KLIEN
        let msgKlien = `Halo ${nama} 👋\n\n`;
        msgKlien += `Terima kasih, pesanan Anda sudah kami terima:\n\n`;
        msgKlien += `📦 ${produk}\n`;
        msgKlien += `🔢 Jumlah: ${jumlah}\n\n`;
        msgKlien += `Tim Medlicensing akan segera menghubungi Anda untuk konfirmasi stok & total pembayaran. 🙏`;
        await kirimFonnte(waKlien, msgKlien);

        res.json({ success: true, message: 'Pesanan terkirim & konfirmasi sudah dikirim via WA' });

    } catch (error) {
        console.error('Error order:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// ===== GET /api/orders (ADMIN) =====
router.get('/', async (req, res) => {
    try {
        const r = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');
        res.json({ success: true, orders: r.rows });
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// ===== PUT /api/orders/:id (UPDATE STATUS) =====
router.put('/:id', async (req, res) => {
    const { status } = req.body;
    const validStatus = ['baru', 'diproses', 'selesai', 'batal'];
    if (!validStatus.includes(status)) {
        return res.status(400).json({ success: false, message: 'Status tidak valid' });
    }
    try {
        await pool.query('UPDATE orders SET status=$1 WHERE id=$2', [status, req.params.id]);
        res.json({ success: true });
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// ===== DELETE /api/orders/:id =====
router.delete('/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM orders WHERE id=$1', [req.params.id]);
        res.json({ success: true });
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

module.exports = router;
