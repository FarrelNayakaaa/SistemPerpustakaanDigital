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

// FORMAT RUPIAH
const formatRupiah = (num) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(num);
};

// LOAD LOANS
async function loadLoans() {
    try {
        const res = await fetch(`${API_URL}/borrow/my`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const loans = await res.json();
        const tableBody = document.querySelector("#loanTable tbody");
        const emptyMsg = document.getElementById("emptyMsg");
        const tableWrapper = document.querySelector(".table-responsive");

        if (loans.length === 0) {
            tableWrapper.style.display = "none";
            emptyMsg.style.display = "block";
            return;
        }

        loans.forEach(loan => {
            let actionHtml = "";
            let dueDateClass = "";
            
            // Cek Keterlambatan
            if(new Date() > new Date(loan.due_date)) {
                dueDateClass = "text-danger"; // Merah jika telat
            }

            // LOGIKA: Fisik vs Ebook
            if (loan.copy_id) {
                // Buku Fisik
                actionHtml = `<span style="color:var(--text-gray); font-style:italic; font-size:0.85rem;">
                    <i class="fas fa-info-circle"></i> Kembalikan ke Petugas
                </span>`;
            } else if (loan.ebook_id) {
                // Ebook (Self Service)
                actionHtml = `<button onclick="returnEbook(${loan.loan_id})" class="btn-table-action">
                    <i class="fas fa-undo"></i> Tutup Akses
                </button>`;
            }

            const row = `
                <tr>
                    <td style="font-weight:600;">${loan.title}</td>
                    <td>${new Date(loan.loan_date).toLocaleDateString()}</td>
                    <td class="${dueDateClass}">
                        ${new Date(loan.due_date).toLocaleDateString()}
                        ${dueDateClass ? '<i class="fas fa-exclamation-circle"></i>' : ''}
                    </td>
                    <td style="color:${loan.fine_amount > 0 ? '#ff4d6d' : 'inherit'}">
                        ${loan.fine_amount > 0 ? formatRupiah(loan.fine_amount) : '-'}
                    </td>
                    <td>${actionHtml}</td>
                </tr>
            `;
            tableBody.innerHTML += row;
        });
    } catch (error) {
        console.error("Error loading loans:", error);
    }
}

// RETURN EBOOK
async function returnEbook(loanId) {
    if(!confirm("Anda yakin ingin mengakhiri sesi baca E-book ini?")) return;

    try {
        const res = await fetch(`${API_URL}/return/ebook`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ loan_id: loanId })
        });

        const result = await res.json();
        if (res.ok) {
            alert(result.message);
            location.reload(); 
        } else {
            alert(result.message);
        }
    } catch (err) {
        console.error(err);
        alert("Gagal menghubungi server.");
    }
}

loadLoans();