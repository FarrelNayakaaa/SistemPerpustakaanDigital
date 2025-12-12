const API_URL = "http://localhost:3000";

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const btn = e.target.querySelector("button");
  const originalText = btn.innerText;
  
  // Efek Loading
  btn.disabled = true;
  btn.innerText = "Authenticating...";

  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData.entries());

  try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });

      const result = await res.json();
      const messageBox = document.getElementById("message");

      if (res.ok) {
        localStorage.setItem("token", result.token);
        localStorage.setItem("user", JSON.stringify(result.user));

        messageBox.style.color = "#4cd137"; // Hijau Neon Terang
        messageBox.innerText = "Login Successful! Redirecting...";

        // Redirect logic
        setTimeout(() => {
            if (result.user.role === "admin") {
              window.location.href = "admin/dashboard.html";
            } else if (result.user.role === "staff") {
              window.location.href = "staff/dashboard.html";
            } else {
              window.location.href = "member/dashboard.html";
            }
        }, 1200);      

      } else {
        messageBox.style.color = "#ff4d6d"; // Merah Terang
        messageBox.innerText = "⚠ " + (result.error || "Login Failed");
        btn.disabled = false;
        btn.innerText = originalText;
      }
  } catch (err) {
      console.error(err);
      document.getElementById("message").style.color = "#ff4d6d";
      document.getElementById("message").innerText = "Server Connection Error";
      btn.disabled = false;
      btn.innerText = originalText;
  }
});