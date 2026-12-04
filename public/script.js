// ============================================
// LUCKY ONES LIBRARY - frontend/script.js (v5)
// ============================================

// Same origin as the website, so it works on localhost and on the live site.
const API = '/api';

// ---------- Helpers ----------
function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
}

// Logout (done in each page) only removes "isAdmin", so drop the token with it.
if (sessionStorage.getItem('isAdmin') !== 'true') sessionStorage.removeItem('adminToken');

function isAdmin() {
    return sessionStorage.getItem('isAdmin') === 'true' && !!sessionStorage.getItem('adminToken');
}

// Admin requests carry the login token; the server is what really protects them.
async function adminRequest(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    const token = sessionStorage.getItem('adminToken');
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
        sessionStorage.removeItem('adminToken');
        sessionStorage.removeItem('isAdmin');
        alert('Your admin session has expired. Please log in again.');
        window.location.href = 'admin-login.html';
        throw new Error('unauthorized');
    }
    return res;
}

async function errorMessage(res, fallback) {
    try { const data = await res.json(); return data.msg || fallback; }
    catch { return fallback; }
}

// ---------- Styles for the live search box and the AI panel ----------
(function injectStyles() {
    const css = `
    .search-box { position: relative; }
    .search-box.has-live input { padding-right: 40px; }
    .search-go { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); width: 30px; height: 30px;
        border: none; border-radius: 50%; background: none; color: var(--gold-main); cursor: pointer; }
    .search-go:hover { background: rgba(185,147,90,0.15); }
    .live-results { display: none; position: absolute; top: calc(100% + 10px); right: 0; width: min(380px, 90vw);
        max-height: 60vh; overflow-y: auto; background: var(--dark-2); border: 1px solid var(--glass-border);
        border-radius: var(--radius); box-shadow: var(--shadow-deep); z-index: 1500; }
    .live-item { display: flex; align-items: center; gap: 12px; padding: 11px 14px; text-decoration: none;
        color: var(--text-white); border-bottom: 1px solid var(--glass-border); }
    .live-item:last-child { border-bottom: none; }
    .live-item:hover { background: rgba(185,147,90,0.1); }
    .live-item i { color: var(--gold-main); width: 18px; text-align: center; }
    .live-item strong { display: block; font-size: 0.88rem; font-weight: 600; }
    .live-item span { display: block; font-size: 0.72rem; color: var(--text-muted); letter-spacing: 1px; text-transform: uppercase; }
    .live-empty { padding: 16px; color: var(--text-muted); font-size: 0.88rem; }
    @media (max-width: 600px) { .live-results { left: 0; right: 0; width: auto; } }

    .ai-panel { margin-top: 28px; padding: 20px; border: 1px solid var(--glass-border); border-radius: var(--radius); background: var(--glass); }
    .ai-title { color: var(--gold-main); font-family: 'Playfair Display', serif; font-size: 1.05rem; margin-bottom: 6px; }
    .ai-hint { color: var(--text-muted); font-size: 0.85rem; margin-bottom: 14px; }
    .ai-answer { white-space: pre-wrap; background: var(--dark-3); border-left: 3px solid var(--gold-main);
        padding: 14px 16px; border-radius: 8px; margin-top: 12px; color: var(--text-white); font-size: 0.92rem; line-height: 1.75; }
    .ai-answer.ai-error { border-left-color: #e74c3c; color: #e0a39c; }
    .ai-ask { display: flex; gap: 10px; margin-top: 16px; flex-wrap: wrap; }
    .ai-ask input { flex: 1; min-width: 180px; background: var(--dark-4); color: var(--text-white); border: 1px solid var(--glass-border);
        border-radius: 30px; padding: 10px 16px; font-size: 0.88rem; font-family: 'Inter', sans-serif; }
    .ai-ask input:focus { outline: none; border-color: var(--gold-main); }
    `;
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
})();

// ============================================
// 1. SLIDESHOW
// ============================================
let currentSlide = 0;
const slides = document.querySelectorAll('.slide-img');
function nextSlide() {
    if (slides.length === 0) return;
    slides[currentSlide].classList.remove('active');
    currentSlide = (currentSlide + 1) % slides.length;
    slides[currentSlide].classList.add('active');
}
if (slides.length > 0) setInterval(nextSlide, 4000);

