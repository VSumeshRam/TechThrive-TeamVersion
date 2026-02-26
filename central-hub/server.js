const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// The Secret Password (In a real startup, this goes in a .env file)
const TEACHER_API_KEY = "TechThrive_Admin_2026";

app.use(cors());

// Ensure lessons folder exists
const lessonsDir = path.join(__dirname, 'lessons');
if (!fs.existsSync(lessonsDir)) {
    fs.mkdirSync(lessonsDir);
}

// 1. THE BOUNCER: Secure Upload Endpoint
// Accepts raw binary data, but ONLY if the API key matches
app.post('/upload/:filename', express.raw({ type: 'application/octet-stream', limit: '10mb' }), (req, res) => {
    const providedKey = req.headers['x-teacher-key'];

    // Security Check
    if (providedKey !== TEACHER_API_KEY) {
        console.log(`[SECURITY ALERT] Blocked unauthorized upload attempt.`);
        return res.status(401).send("UNAUTHORIZED: Invalid or missing API Key.");
    }

    const filename = req.params.filename;
    const filePath = path.join(lessonsDir, filename);

    // Write the authorized chunk to the server
    fs.writeFileSync(filePath, req.body);
    console.log(`[SERVER] Authorized payload received and stored: ${filename}`);
    
    res.status(200).send("Chunk securely uploaded.");
});

// 2. THE BLIND DISPENSER: (What the students use to download)
app.get('/lessons/:filename', (req, res) => {
    const filePath = path.join(lessonsDir, req.params.filename);
    
    if (fs.existsSync(filePath)) {
        res.sendFile(filePath);
    } else {
        res.status(404).send('Payload not found');
    }
});
// 3. THE BLIND INVENTORY: Returns a list of encrypted metadata files
app.get('/catalog-meta', (req, res) => {
    if (!fs.existsSync(lessonsDir)) return res.json([]);
    
    const files = fs.readdirSync(lessonsDir);
    // Find only the files ending in _meta.dat
    const metaFiles = files.filter(f => f.endsWith('_meta.dat'));
    
    res.json(metaFiles); 
});
app.listen(PORT, () => {
    console.log(`[BLIND HUB ACTIVE] Listening on Port ${PORT}`);
    console.log(`[SECURITY] Teacher Upload API is locked and secured.`);
});