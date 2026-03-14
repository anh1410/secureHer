const express = require('express');
const router = express.Router();
const twilio = require('twilio');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Incident = require('../models/Incident');
const User = require('../models/User');

const twilioSid = process.env.TWILIO_ACCOUNT_SID || process.env.TWILIO_SID;
const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
const twilioFromNumber = process.env.TWILIO_PHONE_NUMBER || process.env.TWILIO_PHONE;
const twilioMessagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;
const client = twilioSid && twilioAuthToken ? twilio(twilioSid, twilioAuthToken) : null;

const uploadsDir = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (_req, file, cb) => {
        const extension = path.extname(file.originalname) || '.webm';
        cb(null, `incident-${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 50 * 1024 * 1024
    }
});

router.post('/send-sos', async (req, res) => {
    try {
        const { location, userId } = req.body;

        if (!location || typeof location.lat !== 'number' || typeof location.lng !== 'number') {
            return res.status(400).json({ error: 'Invalid location payload.' });
        }

        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ error: 'Valid userId is required.' });
        }

        if (!client) {
            return res.status(500).json({ error: 'Twilio credentials are not configured correctly.' });
        }

        if (!twilioFromNumber && !twilioMessagingServiceSid) {
            return res.status(500).json({ error: 'Twilio sender is not configured. Set TWILIO_PHONE_NUMBER or TWILIO_MESSAGING_SERVICE_SID.' });
        }

        const user = await User.findById(userId).lean();
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const normalizedContacts = Array.isArray(user.emergencyContacts)
            ? user.emergencyContacts.map(contact => String(contact).trim()).filter(Boolean)
            : [];

        if (!normalizedContacts.length) {
            return res.status(400).json({ error: 'No emergency contacts stored for this user.' });
        }

        const googleMapsUrl = `https://www.google.com/maps?q=${location.lat},${location.lng}`;

        const incidentPayload = {
            location: {
                lat: location.lat,
                lng: location.lng
            },
            userId
        };

        const incident = await Incident.create(incidentPayload);

        const messageBody = `EMERGENCY: ${user.name} needs help! Location: ${googleMapsUrl}`;
        const results = await Promise.allSettled(normalizedContacts.map(contact => 
            client.messages.create({
                body: messageBody,
                ...(twilioMessagingServiceSid
                    ? { messagingServiceSid: twilioMessagingServiceSid }
                    : { from: twilioFromNumber }),
                to: contact
            })
        ));

        const sentCount = results.filter(result => result.status === 'fulfilled').length;
        const failedDeliveries = results
            .map((result, index) => ({ result, contact: normalizedContacts[index] }))
            .filter(item => item.result.status === 'rejected')
            .map(item => ({
                contact: item.contact,
                reason: item.result.reason?.message || 'Unknown Twilio error',
                code: item.result.reason?.code || null
            }));

        if (failedDeliveries.length > 0) {
            return res.status(207).json({
                success: false,
                incidentId: incident._id,
                sentCount,
                failedDeliveries,
                error: 'Some emergency messages failed to send.'
            });
        }

        res.json({
            success: true,
            incidentId: incident._id,
            sentCount
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/upload-incident', upload.single('video'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Video file is required.' });
        }

        const { userId, lat, lng } = req.body;
        const incidentPayload = {
            videoUrl: `/uploads/${req.file.filename}`
        };

        if (userId && mongoose.Types.ObjectId.isValid(userId)) {
            incidentPayload.userId = userId;
        }

        const parsedLat = Number(lat);
        const parsedLng = Number(lng);
        if (Number.isFinite(parsedLat) && Number.isFinite(parsedLng)) {
            incidentPayload.location = {
                lat: parsedLat,
                lng: parsedLng
            };
        }

        const incident = await Incident.create(incidentPayload);

        return res.status(201).json({
            success: true,
            incidentId: incident._id,
            videoUrl: incident.videoUrl
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
});

module.exports = router;