// ============================================
// 2. WISDOM QUOTES
// ============================================
const wisdomQuotes = [
    '"The only true wisdom is in knowing you know nothing." — Socrates',
    '"Science is what you know. Philosophy is what you don\'t know." — Bertrand Russell',
    '"The unexamined life is not worth living." — Socrates',
    '"Turn your wounds into wisdom." — Oprah Winfrey',
    '"Be wise with speed; a fool at forty is a fool indeed." — Edward Young',
    '"The journey of a thousand miles begins with one step." — Lao Tzu',
    '"Climb the mountain not to plant your flag, but to embrace the challenge." — Unknown',
    '"Wisdom begins in wonder." — Socrates',
    '"There is no wealth like knowledge, no poverty like ignorance." — Ali Ibn Abi Talib',
    '"Do not go where the path may lead; go instead where there is no path and leave a trail." — Emerson'
];
let quoteIndex = 0;
function rotateQuotes() {
    const el = document.getElementById('quoteDisplay');
    if (!el) return;
    el.style.opacity = 0;
    setTimeout(() => {
        el.innerText = wisdomQuotes[quoteIndex];
        el.style.opacity = 1;
        quoteIndex = (quoteIndex + 1) % wisdomQuotes.length;
    }, 500);
}
setInterval(rotateQuotes, 7000);

// ============================================
// 3. FILE PICKER HELPERS
// ============================================
function triggerFile(inputId) { document.getElementById(inputId).click(); }

function onFileSelected(inputId, labelId, icon) {
    const file = document.getElementById(inputId).files[0];
    const label = document.getElementById(labelId);
    if (!label) return;
    if (file) {
        label.classList.add('selected');
        label.innerHTML = `<i class="fas fa-check-circle"></i> <span>${esc(file.name)}</span>`;
    } else {
        label.classList.remove('selected');
        label.innerHTML = `<i class="${icon}"></i> <span>Click to choose file from your device</span>`;
    }
}

function triggerBookFile()    { triggerFile('bFile'); }
function onBookFileSelected() { onFileSelected('bFile', 'bFileLabel', 'fas fa-file-pdf'); }
function triggerBookImage()    { triggerFile('bImage'); }
function onBookImageSelected() { onFileSelected('bImage', 'bImageLabel', 'fas fa-image'); }
function triggerPoemFile()    { triggerFile('pFile'); }
function onPoemFileSelected() { onFileSelected('pFile', 'pFileLabel', 'fas fa-file-pdf'); }

// ============================================
// 4. CARDS
// ============================================
function bookCard(b) {
    const deleteBtn = isAdmin()
        ? `<button class="btn-delete" onclick="deleteBook('${b._id}')"><i class="fas fa-trash"></i></button>` : '';
    const cover = b.coverUrl
        ? `<div class="card-cover" style="background-image:url('${esc(b.coverUrl)}')"></div>`
        : `<div class="card-cover card-cover-placeholder"><i class="fas fa-book-open"></i></div>`;
    const downloadBtn = b.pdfUrl
        ? `<a class="btn-download-card" href="${API}/books/${b._id}/download" onclick="downloadPdf(event,'books','${b._id}')" title="Download PDF"><i class="fas fa-download"></i></a>` : '';
    const desc = (b.description || b.content || '').substring(0, 100);

    return `
        <div class="book-card" id="card-${b._id}">
            ${cover}
            <div class="card-body">
                <div class="book-card-category"><i class="fas fa-tag"></i> &nbsp;${esc(b.category)}</div>
                <h3 onclick="openBook('${b._id}')">${esc(b.title)}</h3>
                <p>${esc(desc)}...</p>
                <div class="book-card-footer">
                    <button class="btn-read" onclick="openBook('${b._id}')"><i class="fas fa-book-open"></i> Read</button>
                    ${downloadBtn}
                    ${deleteBtn}
                </div>
            </div>
        </div>`;
}

