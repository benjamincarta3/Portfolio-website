const express = require('express');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files from Pages directory
app.use('/Pages', express.static(path.join(__dirname, '..', 'Pages')));
app.use('/assets', express.static(path.join(__dirname, '..', 'assets')));
app.use('/favicon.svg', express.static(path.join(__dirname, '..', 'favicon.svg')));

// Database setup
const db = new sqlite3.Database('./contacts.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database.');
        createTable();
    }
});

function createTable() {
    db.run(`CREATE TABLE IF NOT EXISTS contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT,
        service TEXT NOT NULL,
        timeline TEXT,
        details TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) {
            console.error('Error creating table:', err.message);
        } else {
            console.log('Contacts table created or already exists.');
        }
    });
}

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'Pages', 'index.html'));
});

app.options('/api/contact', (req, res) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    res.sendStatus(200);
});

app.post('/api/contact', (req, res) => {
    console.log('Received request body:', req.body);
    const { name, email, phone, service, timeline, details } = req.body;

    // Basic validation
    if (!name || !email || !service || !details) {
        return res.status(400).json({
            success: false,
            message: 'Name, email, service, and details are required.'
        });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({
            success: false,
            message: 'Please enter a valid email address.'
        });
    }

    const sql = `INSERT INTO contacts (name, email, phone, service, timeline, details) VALUES (?, ?, ?, ?, ?, ?)`;
    const params = [name, email, phone || null, service, timeline || null, details];

    db.run(sql, params, function(err) {
        if (err) {
            console.error('Error inserting contact:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Failed to save contact information. Please try again.'
            });
        }

        console.log(`Contact saved with ID: ${this.lastID}`);
        res.json({
            success: true,
            message: 'Thank you for your message! I will get back to you soon.',
            contactId: this.lastID
        });
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: 'Something went wrong on the server.'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err.message);
        } else {
            console.log('Database connection closed.');
        }
        process.exit(0);
    });
});
