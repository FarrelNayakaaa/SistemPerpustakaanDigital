const API_URL = "http://localhost:3000";
const token = localStorage.getItem("token");

if (!token) window.location.href = "../login.html";

function logout() {
    if(confirm("Yakin ingin keluar?")) {
        localStorage.clear();
        window.location.href = "../login.html";
    }
}

// 1. AMBIL ID DARI URL
const urlParams = new URLSearchParams(window.location.search);
const bookId = urlParams.get("id");

if (!bookId) {
    alert("Buku tidak ditemukan");
    window.location.href = "katalog.html";
}

// Element References
const msgBox = document.getElementById("message");
const borrowBtn = document.getElementById("borrowBtn");
const reserveBtn = document.getElementById("reserveBtn");
const readBtn = document.getElementById("readEbookBtn");
const downloadBtn = document.getElementById("downloadEbookBtn");

// 2. LOAD DATA UTAMA
async function loadDetail() {
    try {
        const res = await fetch(`${API_URL}/books/${bookId}`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        
        if (!res.ok) throw new Error("Gagal mengambil data buku");

        const result = await res.json();
        const book = result.book;

        // Render Teks
        document.getElementById("title").innerText = book.title;
        document.getElementById("isbn").innerText = book.isbn || '-';
        document.getElementById("year").innerText = book.year || '-';
        document.getElementById("publisher").innerText = book.publisher_name || '-';
        document.getElementById("description").innerText = book.description || 'Tidak ada deskripsi.';
        
        const authorTxt = result.authors ? result.authors.map(a=>a.name).join(", ") : "Unknown";
        document.getElementById("authors").innerText = authorTxt;

        const catTxt = result.categories ? result.categories.map(c=>c.name).join(", ") : "-";
        document.getElementById("categories").innerText = catTxt;

        // FIX: Render Cover Image (Menggunakan placehold.co)
        const coverImg = document.getElementById("bookCover");
        if (book.cover) {
            coverImg.src = `${API_URL}/uploads/covers/${book.cover}`;
        } else {
            coverImg.src = "https://placehold.co/300x450/1a1a1a/ffffff?text=No+Cover";
        }

        // Load Data Lain
        loadAvailability();
        loadEbookInfo();

    } catch (err) {
        console.error(err);
        msgBox.innerHTML = "<span style='color:red'>Gagal memuat data buku. Pastikan server nyala.</span>";
    }
}

// 3. CEK KETERSEDIAAN FISIK
async function loadAvailability() {
    try {
        const res = await fetch(`${API_URL}/books/${bookId}/availability`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await res.json();
        
        const box = document.getElementById("availabilityBox");
        const countDisplay = document.getElementById("stockCount");
        const statusText = document.getElementById("stockStatusText");

        countDisplay.innerText = data.available;

        if (data.available > 0) {
            box.classList.remove("empty");
            statusText.innerText = "Tersedia di Rak";
            borrowBtn.style.display = "inline-flex";
            reserveBtn.style.display = "none";
        } else {
            box.classList.add("empty");
            statusText.innerText = "Stok Habis / Sedang Dipinjam";
            statusText.style.color = "#dc3545";
            borrowBtn.style.display = "none";
            reserveBtn.style.display = "inline-flex";
        }
    } catch (err) { console.error(err); }
}

// 4. CEK E-BOOK
async function loadEbookInfo() {
    try {
        const res = await fetch(`${API_URL}/ebooks/detail/${bookId}`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        
        if(!res.ok) return;

        const ebook = await res.json();
        
        if (ebook && ebook.file_path) {
            readBtn.style.display = "inline-flex";
            if (ebook.access_type === 'download') {
                downloadBtn.style.display = "inline-flex";
            }
        }
    } catch (err) { console.error(err); }
}

// EVENTS
borrowBtn.addEventListener("click", async () => {
    if(!confirm("Pinjam buku fisik ini?")) return;
    try {
        const res = await fetch(`${API_URL}/borrow`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
            body: JSON.stringify({ book_id: bookId })
        });
        const result = await res.json();
        
        if(res.ok) {
            msgBox.innerHTML = `<span style='color:#28a745'>✔ ${result.message}</span>`;
            loadAvailability();
        } else {
            msgBox.innerHTML = `<span style='color:red'>⚠ ${result.message}</span>`;
        }
    } catch (err) { alert("Error koneksi"); }
});

reserveBtn.addEventListener("click", async () => {
    if(!confirm("Masuk antrean reservasi?")) return;
    try {
        const res = await fetch(`${API_URL}/reserve`, { 
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
            body: JSON.stringify({ book_id: bookId })
        });
        const result = await res.json();
        if(res.ok) {
            msgBox.innerHTML = `<span style='color:#28a745'>✔ Reservasi berhasil!</span>`;
            loadAvailability();
        } else {
            msgBox.innerHTML = `<span style='color:red'>⚠ ${result.message}</span>`;
        }
    } catch (error) { alert("Error koneksi"); }
});

readBtn.addEventListener("click", () => {
    window.open(`${API_URL}/ebooks/read/${bookId}?token=${token}`, "_blank");
});

downloadBtn.addEventListener("click", () => {
    window.open(`${API_URL}/ebooks/download/${bookId}?token=${token}`, "_blank");
});

// Init
loadDetail();