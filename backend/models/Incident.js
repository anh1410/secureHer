const mongoose = require('mongoose');

const IncidentSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    videoUrl: String, // Store path or S3/Cloudinary link
    audioUrl: String,
    location: {
        lat: Number,
        lng: Number
    },
    timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Incident', IncidentSchema);