function poemCard(p) {
    const deleteBtn = isAdmin()
        ? `<button class="btn-delete" onclick="deletePoem('${p._id}')"><i class="fas fa-trash"></i></button>` : '';
    const cover = p.coverUrl
        ? `<div class="card-cover" style="background-image:url('${esc(p.coverUrl)}')"></div>`
        : `<div class="card-cover card-cover-placeholder"><i class="fas fa-feather-alt"></i></div>`;
    const downloadBtn = p.pdfUrl
        ? `<a class="btn-download-card" href="${API}/poems/${p._id}/download" onclick="downloadPdf(event,'poems','${p._id}')" title="Download PDF"><i class="fas fa-download"></i></a>` : '';
    const desc = (p.description || p.content || '').substring(0, 100);

    return `
        <div class="poem-card" id="card-${p._id}">
            ${cover}
            <div class="card-body">
                <div class="poem-card-category"><i class="fas fa-feather-alt"></i> &nbsp;${esc(p.author || 'Unknown')}</div>
                <h3 onclick="openPoem('${p._id}')">${esc(p.title)}</h3>
                <p class="poem-preview">${esc(desc)}...</p>
                <div class="book-card-footer">
                    <button class="btn-read" onclick="openPoem('${p._id}')"><i class="fas fa-eye"></i> Read</button>
                    ${downloadBtn}
                    ${deleteBtn}
                </div>
            </div>
        </div>`;
}

// ============================================
// 5. FETCH BOOKS / POEMS
// ============================================
const EMPTY = msg => `<p style="color:var(--text-muted); grid-column:1/-1;">${msg}</p>`;
const FAILED = '<p style="color:#e74c3c; grid-column:1/-1;"><i class="fas fa-exclamation-triangle"></i> &nbsp;Could not load data. Please refresh the page.</p>';

let allBooks = [];
let allPoems = [];
let dataReady = false;

async function fetchBooks() {
    try {
        const res = await fetch(`${API}/books`);
        if (!res.ok) throw new Error('bad response');
        allBooks = await res.json();

        const latestEl = document.getElementById('latestBooks');
        if (latestEl) {
            latestEl.innerHTML = allBooks.length === 0
                ? EMPTY('No books yet. Check back soon!')
                : allBooks.slice(0, 3).map(bookCard).join('');
        }
        const gridEl = document.getElementById('allBooksGrid');
        if (gridEl) {
            gridEl.innerHTML = allBooks.length === 0
                ? EMPTY('No books in the library yet.')
                : allBooks.map(bookCard).join('');
        }
        updateStats(allBooks, null);
    } catch (err) {
        console.error('fetchBooks error:', err);
        const el = document.getElementById('latestBooks') || document.getElementById('allBooksGrid');
        if (el) el.innerHTML = FAILED;
    }
}

async function fetchPoems() {
    try {
        const res = await fetch(`${API}/poems`);
        if (!res.ok) throw new Error('bad response');
        allPoems = await res.json();

        const latestEl = document.getElementById('latestPoems');
        if (latestEl) {
            latestEl.innerHTML = allPoems.length === 0
                ? EMPTY('No poems yet. Check back soon!')
                : allPoems.slice(0, 3).map(poemCard).join('');
        }
        const gridEl = document.getElementById('allPoemsGrid');
        if (gridEl) {
            gridEl.innerHTML = allPoems.length === 0
                ? EMPTY('No poems in the collection yet.')
                : allPoems.map(poemCard).join('');
        }
        updateStats(null, allPoems);
    } catch (err) {
        console.error('fetchPoems error:', err);
        const el = document.getElementById('latestPoems') || document.getElementById('allPoemsGrid');
        if (el) el.innerHTML = FAILED;
    }
}

// ============================================
// 6. STATS BAR
// ============================================
let _books = [], _poems = [];
function updateStats(books, poems) {
    if (books !== null) _books = books;
    if (poems !== null) _poems = poems;
    const all = [..._books, ..._poems];
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    set('statBooks', _books.length);
    set('statPoems', _poems.length);
    set('statLikes', all.reduce((s, i) => s + (i.likes || 0), 0));
    set('statComments', all.reduce((s, i) => s + (i.comments ? i.comments.length : 0), 0));
}

// ============================================
// 7. HOME MESSAGE
// ============================================
async function fetchAdminMessage() {
    try {
        const res = await fetch(`${API}/message`);
        if (!res.ok) return;
        const data = await res.json();
        const box = document.getElementById('adminMessageBox');
        const text = document.getElementById('adminMessageText');
        if (box && text) {
            if (data.message && data.message.trim() !== '') {
                text.innerText = data.message;
                box.style.display = 'block';
            } else {
                box.style.display = 'none';
            }
        }
    } catch (err) { console.error('fetchAdminMessage error:', err); }
}

async function saveAdminMessage() {
    const msg = document.getElementById('adminMsgInput').value.trim();
    if (!msg) { alert('Please write a message before saving.'); return; }
    try {
        const res = await adminRequest(`${API}/message`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: msg })
        });
        if (res.ok) { alert('Message published on Home!'); fetchAdminMessage(); }
        else alert(await errorMessage(res, 'Could not save the message.'));
    } catch (err) { if (err.message !== 'unauthorized') alert('Could not connect to the server.'); }
}

