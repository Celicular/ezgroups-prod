const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const express = require('express');
const path = require('path');
const csv = require('csv-parser');
const fs = require('fs');
const multer = require('multer');
const cors = require('cors');

const app = express();
const port = 3000;

const upload = multer({ dest: 'uploads/' });

const client = new Client({
    authStrategy: new LocalAuth({ clientId: 'bot1', dataPath: './session' })
});

let qrDataUrl = '';

client.on('qr', async (qr) => {
	

    console.log('QR RECEIVED', qr);
    try {
        qrDataUrl = await qrcode.toDataURL(qr);
        console.log('QR Data URL updated. Open /whatsapp-qr to scan.');
    } catch (err) {
        console.error('Failed to generate QR:', err);
    }
});

// Single route to serve the QR
app.get('/whatsapp-qr', (req, res) => {
    if (!qrDataUrl) return res.send('QR code not ready yet.');
    res.send(`<img src="${qrDataUrl}" />`);
});


client.on('ready', () => console.log('✅ WhatsApp bot ready!'));
client.initialize();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
    origin: '*' 
}));


app.get('/', (req, res) => res.send("Api running"));

function sanitizeNumber(num) {
    if (!num) return null;
    num = num.trim().replace(/\s+/g, '');
    if (num.startsWith('+')) num = num.slice(1);
    if (num.startsWith('0')) num = num.slice(1);
    if (!/^\d{10,15}$/.test(num)) return null;
    if (num.length === 10) num = '91' + num;
    return num;
}

function parseCSV(filePath) {
    return new Promise((resolve, reject) => {
        const results = [];
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', data => results.push(data))
            .on('end', () => resolve(results))
            .on('error', err => reject(err));
    });
}

app.post('/groups', upload.single('csvFile'), async (req, res) => {
    try {
        let { groupName, admin, members } = req.body;

        if (req.file) {
        const csvData = await parseCSV(req.file.path);
        members = csvData.map(row => ({ name: row.name, phone: row.phone }));
        fs.unlinkSync(req.file.path);

        admin = {
            name: req.body.adminName,
            phone: req.body.adminPhone
        };
    }

        if (!groupName) return res.status(400).json({ error: 'Group name is required' });
        if (!admin || !admin.phone) return res.status(400).json({ error: 'Admin phone is required' });
        if (!members || members.length === 0) return res.status(400).json({ error: 'At least one member required' });

        const invalidNumbers = [];
        const sanitizedMembers = members.map(m => {
            const sanitized = sanitizeNumber(m.phone);
            if (!sanitized) invalidNumbers.push(m.phone);
            return { name: m.name, phone: sanitized };
        });

        const sanitizedAdmin = sanitizeNumber(admin.phone);
        if (!sanitizedAdmin) return res.status(400).json({ error: 'Invalid admin number' });
        if (invalidNumbers.length > 0) return res.status(400).json({ error: 'Invalid member numbers', numbers: invalidNumbers });

        const dummyNumber = '919999999999@c.us';

        const group = await client.createGroup(groupName, [dummyNumber]);
        const groupId = group.gid._serialized;
        const chat = await client.getChatById(groupId);

        const inviteNeeded = [];
        for (let member of sanitizedMembers) {
            const memberId = `${member.phone}@c.us`;
            try {
                await chat.addParticipants([memberId]);
                await new Promise(r => setTimeout(r, 1000));
            } catch {
                inviteNeeded.push(member);
            }
        }

        const adminId = `${sanitizedAdmin}@c.us`;

        let refreshedChat = await client.getChatById(groupId);

        let adminParticipant = refreshedChat.participants.find(p => p.id._serialized === adminId);

        if (!adminParticipant) {
            try {
                await refreshedChat.addParticipants([adminId]);
                await new Promise(r => setTimeout(r, 1000));
                refreshedChat = await client.getChatById(groupId);
                adminParticipant = refreshedChat.participants.find(p => p.id._serialized === adminId);
            } catch (err) {
                console.error(`Failed to add admin ${admin.phone}:`, err.message);
            }
        }

        if (adminParticipant) {
            try {
                await refreshedChat.promoteParticipants([adminId]);
                await new Promise(r => setTimeout(r, 1000));
                console.log(`Admin ${adminId} promoted successfully.`);

                await refreshedChat.leave();
                console.log("Bot left after promoting admin.");
            } catch (err) {
                console.error(`Failed to promote admin ${adminId}:`, err.message);
            }
        } else {
            console.warn(`Admin ${adminId} not in group.`);

            const fallback = refreshedChat.participants.find(
                p => !p.isAdmin && p.id._serialized !== client.info.wid._serialized
            );

            if (fallback) {
                try {
                    await refreshedChat.promoteParticipants([fallback.id._serialized]);
                    await new Promise(r => setTimeout(r, 1000));
                    console.log(`Fallback admin promoted: ${fallback.id.user}`);

                    await refreshedChat.leave();
                    console.log("Bot left after promoting fallback admin.");
                } catch (err) {
                    console.error("Failed to promote fallback admin:", err.message);
                }
            } else {
                console.error("No eligible participant to promote. Bot must stay for now.");
            }
        }

        let inviteLink = null;
        if (inviteNeeded.length > 0) {
            try {
                inviteLink = await chat.getInviteCode();
            } catch (err) {
                console.error('Failed to generate invite link:', err.message);
            }
        }

        res.json({
            message: 'Group created successfully!',
            groupId,
            inviteLink,
            inviteRequiredFor: inviteNeeded
        });

    } catch (err) {
        console.error('Server error:', err);
        res.status(500).json({ error: 'Server error', details: err.message });
    }
});

app.listen(port, () => console.log(`Server running on http://localhost:${port}`));