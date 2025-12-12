const API_URL = "http://localhost:3000";

const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user"));

if (!token || !user) {
  window.location.href = "../login.html";
}

document.getElementById("memberName").innerText = user.name;

// Format Rupiah Helper
const formatRupiah = (number) => {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0
    }).format(number);
};

// Fetch dashboard summary
async function loadDashboard() {
  try {
      const res = await fetch(`${API_URL}/members/dashboard`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      
      const data = await res.json();
      document.getElementById("points").innerText = data.points;
      document.getElementById("activeLoans").innerText = data.activeLoans;
      document.getElementById("maxLoans").innerText = data.maxLoans;
      
      // Update nilai denda di kartu
      document.getElementById("unpaidFinesVal").innerText = formatRupiah(data.unpaidFines);

      const fineBox = document.getElementById("fineNotice");
      
      if (data.unpaidFines > 0) {
        fineBox.innerText = "⚠ Harap segera lunasi pembayaran.";
        fineBox.style.display = "block";
      } else {
        fineBox.style.display = "none";
      }
  } catch (err) {
      console.error(err);
  }
}

loadDashboard();

function logout() {
  if(confirm("Yakin ingin keluar?")) {
      localStorage.clear();
      window.location.href = "../login.html";
  }
}