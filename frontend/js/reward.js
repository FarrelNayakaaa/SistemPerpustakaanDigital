const API_URL = "http://localhost:3000";
const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user"));

if (!token) window.location.href = "../login.html";

if(document.getElementById("memberName") && user) {
    document.getElementById("memberName").innerText = user.name;
}

function logout() {
    if(confirm("Yakin ingin keluar?")) {
        localStorage.clear();
        window.location.href = "../login.html";
    }
}

// LOAD POIN SAYA
async function loadMyPoints() {
    try {
        console.log("Fetching points...");
        // PASTIKAN URL INI: /rewards/my-points
        const res = await fetch(`${API_URL}/rewards/my-points`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        
        if (!res.ok) throw new Error("Gagal fetch poin");

        const data = await res.json();
        console.log("Points data:", data); // Cek console browser, harusnya { points: 10 }

        const pointsEl = document.getElementById("myPoints");
        if (pointsEl) pointsEl.innerText = data.points;
        
        return data.points; 
    } catch (err) {
        console.error(err);
        return 0;
    }
}

// LOAD HADIAH
async function loadRewards() {
    const userPoints = await loadMyPoints();
    const loader = document.getElementById("loading");
    const grid = document.getElementById("rewardList");

    try {
        const res = await fetch(`${API_URL}/rewards`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const items = await res.json();
        
        loader.style.display = "none";
        grid.innerHTML = "";

        if (items.length === 0) {
            grid.innerHTML = "<p>Belum ada hadiah tersedia.</p>";
            return;
        }

        items.forEach(item => {
            // Disable tombol jika poin kurang
            const canRedeem = userPoints >= item.points_required;
            
            const card = document.createElement("div");
            card.className = "reward-card";
            card.innerHTML = `
                <div>
                    <div class="reward-icon"><i class="fas fa-gift"></i></div>
                    <div class="reward-title">${item.name}</div>
                    <div class="reward-cost">${item.points_required} Poin</div>
                    <p style="font-size:0.8rem; color:#aaa; margin-bottom:15px;">${item.description || ''}</p>
                </div>
                <button class="btn-redeem" 
                    onclick="redeem(${item.reward_id}, '${item.name}', ${item.points_required})"
                    ${canRedeem ? '' : 'disabled style="opacity:0.5; cursor:not-allowed;"'}>
                    ${canRedeem ? 'Tukar Sekarang' : 'Poin Kurang'}
                </button>
            `;
            grid.appendChild(card);
        });

    } catch (err) {
        console.error(err);
    }
}

// REDEEM ACTION
async function redeem(id, name, cost) {
    if(!confirm(`Tukar ${cost} poin untuk "${name}"?`)) return;

    try {
        const res = await fetch(`${API_URL}/rewards/redeem/${id}`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${token}` }
        });

        const result = await res.json();
        if (res.ok) {
            alert("🎉 " + result.message);
            loadRewards(); // Refresh poin & list
        } else {
            alert("⚠ " + result.message);
        }
    } catch (err) {
        alert("Error koneksi");
    }
}

// Init
loadRewards();