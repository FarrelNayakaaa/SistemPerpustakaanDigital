const API_URL = "http://localhost:3000";
const token = localStorage.getItem("token");

if (!token) window.location.href = "../login.html";

let currentUserId = null;
let searchTimeout = null; // Timer untuk debounce

// Utility Format Rupiah
const formatRupiah = (num) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(num);
};

// 1. LIVE SEARCH LISTENER
document.getElementById("keyword").addEventListener("input", function() {
    const query = this.value.trim();
    const resultBox = document.getElementById("searchResults");

    // Clear timeout lama (agar tidak spam request)
    clearTimeout(searchTimeout);

    // Jika input kosong, sembunyikan dropdown
    if (query.length === 0) {
        resultBox.style.display = "none";
        return;
    }

    // Tunggu 300ms setelah ketik berhenti, baru fetch
    searchTimeout = setTimeout(() => {
        fetchMembers(query);
    }, 300);
});

// 2. FETCH MEMBER LIST (Untuk Dropdown)
async function fetchMembers(keyword) {
    const resultBox = document.getElementById("searchResults");
    
    try {
        const res = await fetch(`${API_URL}/fines/search?keyword=${keyword}`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const users = await res.json();

        resultBox.innerHTML = "";
        resultBox.style.display = "block"; // Tampilkan dropdown

        if (users.length === 0) {
            resultBox.innerHTML = `<div style="padding:15px; text-align:center; color:#888;">Member tidak ditemukan.</div>`;
            return;
        }

        // Render List
        users.forEach(u => {
            const debt = parseFloat(u.remaining_debt);
            // Warna merah jika ada hutang, hijau jika lunas
            const debtClass = debt > 0 ? "red" : "green";
            const debtText = debt > 0 ? formatRupiah(debt) : "Lunas";

            const div = document.createElement("div");
            div.className = "search-item";
            // Saat diklik, panggil fungsi selectMember
            div.onclick = () => selectMember(u.user_id); 
            
            div.innerHTML = `
                <div>
                    <span class="s-name">${u.name}</span>
                    <span class="s-email">${u.member_code || u.email}</span>
                </div>
                <div class="s-debt ${debtClass}">${debtText}</div>
            `;
            resultBox.appendChild(div);
        });

    } catch (err) {
        console.error(err);
    }
}

// 3. SELECT MEMBER (Load Detail & Rincian Denda)
async function selectMember(userId) {
    // Sembunyikan dropdown & clear input
    document.getElementById("searchResults").style.display = "none";
    document.getElementById("keyword").value = ""; 

    currentUserId = userId;
    const memberPanel = document.getElementById("memberPanel");
    const tbody = document.querySelector("#fineTable tbody");

    // Tampilkan Loading di Tabel
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:20px;">Memuat rincian...</td></tr>`;
    memberPanel.style.display = "none"; // Sembunyikan panel sebentar

    try {
        const res = await fetch(`${API_URL}/fines/detail/${userId}`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        
        // Tangani error jika member tidak ditemukan
        if(!res.ok) {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:red;">Gagal memuat data.</td></tr>`;
            return;
        }

        const data = await res.json();

        // Isi Panel Info Member
        document.getElementById("memName").innerText = data.member.name;
        document.getElementById("memEmail").innerText = data.member.email;
        document.getElementById("memCode").innerText = data.member.member_code || "-";
        
        memberPanel.style.display = "grid"; // Munculkan panel

        // Render Tabel Denda
        tbody.innerHTML = "";
        let grandTotal = 0;

        if (data.unpaid_fines.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#28a745; padding:30px;">
                <i class="fas fa-check-circle" style="font-size:2rem;"></i><br>Tidak ada tagihan aktif.
            </td></tr>`;
            document.getElementById("grandTotal").innerText = "Rp 0";
            document.getElementById("grandTotal").style.color = "#28a745";
            return;
        }

        data.unpaid_fines.forEach(f => {
            const remaining = f.fine_amount - (f.total_paid || 0);
            
            if (remaining > 0) {
                grandTotal += remaining;
                
                const row = `
                    <tr>
                        <td>${f.title}</td>
                        <td>${new Date(f.return_date).toLocaleDateString()}</td>
                        <td style="color:#ff4d6d; font-weight:bold;">${formatRupiah(remaining)}</td>
                        <td>
                            <button class="btn-pay-item" onclick="payFine(${f.loan_id}, ${remaining})">
                                Bayar
                            </button>
                        </td>
                    </tr>
                `;
                tbody.innerHTML += row;
            }
        });

        // Update Total Tagihan Besar
        document.getElementById("grandTotal").innerText = formatRupiah(grandTotal);
        document.getElementById("grandTotal").style.color = "#ff4d6d";

    } catch (err) {
        console.error(err);
        alert("Gagal memuat detail member.");
    }
}

// 4. PROSES BAYAR
async function payFine(loanId, amount) {
    if(!confirm(`Terima pembayaran sebesar ${formatRupiah(amount)} (Tunai)?`)) return;

    try {
        const res = await fetch(`${API_URL}/fines/pay`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                loan_id: loanId,
                user_id: currentUserId,
                amount: amount
            })
        });

        const result = await res.json();
        if (res.ok) {
            alert("✅ Pembayaran berhasil dicatat!");
            selectMember(currentUserId); // Refresh data member yg sedang dibuka
        } else {
            alert("❌ " + result.message);
        }
    } catch (err) {
        console.error(err);
        alert("Error server");
    }
}

// Klik di luar dropdown untuk menutup
window.onclick = function(event) {
    if (!event.target.closest('.fine-search-section')) {
        document.getElementById("searchResults").style.display = "none";
    }
}