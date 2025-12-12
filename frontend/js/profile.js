const API_URL = "http://localhost:3000";
const token = localStorage.getItem("token");

if (!token) window.location.href = "../login.html";

function logout() {
    if(confirm("Yakin ingin keluar?")) {
        localStorage.clear();
        window.location.href = "../login.html";
    }
}

// 1. LOAD DATA PROFIL
async function loadProfile() {
    try {
        const res = await fetch(`${API_URL}/members/me`, {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (!res.ok) throw new Error("Gagal mengambil data");

        const data = await res.json();

        // Update Header Name
        if(document.getElementById("headerName")) {
            document.getElementById("headerName").innerText = data.name;
        }

        // Isi Bagian Kiri (Display)
        document.getElementById("dispName").innerText = data.name;
        document.getElementById("dispCode").innerText = data.member_code || '-';
        document.getElementById("dispJoin").innerText = new Date(data.created_at).toLocaleDateString();
        document.getElementById("dispPoints").innerText = data.points;
        document.getElementById("dispNik").innerText = data.national_id || '-';

        // Isi Bagian Kanan (Form Input)
        document.getElementById("name").value = data.name;
        document.getElementById("email").value = data.email;
        document.getElementById("phone").value = data.phone || '';
        document.getElementById("address").value = data.address || '';

    } catch (err) {
        console.error(err);
        alert("Gagal memuat profil. Cek koneksi.");
    }
}

// 2. UPDATE PROFIL
document.getElementById("profileForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector("button");
    const originalText = btn.innerText;
    
    btn.disabled = true;
    btn.innerText = "Menyimpan...";

    const body = {
        name: document.getElementById("name").value,
        phone: document.getElementById("phone").value,
        address: document.getElementById("address").value
    };

    try {
        const res = await fetch(`${API_URL}/members/me`, {
            method: "PUT",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });

        const result = await res.json();
        if (res.ok) {
            alert("✅ " + result.message);
            
            // Update LocalStorage user name
            const user = JSON.parse(localStorage.getItem("user"));
            if(user) {
                user.name = body.name;
                localStorage.setItem("user", JSON.stringify(user));
            }
            
            loadProfile(); 
        } else {
            alert("⚠ " + (result.message || "Gagal update"));
        }
    } catch (err) {
        alert("Error koneksi");
    } finally {
        btn.disabled = false;
        btn.innerText = originalText;
    }
});

// 3. GANTI PASSWORD
document.getElementById("passwordForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector("button");
    const currentPass = document.getElementById("current_password").value;
    const newPass = document.getElementById("new_password").value;

    if(!confirm("Yakin ingin mengubah password?")) return;

    btn.disabled = true;
    btn.innerText = "Memproses...";

    try {
        const res = await fetch(`${API_URL}/members/me/password`, {
            method: "PUT",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                current_password: currentPass,
                new_password: newPass
            })
        });

        const result = await res.json();
        if (res.ok) {
            alert("✅ Password berhasil diubah! Silakan login ulang.");
            localStorage.clear();
            window.location.href = "../login.html";
        } else {
            alert("⚠ " + (result.message || "Gagal mengubah password"));
            btn.disabled = false;
            btn.innerText = "Ganti Password";
        }
    } catch (err) {
        alert("Error koneksi");
        btn.disabled = false;
        btn.innerText = "Ganti Password";
    }
});

// Jalankan
loadProfile();