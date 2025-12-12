const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user"));

// 1. Cek Login & Role
if (!token || !user) {
    alert("Silakan login terlebih dahulu.");
    // PERBAIKAN PATH: Cukup naik 1 level ke frontend/login.html
    window.location.href = "../login.html"; 
} else if (user.role !== 'admin' && user.role !== 'staff') {
    // Jika member biasa mencoba akses halaman admin
    alert("Akses ditolak! Halaman ini khusus Admin/Staff.");
    // PERBAIKAN PATH: Naik 1 level, lalu masuk ke member
    window.location.href = "../member/dashboard.html";
}

// 2. Tampilkan Nama (Cek null safety)
const adminNameEl = document.getElementById("adminName");
if (adminNameEl && user) {
    adminNameEl.innerText = user.name;
}

// 3. Fungsi Logout
function logout() {
    if(confirm("Yakin ingin keluar?")) {
        localStorage.clear();
        // PERBAIKAN PATH: Ke halaman login utama
        window.location.href = "../login.html";
    }
}

