const API_URL = "http://localhost:3000";
const token = localStorage.getItem("token");

if (!token) window.location.href = "../login.html";

// MODAL CONTROLS
function openModal() {
    document.getElementById("addModal").style.display = "block";
    loadMasterData(); // Load dropdown saat modal dibuka agar data fresh
}

function closeModal() {
    document.getElementById("addModal").style.display = "none";
}

// 1. LOAD BOOKS
async function loadBooks() {
    try {
        const res = await fetch(`${API_URL}/books`); 
        const books = await res.json();
        
        const tbody = document.querySelector("#bookTable tbody");
        tbody.innerHTML = "";

        if(books.length === 0) {
            tbody.innerHTML = "<tr><td colspan='5' style='text-align:center; padding:20px; color:#888;'>Belum ada data buku</td></tr>";
            return;
        }

        books.forEach(book => {
            const row = `
                <tr>
                    <td>${book.book_id}</td>
                    <td>${book.isbn || '-'}</td>
                    <td style="font-weight:600; color:white;">${book.title}</td>
                    <td>${book.year || '-'}</td>
                    <td>
                        <button class="btn-delete" onclick="deleteBook(${book.book_id})">
                            <i class="fas fa-trash-alt"></i> Hapus
                        </button>
                    </td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    } catch (err) {
        console.error("Error loading books:", err);
    }
}

// 2. LOAD MASTER DATA (Dropdown)
async function loadMasterData() {
    try {
        // Load Publishers
        const resPub = await fetch(`${API_URL}/publishers`);
        const pubs = await resPub.json();
        const pubSelect = document.getElementById("publisherSelect");
        
        // Simpan value yang sedang dipilih (jika ada) agar tidak reset saat quick add
        const currentPub = pubSelect.value;
        
        pubSelect.innerHTML = '<option value="">Pilih Penerbit...</option>';
        pubs.forEach(p => {
            pubSelect.innerHTML += `<option value="${p.publisher_id}">${p.name}</option>`;
        });
        
        if(currentPub) pubSelect.value = currentPub;

        // Load Categories
        const resCat = await fetch(`${API_URL}/categories`);
        const cats = await resCat.json();
        const catSelect = document.getElementById("categorySelect");
        
        const currentCat = catSelect.value;

        catSelect.innerHTML = '<option value="">Pilih Kategori...</option>';
        cats.forEach(c => {
            catSelect.innerHTML += `<option value="${c.category_id}">${c.name}</option>`;
        });

        if(currentCat) catSelect.value = currentCat;

    } catch (err) {
        console.error("Gagal memuat master data", err);
    }
}

// 3. QUICK ADD (Penerbit/Kategori)
async function quickAdd(type) {
    const label = type === 'publisher' ? 'Penerbit' : 'Kategori';
    const name = prompt(`Masukkan nama ${label} baru:`);
    
    if (!name) return;

    let endpoint = type === 'publisher' ? '/publishers' : '/categories';
    let body = type === 'publisher' ? { name, address: '-' } : { name };

    try {
        const res = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });

        if (res.ok) {
            alert(`Berhasil menambahkan ${label}!`);
            loadMasterData(); // Refresh dropdown otomatis
        } else {
            alert("Gagal menambahkan data.");
        }
    } catch (err) {
        console.error(err);
    }
}

// 4. ADD BOOK SUBMIT
const addForm = document.getElementById("addBookForm");
if(addForm) {
    addForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector("button[type='submit']");
        btn.innerText = "Mengupload...";
        btn.disabled = true;

        const formData = new FormData(e.target);

        try {
            const res = await fetch(`${API_URL}/books`, {
                method: "POST",
                headers: { "Authorization": `Bearer ${token}` },
                body: formData
            });

            const result = await res.json();
            
            if (res.ok) {
                alert("Buku berhasil ditambahkan!");
                closeModal();
                e.target.reset();
                loadBooks();
            } else {
                alert(result.message || "Gagal menambah buku");
            }
        } catch (err) {
            console.error(err);
            alert("Error koneksi server");
        } finally {
            btn.innerText = "Simpan Data Buku";
            btn.disabled = false;
        }
    });
}

// 5. DELETE BOOK
async function deleteBook(id) {
    if(!confirm("Yakin hapus buku ini? Data stok & ebook terkait juga akan hilang.")) return;

    try {
        const res = await fetch(`${API_URL}/books/${id}`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (res.ok) {
            alert("Buku berhasil dihapus.");
            loadBooks();
        } else {
            alert("Gagal menghapus.");
        }
    } catch (err) {
        console.error(err);
    }
}

// Init Load
loadBooks();