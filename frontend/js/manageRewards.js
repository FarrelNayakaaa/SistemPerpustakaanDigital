const API_URL = "http://localhost:3000";
const token = localStorage.getItem("token");

if (!token) window.location.href = "../login.html";

// TAB SWITCHING LOGIC
function switchTab(tabName) {
    // 1. Hide semua content & Remove active class dari tombol
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    
    // 2. Show content yg dipilih
    document.getElementById(`tab-${tabName}`).classList.add('active');
    
    // 3. Highlight tombol yg diklik
    // Kita cari tombol berdasarkan onclick karena event.target bisa meleset ke icon
    const btns = document.querySelectorAll('.tab-btn');
    btns.forEach(btn => {
        if(btn.getAttribute('onclick').includes(tabName)) {
            btn.classList.add('active');
        }
    });

    // 4. Load Data sesuai tab
    if(tabName === 'items') loadRewards();
    if(tabName === 'claims') loadClaims();
}

// MODAL CONTROLS
function openModal() { document.getElementById("addModal").style.display = "block"; }
function closeModal() { document.getElementById("addModal").style.display = "none"; }

// 1. LOAD REWARD ITEMS
async function loadRewards() {
    try {
        const res = await fetch(`${API_URL}/rewards`, { headers: { "Authorization": `Bearer ${token}` } });
        const items = await res.json();
        const grid = document.getElementById("rewardList");
        grid.innerHTML = "";

        if(items.length === 0) {
            grid.innerHTML = "<p style='color:#888; grid-column:1/-1; text-align:center;'>Belum ada item hadiah.</p>";
            return;
        }

        items.forEach(item => {
            const card = document.createElement("div");
            card.className = "admin-reward-card";
            card.innerHTML = `
                <button class="btn-delete-absolute" onclick="deleteReward(${item.reward_id})" title="Hapus Item">
                    <i class="fas fa-trash"></i>
                </button>
                <div style="font-size:2.5rem; color:#FFD700; margin-bottom:15px;">
                    <i class="fas fa-gift"></i>
                </div>
                <h4 style="color:white; margin:0;">${item.name}</h4>
                <div class="reward-points-badge">${item.points_required} Poin</div>
                <p style="color:#aaa; font-size:0.85rem;">${item.description || '-'}</p>
            `;
            grid.appendChild(card);
        });
    } catch (err) { console.error(err); }
}

// 2. ADD REWARD
document.getElementById("addRewardForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());

    try {
        const res = await fetch(`${API_URL}/rewards`, {
            method: "POST",
            headers: { 
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });
        if(res.ok) {
            alert("Hadiah berhasil ditambahkan!");
            closeModal();
            e.target.reset();
            loadRewards();
        }
    } catch (err) { alert("Gagal koneksi"); }
});

// 3. DELETE REWARD
async function deleteReward(id) {
    if(!confirm("Hapus item hadiah ini?")) return;
    try {
        await fetch(`${API_URL}/rewards/${id}`, { 
            method: "DELETE", 
            headers: { "Authorization": `Bearer ${token}` } 
        });
        loadRewards();
    } catch (err) { console.error(err); }
}

// 4. LOAD CLAIMS
async function loadClaims() {
    try {
        const res = await fetch(`${API_URL}/rewards/claims`, { headers: { "Authorization": `Bearer ${token}` } });
        const data = await res.json();
        const tbody = document.querySelector("#claimsTable tbody");
        tbody.innerHTML = "";

        if(data.length === 0) {
            tbody.innerHTML = "<tr><td colspan='5' style='text-align:center; padding:30px; color:#888;'>Belum ada permintaan klaim.</td></tr>";
            return;
        }

        data.forEach(c => {
            let statusHtml = '';
            let actionHtml = '';

            if(c.status === 'pending') {
                statusHtml = `<span style="color:#ffc107; font-weight:bold;">Menunggu</span>`;
                actionHtml = `
                    <button class="btn-approve" onclick="processClaim(${c.claim_id}, 'approve')" title="Terima">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="btn-reject" onclick="processClaim(${c.claim_id}, 'reject')" title="Tolak">
                        <i class="fas fa-times"></i>
                    </button>
                `;
            } else if (c.status === 'approved') {
                statusHtml = `<span style="color:#28a745; font-weight:bold;">Disetujui</span>`;
                actionHtml = `<i class="fas fa-check-circle" style="color:#28a745"></i>`;
            } else {
                statusHtml = `<span style="color:#dc3545; font-weight:bold;">Ditolak</span>`;
                actionHtml = `<i class="fas fa-times-circle" style="color:#dc3545"></i>`;
            }

            const row = `
                <tr>
                    <td>${new Date(c.claimed_at).toLocaleDateString()}</td>
                    <td>
                        <strong style="color:white;">${c.user_name}</strong><br>
                        <small style="color:#aaa;">${c.email || ''}</small>
                    </td>
                    <td>
                        ${c.reward_name}<br>
                        <small style="color:#FFD700;">${c.points_required} Poin</small>
                    </td>
                    <td>${statusHtml}</td>
                    <td><div style="display:flex; gap:5px;">${actionHtml}</div></td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    } catch (err) { console.error(err); }
}

// 5. PROCESS CLAIM
async function processClaim(id, action) {
    if(!confirm(`Anda yakin ingin ${action === 'approve' ? 'MENERIMA' : 'MENOLAK'} klaim ini?`)) return;
    
    try {
        const res = await fetch(`${API_URL}/rewards/claims/${id}/${action}`, {
            method: "PUT",
            headers: { "Authorization": `Bearer ${token}` }
        });
        
        if(res.ok) {
            alert(`Permintaan berhasil ${action === 'approve' ? 'disetujui' : 'ditolak'}.`);
            loadClaims();
        }
    } catch (err) { console.error(err); }
}

// Init Load
loadRewards();