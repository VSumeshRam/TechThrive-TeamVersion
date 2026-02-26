const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// 1. Configuration
const targetState = "Math_Level_1"; 
const TEACHER_API_KEY = "TechThrive_Admin_2026"; // Must match the server!
const SERVER_URL = "http://localhost:3000/upload";

console.log(`[TEACHER TERMINAL] Slicing and transmitting payload for: ${targetState}`);

// 2. Generate Hash & Load Video
const hash = crypto.createHash('sha256').update(targetState).digest('hex').substring(0, 16);
const videoPath = path.join(__dirname, 'sample.mp4');

if (!fs.existsSync(videoPath)) {
    console.error(`[ERROR] Please put a real video named 'sample.mp4' in this folder!`);
    process.exit(1);
}

const realVideoBuffer = fs.readFileSync(videoPath);
const chunkSize = 1024 * 1024; // 1 MB chunks
const totalChunks = Math.ceil(realVideoBuffer.length / chunkSize);

console.log(`[TEACHER] Video loaded. Transmitting ${totalChunks} chunks to remote server...`);

// 3. The Secure Network Transmitter
async function uploadChunks() {
    for (let i = 0; i < totalChunks; i++) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, realVideoBuffer.length);
        const chunkData = realVideoBuffer.slice(start, end);
        const chunkFileName = `${hash}_${i}.dat`;

        try {
            // Send HTTP POST request to the Central Hub
            const response = await fetch(`${SERVER_URL}/${chunkFileName}`, {
                method: 'POST',
                headers: {
                    'x-teacher-key': TEACHER_API_KEY, // The VIP Pass
                    'Content-Type': 'application/octet-stream'
                },
                body: chunkData
            });

            if (response.ok) {
                console.log(`   -> SUCCESS: ${chunkFileName} securely uploaded.`);
            } else {
                console.log(`   -> FAILED: Server rejected ${chunkFileName}. Status: ${response.status}`);
            }
        } catch (error) {
            console.error(`   -> NETWORK ERROR: Cannot reach central server.`);
            break; 
        }
    }
    console.log(`[TEACHER] Transmission complete.`);
}

uploadChunks();