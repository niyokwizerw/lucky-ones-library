const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
    userEmail: { type: String, required: true, trim: true },
    text:      { type: String, required: true, trim: true, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now }
});

const bookSchema = new mongoose.Schema({
    title:       { type: String, required: [true, 'Title is required'], trim: true },
    category:    { type: String, required: [true, 'Category is required'], trim: true },
    description: { type: String, default: '', trim: true },
    content:     { type: String, required: [true, 'Content is required'], maxlength: 20000 },
    pdfUrl:      { type: String, default: null },
    pdfId:       { type: String, default: null },
    coverUrl:    { type: String, default: null },
    coverId:     { type: String, default: null },
    // text pulled out of the PDF so the AI assistant can read it (never sent to visitors)
    pdfText:      { type: String, default: '', select: false },
    pdfTextTried: { type: Boolean, default: false, select: false },
    // summary is written once by the AI and then reused
    aiSummary:   { type: String, default: '' },
    likes:       { type: Number, default: 0 },
    comments:    [commentSchema]
}, { timestamps: true });

module.exports = mongoose.model('Book', bookSchema);