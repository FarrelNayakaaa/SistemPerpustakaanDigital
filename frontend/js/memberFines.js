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

let selectedLoanId = null;
let selectedAmount = 0;

const formatRupiah = (num) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(num);
};

// LOAD FINES
async function loadMyFines() {
    try {
        const res = await fetch(`${API_URL}/fines/my-fines`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const fines = await res.json();
        const container = document.getElementById("fineList");
        container.innerHTML = "";

        if (fines.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="border-color:#28a745;">
                    <i class="fas fa-check-circle" style="font-size:2rem; color:#28a745; margin-bottom:10px;"></i>
                    <p style="color:#28a745;">Tidak ada tagihan. Akun Anda bersih!</p>
                </div>
            `;
            return;
        }

        fines.forEach(f => {
            // Hitung sisa bayar (Denda - Yang Sudah Dibayar)
            const remaining = f.fine_amount - (f.total_paid || 0);
            
            if(remaining <= 0) return; // Skip jika lunas

            const div = document.createElement("div");
            div.className = "fine-card";
            div.innerHTML = `
                <div class="fine-info">
                    <h4>${f.title}</h4>
                    <small><i class="fas fa-calendar"></i> Dikembalikan: ${new Date(f.return_date).toLocaleDateString()}</small>
                </div>
                <div style="display:flex; align-items:center;">
                    <div class="fine-amount">${formatRupiah(remaining)}</div>
                    <button class="btn-table-action" onclick="openPayment(${f.loan_id}, ${remaining})">
                        Bayar
                    </button>
                </div>
            `;
            container.appendChild(div);
        });

        if (container.innerHTML === "") {
             container.innerHTML = `<div class="empty-state" style="color:#28a745;">Tidak ada tagihan aktif.</div>`;
        }

    } catch (err) {
        console.error(err);
    }
}

// MODAL LOGIC
function openPayment(loanId, amount) {
    selectedLoanId = loanId;
    selectedAmount = amount;
    document.getElementById("modalAmount").innerText = formatRupiah(amount);
    document.getElementById("payModal").style.display = "block";
}

function closeModal() {
    document.getElementById("payModal").style.display = "none";
}

// PAY LOGIC
async function processPayment(method) {
    if(!confirm(`Lanjut pembayaran via ${method.toUpperCase()}?`)) return;

    try {
        const res = await fetch(`${API_URL}/fines/pay-online`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                loan_id: selectedLoanId,
                amount: selectedAmount,
                method: method
            })
        });

        const result = await res.json();
        if (res.ok) {
            alert("✅ Pembayaran Berhasil! Terima kasih.");
            closeModal();
            loadMyFines(); 
        } else {
            alert(result.message || "Gagal bayar");
        }
    } catch (err) {
        console.error(err);
        alert("Error koneksi");
    }
}

loadMyFines();