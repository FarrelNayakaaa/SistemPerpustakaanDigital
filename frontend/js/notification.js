// frontend/js/notification.js
const NOTIF_API = "http://localhost:3000/notifications";
const userToken = localStorage.getItem("token"); // Ambil token

async function loadNotifications() {
    if (!userToken) return;

    try {
        const res = await fetch(NOTIF_API, {
            headers: { "Authorization": `Bearer ${userToken}` }
        });
        const notifs = await res.json();
        
        const list = document.getElementById("notifList");
        const badge = document.getElementById("notifBadge");
        
        list.innerHTML = "";
        let unreadCount = 0;

        if (notifs.length === 0) {
            list.innerHTML = `<div class="notif-empty">Tidak ada notifikasi</div>`;
            badge.style.display = "none";
            return;
        }

        notifs.forEach(n => {
            if (n.is_read === 0) unreadCount++;

            const div = document.createElement("div");
            div.className = `notif-item ${n.is_read === 0 ? 'unread' : ''}`;
            div.innerHTML = `
                <div>${n.message}</div>
                <small>${new Date(n.created_at).toLocaleString()}</small>
            `;
            list.appendChild(div);
        });

        if (unreadCount > 0) {
            badge.style.display = "inline-block";
            badge.innerText = unreadCount;
        } else {
            badge.style.display = "none";
        }

    } catch (err) {
        console.error("Notif Error:", err);
    }
}

async function toggleNotif() {
    const dropdown = document.getElementById("notifList");
    const isClosed = dropdown.style.display === "none" || dropdown.style.display === "";
    
    dropdown.style.display = isClosed ? "block" : "none";

    if (isClosed) {
        // Mark as read
        try {
            await fetch(`${NOTIF_API}/read-all`, {
                method: "PUT",
                headers: { "Authorization": `Bearer ${userToken}` }
            });
            document.getElementById("notifBadge").style.display = "none";
        } catch (err) { console.error(err); }
    }
}

// Klik di luar untuk tutup dropdown
window.onclick = function(event) {
    if (!event.target.closest('.notif-container')) {
        const dropdown = document.getElementById("notifList");
        if(dropdown) dropdown.style.display = "none";
    }
}

// Load
loadNotifications();
// Refresh tiap 30 detik
setInterval(loadNotifications, 30000);