async function clearAdminMessage() {
    try {
        const res = await adminRequest(`${API}/message`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: '' })
        });
        if (!res.ok) { alert(await errorMessage(res, 'Could not clear the message.')); return; }
        const box = document.getElementById('adminMessageBox');
        if (box) box.style.display = 'none';
        const inp = document.getElementById('adminMsgInput');
        if (inp) inp.value = '';
        alert('Message cleared.');
    } catch (err) { if (err.message !== 'unauthorized') alert('Could not connect to the server.'); }
}

// ============================================
// 8. UPLOAD BOOK / POEM (admin)
// Files go straight from the browser to Cloudinary (the server only signs the
// upload and saves the links), so big PDFs work on any hosting.
// ============================================
const MAX_FILE_MB = 10;

async function uploadToCloudinary(file, kind) {
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
        throw new Error(`"${file.name}" is bigger than ${MAX_FILE_MB}MB.`);
    }
    const sigRes = await adminRequest(`${API}/uploads/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, filename: file.name })
    });
    if (!sigRes.ok) throw new Error(await errorMessage(sigRes, 'Could not start the upload.'));
    const s = await sigRes.json();

    const form = new FormData();
    form.append('file', file);
    form.append('api_key', s.apiKey);
    form.append('timestamp', s.timestamp);
    form.append('signature', s.signature);
    form.append('folder', s.folder);
    form.append('public_id', s.publicId);
    if (s.allowedFormats) form.append('allowed_formats', s.allowedFormats);

    const up = await fetch(
        `https://api.cloudinary.com/v1_1/${s.cloudName}/${s.resourceType}/upload`,
        { method: 'POST', body: form }
    );
    const data = await up.json().catch(() => ({}));
    if (!up.ok) throw new Error(data?.error?.message || 'Upload to storage failed.');
    return { url: data.secure_url, id: data.public_id };
}

