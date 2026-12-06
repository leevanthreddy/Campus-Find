
const adminLoginForm = document.getElementById("adminLoginForm");

adminLoginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const username = document.getElementById("adminUsername").value;
    const password = document.getElementById("adminPassword").value;
    const loginMessage = document.getElementById("loginMessage");

    try {

        const response = await fetch(
            "http://localhost:3000/api/admin/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username,
                    password
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            loginMessage.textContent = data.message;
            return;
        }

        sessionStorage.setItem(
            "campusFindAdminToken",
            data.token
        );

        sessionStorage.setItem(
            "campusFindAdmin",
            JSON.stringify(data.admin)
        );

        window.location.href = "admin-dashboard.html";

    } catch (error) {

        console.error("Admin login error:", error);

        loginMessage.textContent =
            "Unable to connect to the server.";

    }

});
