const mongoose = require('mongoose');

// One row per request, used to limit login attempts and AI usage.
// Stored in the database because serverless instances don't share memory.
const rateHitSchema = new mongoose.Schema({
    key: { type: String, required: true, index: true },
    createdAt: { type: Date, default: Date.now, expires: 7200 } // auto-deleted after 2 hours
});

module.exports = mongoose.model('RateHit', rateHitSchema);