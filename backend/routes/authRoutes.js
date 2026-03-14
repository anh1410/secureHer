const express = require('express');
const router = express.Router();
const User = require('../models/User');

router.post('/register', async (req, res) => {
    try {
        const { name, contacts, keywords } = req.body;

        const cleanName = String(name || '').trim();
        const emergencyContacts = String(contacts || '')
            .split(',')
            .map(contact => contact.trim())
            .filter(Boolean);
        const keywordList = String(keywords || '')
            .split(',')
            .map(keyword => keyword.trim().toLowerCase())
            .filter(Boolean);

        if (!cleanName || !emergencyContacts.length || !keywordList.length) {
            return res.status(400).json({ error: 'Name, contact, and keyword are required.' });
        }

        const user = new User({
            name: cleanName,
            phone: emergencyContacts[0],
            emergencyContacts,
            keywords: keywordList
        });
        await user.save();
        res.status(201).json(user);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

module.exports = router;