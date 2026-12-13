const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// 1. GET PRODUK AKTIF (Untuk Landing Page)
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM products WHERE status = 'active' ORDER BY created_at DESC"
        );
        res.json({ success: true, products: result.rows });
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// 2. GET SEMUA PRODUK (Untuk Admin)
router.get('/all', async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM products ORDER BY created_at DESC"
        );
        res.json({ success: true, products: result.rows });
    } catch (error) {
        console.error('Error fetching all products:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// 3. TAMBAH PRODUK BARU
router.post('/', async (req, res) => {
    const { nama, kategori, deskripsi, harga, gambar_url } = req.body;
    try {
        const result = await pool.query(
            `INSERT INTO products (nama, kategori, deskripsi, harga, gambar_url, status) 
             VALUES ($1, $2, $3, $4, $5, 'active') RETURNING *`,
            [nama, kategori || 'alkes', deskripsi, harga, gambar_url || null]
        );
        res.json({ success: true, product: result.rows[0] });
    } catch (error) {
        console.error('Error adding product:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// 4. UPDATE PRODUK
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { nama, kategori, deskripsi, harga, gambar_url, status } = req.body;
    try {
        const result = await pool.query(
            `UPDATE products SET nama=$1, kategori=$2, deskripsi=$3, harga=$4, gambar_url=$5, status=$6 
             WHERE id=$7 RETURNING *`,
            [nama, kategori, deskripsi, harga, gambar_url, status, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
        }
        res.json({ success: true, product: result.rows[0] });
    } catch (error) {
        console.error('Error updating product:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// 5. HAPUS PRODUK
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query("DELETE FROM products WHERE id = $1", [id]);
        res.json({ success: true, message: 'Produk dihapus' });
    } catch (error) {
        console.error('Error deleting product:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
