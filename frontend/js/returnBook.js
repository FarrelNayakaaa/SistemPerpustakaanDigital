const API_URL = "http://localhost:3000";
const token = localStorage.getItem("token");

if (!token) window.location.href = "../login.html";

const formatRupiah = (num) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(num);
};

// ==========================================
// 1. HANDLE FORM SUBMIT (PROSES KEMBALI)
// ==========================================
document.getElementById("returnForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const copyId = document.getElementById("copyId").value;
    const condition = document.querySelector('input[name="condition"]:checked').value;
    const btn = document.querySelector(".btn-scan");
    const resultBox = document.getElementById("resultBox");
    const fineArea = document.getElementById("fineArea");
    const resIcon = document.getElementById("resIcon");
    const resTitle = document.getElementById("resTitle");
    const resMsg = document.getElementById("resMessage");

    // Loading State
    const originalText = btn.innerText;
    btn.innerText = "Memproses...";
    btn.disabled = true;
    resultBox.style.display = "none";

    try {
        const res = await fetch(`${API_URL}/return`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ copy_id: copyId, condition: condition })
        });

        const result = await res.json();

        // Tampilkan Box Hasil
        resultBox.style.display = "block";

        if (res.ok) {
            const denda = result.data.denda || 0;

            if (denda > 0) {
                // Ada Denda
                resultBox.className = "result-box fine";
                resIcon.className = "fas fa-exclamation-triangle result-icon";
                resIcon.style.color = "#dc3545";
                
                resTitle.innerText = "Pengembalian Selesai (Ada Denda)";
                resTitle.style.color = "#dc3545";
                resMsg.innerText = `Status: ${result.data.status_akhir}. Harap bayar denda.`;
                
                fineArea.style.display = "block";
                document.getElementById("resFine").innerText = formatRupiah(denda);
            } else {
                // Sukses Bersih
                resultBox.className = "result-box success";
                resIcon.className = "fas fa-check-circle result-icon";
                resIcon.style.color = "#28a745";
                
                resTitle.innerText = "Pengembalian Berhasil";
                resTitle.style.color = "#28a745";
                resMsg.innerText = `Poin didapat: +${result.data.poin_didapat}. Stok diperbarui.`;
                fineArea.style.display = "none";
            }

            // Reset Form
            document.getElementById("copyId").value = "";
            document.getElementById("copyId").focus();
            document.querySelector('input[name="condition"][value="good"]').checked = true;

            // REFRESH TABEL AKTIF
            loadActiveLoans(); 

        } else {
            // Error dari server
            resultBox.className = "result-box fine";
            resIcon.className = "fas fa-times-circle result-icon";
            resIcon.style.color = "#dc3545";
            resTitle.innerText = "Gagal Memproses";
            resTitle.style.color = "#dc3545";
            resMsg.innerText = result.message || "Buku tidak ditemukan atau ID salah.";
            fineArea.style.display = "none";
        }

    } catch (err) {
        console.error(err);
        alert("Error koneksi server");
    } finally {
        btn.innerText = originalText;
        btn.disabled = false;
    }
});

// ==========================================
// 2. LOAD ACTIVE LOANS (TABEL)
// ==========================================
async function loadActiveLoans() {
    const tbody = document.querySelector("#activeLoansTable tbody");
    
    try {
        const res = await fetch(`${API_URL}/return/active`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const loans = await res.json();

        tbody.innerHTML = "";

        if (loans.length === 0) {
            tbody.innerHTML = "<tr><td colspan='5' style='text-align:center; padding:20px; color:#28a745;'><i class='fas fa-check'></i> Semua buku aman di rak.</td></tr>";
            return;
        }

        loans.forEach(l => {
            // Hitung Keterlambatan
            const today = new Date();
            const due = new Date(l.due_date);
            const diffTime = due - today; // Miliseconds
            // Jika due < today (negatif), berarti telat
            // diffDays negatif = telat
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
            
            let dateClass = "";
            let statusText = `${due.toLocaleDateString()}`;

            if (diffDays < 0) {
                dateClass = "text-danger"; 
                statusText += ` <br><small style="color:#ff4d6d; font-weight:bold;">(Telat ${Math.abs(diffDays)} hari)</small>`;
            } else if (diffDays <= 3) {
                dateClass = "text-warning";
            }

            const row = `
                <tr>
                    <td><span class="badge-id">${l.copy_id}</span></td>
                    <td>
                        <strong>${l.member_name}</strong><br>
                        <small style="color:#aaa">${l.member_code || '-'}</small>
                    </td>
                    <td>${l.title}</td>
                    <td class="${dateClass}">${statusText}</td>
                    <td>
                        <button class="btn-table-action" onclick="selectBook('${l.copy_id}')" title="Pilih Buku Ini">
                            <i class="fas fa-arrow-up"></i> Pilih
                        </button>
                    </td>
                </tr>
            `;
            tbody.innerHTML += row;
        });

    } catch (err) {
        console.error(err);
        // Jangan timpa jika error koneksi sementara, cukup log
        if(tbody.innerHTML.includes("Memuat")) {
             tbody.innerHTML = "<tr><td colspan='5' style='text-align:center; color:red;'>Gagal memuat data.</td></tr>";
        }
    }
}

// ==========================================
// 3. SELECT BOOK (Auto Fill)
// ==========================================
function selectBook(copyId) {
    const input = document.getElementById("copyId");
    input.value = copyId;
    input.focus();
    
    // Smooth Scroll ke atas
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==========================================
// 4. FILTER TABEL (Client Side)
// ==========================================
document.getElementById("tableFilter").addEventListener("keyup", function() {
    const value = this.value.toLowerCase();
    const rows = document.querySelectorAll("#activeLoansTable tbody tr");

    rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        row.style.display = text.includes(value) ? "" : "none";
    });
});

// Tambahan CSS Class badge-id agar rapi (Inject via JS kalau di CSS belum ada)
// (Opsional, tapi bagusnya sudah ada di CSS)

// Init Load
loadActiveLoans();