console.log("Starting server script...");

const express = require('express');
const mysql = require('mysql2');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();


// 1. Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// 2. Directory Management
const uploadDir = './uploads';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// 3. Database Connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Goodisbest@1-',
    database: 'university_fee_db1'
});

db.connect((err) => {
    if (err) {
        console.error('❌ Database connection failed: ' + err.message);
    } else {
        console.log('✅ Connected to MySQL Database.');
    }
});

// 4. Multer Middleware
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => {
        cb(null, 'receipt-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// 5. API ROUTES

// CREATE Challan
app.post('/api/challans', (req, res) => {
    const { name, dept, fees, amount, date } = req.body;
    const feeString = Array.isArray(fees) ? fees.join(',') : (fees || '');
    const sql = "INSERT INTO Challans (student_name, department, fee_type, amount, due_date) VALUES (?, ?, ?, ?, ?)";
    db.query(sql, [name, dept, feeString, amount, date], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: err.message });
        }
        res.json({ id: result.insertId });
    });
});

// READ Challan
app.get('/api/challans/:id', (req, res) => {
    const sql = "SELECT * FROM Challans WHERE challan_id = ?";
    db.query(sql, [req.params.id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        if (result.length === 0) return res.status(404).json({ error: "Challan not found" });
        res.json(result[0]);
    });
});

// CREATE Payment
app.post('/api/payments', upload.single('receipt'), (req, res) => {
    const { challan_id, ref_no } = req.body;
    if (!req.file) return res.status(400).send("No file uploaded.");
    const sql = "INSERT INTO Payments (challan_id, reference_no, file_path) VALUES (?, ?, ?)";
    db.query(sql, [challan_id, ref_no, req.file.filename], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Proof submitted successfully!" });
    });
});

// READ Admin All
app.get('/api/admin/all', (req, res) => {
    const sql = `
        SELECT c.*, p.reference_no, p.file_path 
        FROM Challans c 
        LEFT JOIN Payments p ON c.challan_id = p.challan_id
    `;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// UPDATE Status
app.patch('/api/admin/status', (req, res) => {
    const { id, status } = req.body;
    const sql = "UPDATE Challans SET status = ? WHERE challan_id = ?";
    db.query(sql, [status, id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Status updated successfully" });
    });
});

// 6. Server Initialization
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});