async function publishItem(kind, fields, pdfFile, imageFile, button, idleHtml, successText) {
    const setBusy = text => { button.innerHTML = `<i class="fas fa-spinner fa-spin"></i> &nbsp; ${text}`; };
    button.disabled = true;
    setBusy('Uploading...');
    try {
        const body = { ...fields };
        if (pdfFile) {
            setBusy('Uploading PDF...');
            const f = await uploadToCloudinary(pdfFile, 'pdf');
            body.pdfUrl = f.url; body.pdfId = f.id;
        }
        if (imageFile) {
            setBusy('Uploading image...');
            const f = await uploadToCloudinary(imageFile, 'image');
            body.coverUrl = f.url; body.coverId = f.id;
        }
        setBusy('Saving...');
        const res = await adminRequest(`${API}/${kind}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        if (res.ok) { alert(successText); location.reload(); return; }
        alert(await errorMessage(res, 'Something went wrong. Please try again.'));
    } catch (err) {
        if (err.message !== 'unauthorized') alert(err.message || 'Could not connect to the server.');
    }
    button.disabled = false;
    button.innerHTML = idleHtml;
}

async function uploadBook() {
    const title = document.getElementById('bTitle').value.trim();
    const category = document.getElementById('bCat').value.trim();
    const description = document.getElementById('bDescription').value.trim();
    const content = document.getElementById('bContent').value.trim();
    const pdfFile = document.getElementById('bFile').files[0];
    const imageFile = document.getElementById('bImage').files[0];

    if (!title || !category || !content) {
        alert('Please fill in Title, Category and Content before publishing.');
        return;
    }
    const button = document.querySelector('#formBook .btn-primary');
    await publishItem('books', { title, category, description, content }, pdfFile, imageFile,
        button, '<i class="fas fa-upload"></i> &nbsp; Publish Book', 'Book published successfully!');
}

async function uploadPoem() {
    const title = document.getElementById('pTitle').value.trim();
    const author = document.getElementById('pAuthor').value.trim();
    const description = document.getElementById('pDescription').value.trim();
    const content = document.getElementById('pContent').value.trim();
    const pdfFile = document.getElementById('pFile').files[0];
    const imageFile = document.getElementById('pImage').files[0];

    if (!title || !content) {
        alert('Please fill in the Title and Poem Content before publishing.');
        return;
    }
    const button = document.querySelector('#formPoem .btn-primary');
    await publishItem('poems', { title, author: author || 'Damie', description, content }, pdfFile, imageFile,
        button, '<i class="fas fa-feather-alt"></i> &nbsp; Publish Poem', 'Poem published successfully!');
}

// ============================================
// 8b. PDF DOWNLOAD
// Saves the PDF from the browser. If that is blocked, the server sends you to a
// download link instead.
// ============================================
function findItem(kind, id) {
    return (kind === 'books' ? allBooks : allPoems).find(x => x._id === id);
}

async function downloadPdf(event, kind, id) {
    event.preventDefault();
    const backup = `${API}/${kind}/${id}/download`;
    try {
        let item = findItem(kind, id);
        if (!item) {
            const r = await fetch(`${API}/${kind}/${id}`);
            if (!r.ok) throw new Error('not found');
            item = await r.json();
        }
        const res = await fetch(item.pdfUrl);
        if (!res.ok) throw new Error('blocked');
        const blob = await res.blob();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = ((item.title || 'document').replace(/[^\w\- ]+/g, '').trim() || 'document') + '.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    } catch {
        window.location.href = backup;
    }
}

// ============================================
// 9. DELETE (admin)
// ============================================
async function deleteItem(kind, id, label) {
    if (!confirm(`Are you sure you want to permanently delete this ${label}?`)) return;
    try {
        const res = await adminRequest(`${API}/${kind}/${id}`, { method: 'DELETE' });
        if (res.ok) {
            document.getElementById(`card-${id}`)?.remove();
            alert(`${label[0].toUpperCase() + label.slice(1)} deleted.`);
        } else {
            alert(await errorMessage(res, 'Could not delete.'));
        }
    } catch (err) { if (err.message !== 'unauthorized') alert('Could not connect to the server.'); }
}
const deleteBook = id => deleteItem('books', id, 'book');
const deletePoem = id => deleteItem('poems', id, 'poem');

// ============================================
// 10. AI READING ASSISTANT
// ============================================
let aiAvailable = false;
async function checkAI() {
    try {
        const res = await fetch(`${API}/ai/status`);
        aiAvailable = res.ok && (await res.json()).enabled === true;
    } catch { aiAvailable = false; }
}

const aiNames = kind => (kind === 'books' ? 'book' : 'poem');
const aiEl = (kind, part) => document.getElementById(`${aiNames(kind)}Ai${part}`);

function showAIText(el, text, isError = false) {
    el.textContent = text;
    el.classList.toggle('ai-error', isError);
    el.style.display = 'block';
}

function mountAIPanel(kind, item) {
    const box = document.getElementById(kind === 'books' ? 'bookAI' : 'poemAI');
    if (!box) return;
    if (!aiAvailable) { box.innerHTML = ''; return; }
    const n = aiNames(kind);
    box.innerHTML = `
        <div class="ai-panel">
            <div class="ai-title"><i class="fas fa-robot"></i> &nbsp;AI Reading Assistant</div>
            <p class="ai-hint">Get a quick summary, or ask anything about this ${n}.</p>
            <button class="btn-secondary" id="${n}AiSummaryBtn" onclick="aiSummary('${kind}')">
                <i class="fas fa-align-left"></i> Summarize this ${n}
            </button>
            <div class="ai-answer" id="${n}AiSummary" style="display:none;"></div>
            <div class="ai-ask">
                <input type="text" id="${n}AiQuestion" maxlength="500" placeholder="Ask a question about this ${n}..."
                       onkeydown="if(event.key==='Enter') aiAsk('${kind}')">
                <button class="btn-primary" id="${n}AiAskBtn" onclick="aiAsk('${kind}')">
                    <i class="fas fa-paper-plane"></i> Ask
                </button>
            </div>
            <div class="ai-answer" id="${n}AiAnswer" style="display:none;"></div>
        </div>`;
    if (item && item.aiSummary) showAIText(aiEl(kind, 'Summary'), item.aiSummary);
}

async function aiCall(kind, body) {
    const id = kind === 'books' ? currentBookId : currentPoemId;
    const res = await fetch(`${API}/${kind}/${id}/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.msg || 'The AI assistant could not answer right now.');
    return data.answer;
}

async function aiSummary(kind) {
    const btn = aiEl(kind, 'SummaryBtn');
    const out = aiEl(kind, 'Summary');
    btn.disabled = true;
    showAIText(out, 'Reading and summarizing... this can take a few seconds.');
    try { showAIText(out, await aiCall(kind, { mode: 'summary' })); }
    catch (err) { showAIText(out, err.message, true); }
    btn.disabled = false;
}

async function aiAsk(kind) {
    const input = aiEl(kind, 'Question');
    const btn = aiEl(kind, 'AskBtn');
    const out = aiEl(kind, 'Answer');
    const question = input.value.trim();
    if (!question) { input.focus(); return; }
    btn.disabled = true;
    showAIText(out, 'Thinking...');
    try { showAIText(out, await aiCall(kind, { mode: 'ask', question })); }
    catch (err) { showAIText(out, err.message, true); }
    btn.disabled = false;
}

// ============================================
// 11. READER MODALS
// (The Home page has no modal, so it sends you to the page that does.)
// ============================================
let currentBookId = null;
async function openBook(id) {
    if (!document.getElementById('bookModal')) {
        window.location.href = `books.html?open=${id}`;
        return;
    }
    currentBookId = id;
    try {
        const res = await fetch(`${API}/books/${id}`);
        if (!res.ok) throw new Error('not found');
        const book = await res.json();

        document.getElementById('mTitle').innerText = book.title;
        document.getElementById('mContent').innerText = book.content;
        document.getElementById('mLikeCount').innerText = book.likes || 0;

        const readPdf = document.getElementById('mReadPdf');
        const dl = document.getElementById('mDownload');
        if (readPdf) {
            readPdf.href = `${API}/books/${id}/pdf`;
            readPdf.style.display = book.pdfUrl ? 'inline-flex' : 'none';
        }
        if (dl) {
            dl.href = `${API}/books/${id}/download`;
            dl.onclick = e => downloadPdf(e, 'books', id);
            dl.style.display = book.pdfUrl ? 'inline-flex' : 'none';
        }

        mountAIPanel('books', book);
        renderComments('mCommentsList', book.comments);
        document.getElementById('bookModal').style.display = 'block';
        document.body.style.overflow = 'hidden';
    } catch (err) { alert('Could not load this book.'); console.error(err); }
}

function closeBook() {
    const modal = document.getElementById('bookModal');
    if (!modal) return;
    modal.style.display = 'none';
    document.body.style.overflow = '';
    currentBookId = null;
}

let currentPoemId = null;
async function openPoem(id) {
    if (!document.getElementById('poemModal')) {
        window.location.href = `poems.html?open=${id}`;
        return;
    }
    currentPoemId = id;
    try {
        const res = await fetch(`${API}/poems/${id}`);
        if (!res.ok) throw new Error('not found');
        const poem = await res.json();

        document.getElementById('mPoemTitle').innerText = poem.title;
        document.getElementById('mPoemAuthor').innerText = `By ${poem.author || 'Unknown'}`;
        document.getElementById('mPoemContent').innerText = poem.content;
        document.getElementById('mPoemLikeCount').innerText = poem.likes || 0;

        const readPdf = document.getElementById('mPoemReadPdf');
        const pdl = document.getElementById('mPoemDownload');
        if (readPdf) {
            readPdf.href = `${API}/poems/${id}/pdf`;
            readPdf.style.display = poem.pdfUrl ? 'inline-flex' : 'none';
        }
        if (pdl) {
            pdl.href = `${API}/poems/${id}/download`;
            pdl.onclick = e => downloadPdf(e, 'poems', id);
            pdl.style.display = poem.pdfUrl ? 'inline-flex' : 'none';
        }
        const delBtn = document.getElementById('poemDeleteBtn');
        if (delBtn) delBtn.style.display = isAdmin() ? 'inline-flex' : 'none';

        mountAIPanel('poems', poem);
        renderComments('mPoemCommentsList', poem.comments);
        document.getElementById('poemModal').style.display = 'block';
        document.body.style.overflow = 'hidden';
    } catch (err) { alert('Could not load this poem.'); console.error(err); }
}

function closePoem() {
    const modal = document.getElementById('poemModal');
    if (!modal) return;
    modal.style.display = 'none';
    document.body.style.overflow = '';
    currentPoemId = null;
}

function deletePoemModal() {
    if (currentPoemId) { const id = currentPoemId; closePoem(); deletePoem(id); }
}

function renderComments(containerId, comments) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!comments || comments.length === 0) {
        el.innerHTML = '<p style="color:var(--text-muted); font-size:0.88rem;">No comments yet. Be the first!</p>';
        return;
    }
    el.innerHTML = comments.map(c => `
        <div class="comment-item">
            <strong>${esc(c.userEmail)}</strong>
            <p>${esc(c.text)}</p>
        </div>`).join('');
}

