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

const formatRupiah = (num) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(num);
};

async function loadHistory() {
    try {
        const res = await fetch(`${API_URL}/borrow/history`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const rows = await res.json();
        const tableBody = document.querySelector("#historyTable tbody");
        const emptyMsg = document.getElementById("emptyMsg");
        const tableWrapper = document.querySelector(".table-responsive");

        if (rows.length === 0) {
            tableWrapper.style.display = "none";
            emptyMsg.style.display = "block";
            return;
        }

        rows.forEach(row => {
            const tr = `
                <tr>
                    <td style="font-weight:600;">${row.title}</td>
                    <td>${new Date(row.loan_date).toLocaleDateString()}</td>
                    <td>${new Date(row.return_date).toLocaleDateString()}</td>
                    <td style="color:${row.fine_amount > 0 ? '#ff4d6d' : 'inherit'}">
                        ${row.fine_amount > 0 ? formatRupiah(row.fine_amount) : 'Rp 0'}
                    </td>
                    <td>${row.return_condition || 'Normal'}</td>
                </tr>
            `;
            tableBody.innerHTML += tr;
        });
    } catch (err) {
        console.error(err);
    }
}

loadHistory();