const API_URL = "http://localhost:3000";

document.getElementById("registerForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const messageBox = document.getElementById("message");
  
  // 1. Ambil Value Password & Confirm
  const password = document.getElementById("regPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  // 2. Validasi Match
  if (password !== confirmPassword) {
      messageBox.style.color = "#ff4d6d"; // Merah Terang
      messageBox.innerText = "⚠ Password verification failed (Not Match)";
      return; 
  }

  // 3. Validasi Panjang
  if (password.length < 6) {
      messageBox.style.color = "#ff4d6d";
      messageBox.innerText = "⚠ Password too short (Min 6 chars)";
      return;
  }

  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData.entries());

  // Disable button
  const btn = e.target.querySelector("button");
  btn.disabled = true;
  btn.innerText = "Processing...";

  try {
    const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });
    
    const result = await res.json();
    
    if (res.ok) {
        messageBox.style.color = "#4cd137"; // Hijau Terang
        messageBox.innerText = "✔ Registration Successful! Redirecting...";
        
        setTimeout(() => {
            window.location.href = "login.html";
        }, 2000);
    } else {
        messageBox.style.color = "#ff4d6d";
        messageBox.innerText = "⚠ " + (result.error || result.message || "Registration failed");
        btn.disabled = false;
        btn.innerText = "Submit Application";
    }
  } catch (error) {
      console.error(error);
      messageBox.style.color = "#ff4d6d";
      messageBox.innerText = "Server Connection Error";
      btn.disabled = false;
      btn.innerText = "Submit Application";
  }
});