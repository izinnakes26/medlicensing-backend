const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// 1. GET TESTIMONI YANG SUDAH DI-APPROVE (Untuk Landing Page)
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM testimonials WHERE status = 'approved' ORDER BY created_at DESC LIMIT 10"
        );
        res.json({ success: true, testimonials: result.rows });
    } catch (error) {
        console.error('Error fetching approved testimonials:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// 2. GET SEMUA TESTIMONI (Untuk Admin Dashboard - termasuk yang pending)
router.get('/all', async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM testimonials ORDER BY created_at DESC"
        );
        res.json({ success: true, testimonials: result.rows });
    } catch (error) {
        console.error('Error fetching all testimonials:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// 3. TAMBAH TESTIMONI BARU (Dari Admin Dashboard)
router.post('/', async (req, res) => {
    const { nama, profesi, pesan, rating } = req.body;
    try {
        const result = await pool.query(
            "INSERT INTO testimonials (nama, profesi, pesan, rating, status) VALUES ($1, $2, $3, $4, 'approved') RETURNING *",
            [nama, profesi, pesan, rating || 5]
        );
        res.json({ success: true, testimonial: result.rows[0] });
    } catch (error) {
        console.error('Error adding testimonial:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// 4. UBAH STATUS TESTIMONI (Approve/Reject dari Admin Dashboard)
router.put('/:id/status', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    try {
        const result = await pool.query(
            "UPDATE testimonials SET status = $1 WHERE id = $2 RETURNING *",
            [status, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Testimoni tidak ditemukan' });
        }
        res.json({ success: true, testimonial: result.rows[0] });
    } catch (error) {
        console.error('Error updating testimonial status:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// 5. HAPUS TESTIMONI
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query("DELETE FROM testimonials WHERE id = $1", [id]);
        res.json({ success: true, message: 'Testimoni dihapus' });
    } catch (error) {
        console.error('Error deleting testimonial:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
