const sessionKey = "amd_session";

function redirectIfSessionExists() {
  const raw = localStorage.getItem(sessionKey);
  if (!raw) return;
  try {
    const session = JSON.parse(raw);
    if (session?.token) {
      window.location.href = "./dashboard.html";
    }
  } catch {
    localStorage.removeItem(sessionKey);
  }
}

async function login(payload) {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Connexion impossible.");
  }
  return data;
}

function init() {
  redirectIfSessionExists();

  const form = document.getElementById("signinForm");
  const errorBox = document.getElementById("signinError");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorBox.textContent = "";
    const formData = new FormData(form);

    try {
      const session = await login({
        mode: String(formData.get("mode") || "user"),
        username: String(formData.get("username") || "").trim(),
        password: String(formData.get("password") || "")
      });

      localStorage.setItem(sessionKey, JSON.stringify(session));
      window.location.href = "./dashboard.html";
    } catch (error) {
      errorBox.textContent = error.message;
    }
  });
}

init();
