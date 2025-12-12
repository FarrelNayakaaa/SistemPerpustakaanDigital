const API_URL = "http://localhost:3000";
const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user"));

// Cek Login
if (!token) window.location.href = "../login.html";

// Set Nama di Header
if(document.getElementById("memberName") && user) {
    document.getElementById("memberName").innerText = user.name;
}

// Fungsi Logout
function logout() {
    if(confirm("Yakin ingin keluar?")) {
        localStorage.clear();
        window.location.href = "../login.html";
    }
}

// 1. LOAD BOOKS
async function loadBooks(query = "") {
    const loader = document.getElementById("loading");
    const grid = document.getElementById("bookList");
    
    loader.style.display = "block";
    grid.innerHTML = ""; // Bersihkan isi sebelumnya

    try {
        // Panggil API Search
        const res = await fetch(`${API_URL}/books/search?q=${query}&limit=20`, {
            headers: { "Authorization": `Bearer ${token}` }
        });

        // Cek jika server mati/error
        if (!res.ok) throw new Error("Gagal mengambil data dari server");

        const result = await res.json();
        const books = result.data;

        loader.style.display = "none";

        if (books.length === 0) {
            grid.innerHTML = `<p style="grid-column: 1/-1; text-align:center; color:#888; margin-top:20px;">
                Tidak ada buku ditemukan dengan kata kunci "${query}".
            </p>`;
            return;
        }

        books.forEach(book => {

            console.log("Judul:", book.title);
            console.log("Nama File Cover:", book.cover);
            // FIX: Menggunakan placehold.co (lebih stabil)
            let imageUrl = book.cover 
                ? `${API_URL}/uploads/covers/${book.cover}` 
                : "https://placehold.co/200x300/1a1a1a/ffffff?text=No+Cover";

                console.log("URL Akhir:", imageUrl);

            // Buat Element Kartu
            const card = document.createElement("div");
            card.className = "book-card";
            
            // Saat diklik pindah ke detail
            card.onclick = () => window.location.href = `detail.html?id=${book.book_id}`;
            card.style.cursor = "pointer";

            // Isi HTML Kartu
            // FIX: Menambahkan onerror handler agar jika gambar rusak, otomatis ganti ke placeholder
            card.innerHTML = `
                <img src="${imageUrl}" alt="${book.title}" class="book-cover" 
                     onerror="this.onerror=null;this.src='https://placehold.co/200x300/1a1a1a/ffffff?text=Error';">
                
                <div class="book-info">
                    <div class="book-title">${book.title}</div>
                    <div class="book-meta">
                        ${book.year} • ${book.authors || 'Penulis Tidak Diketahui'}
                    </div>
                    <div class="badges">
                        <span class="badge-status badge-available">Lihat Detail</span>
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });

    } catch (err) {
        console.error(err);
        loader.style.display = "none";
        grid.innerHTML = `<p style='color:red; text-align:center; width:100%;'>
            Gagal memuat buku.<br>
            <small>Pastikan Server Backend (node index.js) sudah menyala.</small>
        </p>`;
    }
}

// 2. SEARCH EVENT
function searchBooks() {
    const query = document.getElementById("searchInput").value;
    loadBooks(query);
}

// Trigger Enter di Input
document.getElementById("searchInput").addEventListener("keypress", function(event) {
    if (event.key === "Enter") {
        searchBooks();
    }
});

// Load awal saat halaman dibuka
loadBooks();