// ============================================
// 12. LIKES (one like per browser per item) + COMMENTS
// ============================================
function alreadyLiked(key) {
    try { return (JSON.parse(localStorage.getItem('liked') || '[]')).includes(key); }
    catch { return false; }
}
function rememberLike(key) {
    try {
        const list = JSON.parse(localStorage.getItem('liked') || '[]');
        list.push(key);
        localStorage.setItem('liked', JSON.stringify(list));
    } catch { /* ignore */ }
}

async function likeItem(kind, id, countElId) {
    if (!id) return;
    const key = `${kind}:${id}`;
    if (alreadyLiked(key)) { alert('You already liked this. Thank you!'); return; }
    try {
        const res = await fetch(`${API}/${kind}/${id}/like`, { method: 'POST' });
        if (!res.ok) return;
        const data = await res.json();
        document.getElementById(countElId).innerText = data.likes;
        rememberLike(key);
    } catch (err) { console.error('Like error:', err); }
}
const likeBook = () => likeItem('books', currentBookId, 'mLikeCount');
const likePoem = () => likeItem('poems', currentPoemId, 'mPoemLikeCount');

async function sendComment(kind, id, emailId, textId, reopen) {
    if (!id) return;
    const email = document.getElementById(emailId).value.trim();
    const text = document.getElementById(textId).value.trim();
    if (!email || !text) { alert('Please enter your email and comment.'); return; }
    try {
        const res = await fetch(`${API}/${kind}/${id}/comment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, text })
        });
        if (res.ok) {
            document.getElementById(emailId).value = '';
            document.getElementById(textId).value = '';
            alert('Comment sent!');
            reopen(id);
        } else {
            alert(await errorMessage(res, 'Could not send comment.'));
        }
    } catch (err) { alert('Could not connect to the server.'); }
}
const submitComment = () => sendComment('books', currentBookId, 'cEmail', 'cText', openBook);
const submitPoemComment = () => sendComment('poems', currentPoemId, 'pcEmail', 'pcText', openPoem);

// ============================================
// 13. SEARCH (page grids + live results under the search box)
// ============================================
function normalize(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// 0 = no match. Every word typed must appear somewhere; title matches rank highest.
function matchScore(item, query, kind) {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    if (!terms.length) return 0;
    const title = normalize(item.title);
    const meta = normalize(kind === 'poems' ? item.author : item.category);
    const body = normalize(`${item.description || ''} ${item.content || ''}`);
    let score = 0;
    for (const t of terms) {
        if (title.includes(t)) score += 3;
        else if (meta.includes(t)) score += 2;
        else if (body.includes(t)) score += 1;
        else return 0;
    }
    return score;
}

const NO_RESULTS = (what, q) => `
    <div style="grid-column:1/-1; text-align:center; padding:60px 20px;">
        <i class="fas fa-search" style="font-size:2.5rem; color:var(--text-muted); opacity:0.4; display:block; margin-bottom:14px;"></i>
        <p style="color:var(--text-muted);">No ${what} found for "<strong style="color:var(--gold-main);">${esc(q)}</strong>"</p>
        <p style="color:var(--text-muted); font-size:0.82rem; margin-top:6px;">Try a different keyword.</p>
    </div>`;

function searchBooks() {
    const query = (document.getElementById('bookSearch')?.value || '').trim();
    const grid = document.getElementById('allBooksGrid');
    if (!grid) return;
    if (!query) {
        grid.innerHTML = allBooks.length === 0 ? EMPTY('No books in the library yet.') : allBooks.map(bookCard).join('');
        return;
    }
    const results = allBooks
        .map(b => ({ b, s: matchScore(b, query, 'books') }))
        .filter(r => r.s > 0).sort((x, y) => y.s - x.s).map(r => r.b);
    grid.innerHTML = results.length === 0 ? NO_RESULTS('books', query) : results.map(bookCard).join('');
}

function searchPoems() {
    const query = (document.getElementById('poemSearch')?.value || '').trim();
    const grid = document.getElementById('allPoemsGrid');
    if (!grid) return;
    if (!query) {
        grid.innerHTML = allPoems.length === 0 ? EMPTY('No poems yet.') : allPoems.map(poemCard).join('');
        return;
    }
    const results = allPoems
        .map(p => ({ p, s: matchScore(p, query, 'poems') }))
        .filter(r => r.s > 0).sort((x, y) => y.s - x.s).map(r => r.p);
    grid.innerHTML = results.length === 0 ? NO_RESULTS('poems', query) : results.map(poemCard).join('');
}

function setupLiveSearch() {
    const input = document.querySelector('.search-box input');
    if (!input) return;
    const wrap = input.closest('.search-box');
    wrap.classList.add('has-live');
    input.setAttribute('autocomplete', 'off');
    input.placeholder = 'Search books & poems...';

    const goBtn = document.createElement('button');
    goBtn.type = 'button';
    goBtn.className = 'search-go';
    goBtn.setAttribute('aria-label', 'Search');
    goBtn.innerHTML = '<i class="fas fa-search"></i>';
    const dd = document.createElement('div');
    dd.className = 'live-results';
    wrap.append(goBtn, dd);

    const close = () => { dd.style.display = 'none'; };

    function render() {
        const q = input.value.trim();
        if (!q) { close(); return; }
        if (!dataReady) {
            dd.innerHTML = '<div class="live-empty">Loading...</div>';
            dd.style.display = 'block';
            return;
        }
        const hits = [
            ...allBooks.map(item => ({ kind: 'books', item, score: matchScore(item, q, 'books') })),
            ...allPoems.map(item => ({ kind: 'poems', item, score: matchScore(item, q, 'poems') }))
        ].filter(h => h.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);

        dd.innerHTML = hits.length
            ? hits.map(h => `
                <a class="live-item" href="${h.kind}.html?open=${h.item._id}" data-kind="${h.kind}" data-id="${h.item._id}">
                    <i class="fas ${h.kind === 'books' ? 'fa-book-open' : 'fa-feather-alt'}"></i>
                    <div><strong>${esc(h.item.title)}</strong>
                    <span>${h.kind === 'books' ? esc(h.item.category) : 'Poem · ' + esc(h.item.author || 'Unknown')}</span></div>
                </a>`).join('')
            : `<div class="live-empty">No results for "<strong>${esc(q)}</strong>"</div>`;
        dd.style.display = 'block';
    }

    function submit() {
        const q = input.value.trim();
        if (!q) return;
        // On the Books/Poems pages the grid is already filtered live
        if (document.getElementById('allBooksGrid') || document.getElementById('allPoemsGrid')) { close(); return; }
        window.location.href = `books.html?q=${encodeURIComponent(q)}`;
    }

    let timer;
    input.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(render, 120);
        if (document.getElementById('allBooksGrid')) searchBooks();
        if (document.getElementById('allPoemsGrid')) searchPoems();
    });
    input.addEventListener('focus', render);
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter') submit();
        if (e.key === 'Escape') close();
    });
    goBtn.addEventListener('click', submit);

    dd.addEventListener('click', e => {
        const link = e.target.closest('.live-item');
        if (!link) return;
        const { kind, id } = link.dataset;
        // If this page already has the reader modal, open it here instead of reloading
        if (kind === 'books' && document.getElementById('bookModal')) { e.preventDefault(); close(); openBook(id); }
        else if (kind === 'poems' && document.getElementById('poemModal')) { e.preventDefault(); close(); openPoem(id); }
    });
    document.addEventListener('click', e => { if (!wrap.contains(e.target)) close(); });
}

// ============================================
// 14. CLOSE MODALS (overlay click / ESC)
// ============================================
document.addEventListener('click', (e) => {
    if (e.target.id === 'bookModal') closeBook();
    if (e.target.id === 'poemModal') closePoem();
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeBook(); closePoem(); }
});

// ============================================
// 15. ON PAGE LOAD
// ============================================
window.onload = async () => {
    setupLiveSearch();
    rotateQuotes();
    fetchAdminMessage();
    await Promise.all([fetchBooks(), fetchPoems(), checkAI()]);
    dataReady = true;

    const params = new URLSearchParams(location.search);

    // Came from a search with no page of its own (e.g. Home): show the matches
    const q = params.get('q');
    if (q) {
        const input = document.querySelector('.search-box input');
        if (input) input.value = q;
        searchBooks();
        searchPoems();
    }

    // Came from a Home-page card or a search result: open that item straight away
    const openId = params.get('open');
    if (openId) {
        if (document.getElementById('bookModal')) openBook(openId);
        else if (document.getElementById('poemModal')) openPoem(openId);
    }
};