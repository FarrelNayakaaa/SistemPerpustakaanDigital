const API_URL = "http://localhost:3000";
const token = localStorage.getItem("token");

if (!token) window.location.href = "../login.html";

// 1. LOAD MEMBERS
async function loadMembers() {
    try {
        const res = await fetch(`${API_URL}/members`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        
        const members = await res.json();
        const tbody = document.querySelector("#memberTable tbody");
        tbody.innerHTML = "";

        if (members.length === 0) {
            tbody.innerHTML = "<tr><td colspan='6' style='text-align:center; padding:20px;'>Belum ada anggota terdaftar.</td></tr>";
            return;
        }

        members.forEach(m => {
            // Format Tanggal
            const joinDate = new Date(m.created_at).toLocaleDateString();
            
            // Tentukan Badge Status
            let statusBadge = '';
            let actionBtn = '';

            if (m.status === 'active') {
                statusBadge = `<span class="status-badge status-active">Aktif</span>`;
                // Tombol untuk Suspend
                actionBtn = `
                    <button class="btn-icon suspend" onclick="changeStatus(${m.user_id}, 'suspend')" title="Blokir User">
                        <i class="fas fa-ban"></i>
                    </button>`;
            } else {
                statusBadge = `<span class="status-badge status-suspended">Suspended</span>`;
                // Tombol untuk Activate
                actionBtn = `
                    <button class="btn-icon activate" onclick="changeStatus(${m.user_id}, 'unsuspend')" title="Aktifkan User">
                        <i class="fas fa-check"></i>
                    </button>`;
            }

            const row = `
                <tr>
                    <td>#${m.user_id}</td>
                    <td style="font-weight:600; color:white;">${m.name}</td>
                    <td style="color:#ccc;">${m.email}</td>
                    <td>${joinDate}</td>
                    <td>${statusBadge}</td>
                    <td>
                        <div style="display:flex; gap:5px;">
                            ${actionBtn}
                            <button class="btn-icon reset" onclick="resetPassword(${m.user_id}, '${m.name}')" title="Reset Password">
                                <i class="fas fa-key"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
            tbody.innerHTML += row;
        });

    } catch (err) {
        console.error("Error loading members:", err);
        alert("Gagal memuat data anggota.");
    }
}

// 2. GANTI STATUS (SUSPEND/ACTIVATE)
async function changeStatus(id, action) {
    const actionText = action === 'suspend' ? 'memblokir' : 'mengaktifkan kembali';
    if(!confirm(`Yakin ingin ${actionText} member ini?`)) return;

    try {
        const res = await fetch(`${API_URL}/members/${id}/${action}`, {
            method: "PUT",
            headers: { "Authorization": `Bearer ${token}` }
        });

        const result = await res.json();

        if (res.ok) {
            loadMembers(); // Refresh tabel
        } else {
            alert(result.message || "Gagal mengubah status");
        }
    } catch (err) {
        console.error(err);
        alert("Error koneksi server");
    }
}

// 3. RESET PASSWORD (Default: 123456)
async function resetPassword(id, name) {
    if(!confirm(`Reset password untuk ${name} menjadi '123456'?`)) return;

    try {
        const res = await fetch(`${API_URL}/members/${id}/reset-password`, {
            method: "PUT",
            headers: { 
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ new_password: "123456" })
        });

        const result = await res.json();
        if (res.ok) {
            alert("Password berhasil direset menjadi '123456'");
        } else {
            alert(result.message || "Gagal reset password");
        }
    } catch (err) {
        console.error(err);
        alert("Error koneksi server");
    }
}

// Init
loadMembers();