const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    phone: { type: String },
    emergencyContacts: [{ type: String, required: true }], // Array of phone numbers
    keywords: [{ type: String, required: true }],        // Keywords to trigger SOS
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);