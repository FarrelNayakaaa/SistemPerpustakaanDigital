// Variable Global Khusus Laporan
const REPORT_API_URL = "http://localhost:3000";
const reportToken = localStorage.getItem("token");

// Utility Format Rupiah
const formatRupiahReport = (number) => {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0
    }).format(number);
};

// 1. LOAD SUMMARY (Header Dashboard)
async function loadSummary() {
    if (!reportToken) return;
    try {
        const res = await fetch(`${REPORT_API_URL}/reports/summary`, {
            headers: { "Authorization": `Bearer ${reportToken}` }
        });
        if (!res.ok) return;
        const data = await res.json();

        if(document.getElementById("totalBooks")) 
            document.getElementById("totalBooks").innerText = data.total_books;
        if(document.getElementById("totalMembers"))
            document.getElementById("totalMembers").innerText = data.total_members;
        if(document.getElementById("activeLoans"))
            document.getElementById("activeLoans").innerText = data.active_loans;
        if(document.getElementById("totalFines"))
            document.getElementById("totalFines").innerText = formatRupiahReport(data.total_fines);
    } catch (err) { console.error(err); }
}

// 2. LOAD LATE USERS (Tabel Full Width)
async function loadLateUsers() {
    const tbody = document.querySelector("#lateTable tbody");
    if (!tbody) return;

    try {
        const res = await fetch(`${REPORT_API_URL}/reports/late`, {
            headers: { "Authorization": `Bearer ${reportToken}` }
        });
        const users = await res.json();
        tbody.innerHTML = "";

        if (users.length === 0) {
            tbody.innerHTML = "<tr><td colspan='4' style='text-align:center; color:#28a745; padding:20px;'><i class='fas fa-check'></i> Tidak ada keterlambatan saat ini.</td></tr>";
            return;
        }

        users.forEach(u => {
            const row = `
                <tr>
                    <td>
                        <strong style="color:white;">${u.name}</strong><br>
                        <small style="color:#888;">${u.email}</small>
                    </td>
                    <td>${u.title}</td>
                    <td>${new Date(u.due_date).toLocaleDateString()}</td>
                    <td><span class="late-days">${u.days_late} Hari</span></td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    } catch (err) { console.error(err); }
}

// 3. LOAD POPULAR BOOKS (Ranking List Style)
async function loadPopular() {
    const container = document.getElementById("popularTable");
    if (!container) return;

    try {
        const res = await fetch(`${REPORT_API_URL}/reports/popular`, {
            headers: { "Authorization": `Bearer ${reportToken}` }
        });
        const books = await res.json();
        container.innerHTML = "";

        if (books.length === 0) {
            container.innerHTML = "<p class='notif-empty'>Belum ada data peminjaman.</p>";
            return;
        }

        books.forEach((b, index) => {
            const item = `
                <div class="ranking-item">
                    <div style="display:flex; align-items:center;">
                        <div class="rank-num">${index + 1}</div>
                        <div class="rank-info">
                            <span class="rank-title">${b.title}</span>
                            <span class="rank-count">ISBN: ${b.isbn || '-'}</span>
                        </div>
                    </div>
                    <div style="font-weight:bold; color:#28a745;">${b.borrow_count}x</div>
                </div>
            `;
            container.innerHTML += item;
        });
    } catch (err) { console.error(err); }
}

// 4. LOAD MONTHLY STATS (CSS Bar Chart)
async function loadMonthly() {
    const container = document.getElementById("monthlyChart");
    if (!container) return;

    try {
        const res = await fetch(`${REPORT_API_URL}/reports/monthly`, {
            headers: { "Authorization": `Bearer ${reportToken}` }
        });
        const stats = await res.json();
        container.innerHTML = "";

        if(stats.length === 0) {
            container.innerHTML = "<p class='notif-empty'>Belum ada data tren.</p>";
            return;
        }

        // Cari nilai tertinggi untuk skala persentase bar
        const maxVal = Math.max(...stats.map(s => s.total_borrowed));

        stats.forEach(s => {
            // Hitung persentase lebar bar (minimal 5% biar kelihatan)
            const percentage = maxVal > 0 ? (s.total_borrowed / maxVal) * 100 : 0;
            
            const bar = `
                <div class="chart-row">
                    <div class="chart-label">${s.month}</div>
                    <div class="chart-bar-bg">
                        <div class="chart-bar-fill" style="width: ${percentage}%"></div>
                    </div>
                    <div class="chart-value">${s.total_borrowed}</div>
                </div>
            `;
            container.innerHTML += bar;
        });

    } catch (err) { console.error(err); }
}