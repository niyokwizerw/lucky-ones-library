const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    message: { type: String, default: '', trim: true, maxlength: 2000 }
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);