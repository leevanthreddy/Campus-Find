
// Check admin authentication
const adminToken = sessionStorage.getItem("campusFindAdminToken");

if (!adminToken) {
    window.location.href = "admin.html";
}

// Display admin dashboard sections
function showSection(sectionId) {

    const sections = document.querySelectorAll(
        ".dashboard-section"
    );

    sections.forEach(section => {
        section.classList.add("hidden");
    });

    const selectedSection = document.getElementById(sectionId);

    if (selectedSection) {
        selectedSection.classList.remove("hidden");
    }

}

// Admin logout
document.getElementById("logoutBtn").addEventListener(
    "click",
    function () {

        sessionStorage.removeItem("campusFindAdminToken");
        sessionStorage.removeItem("campusFindAdmin");

        window.location.href = "admin.html";

    }
);


// =====================================
// LOAD ADMIN DASHBOARD STATISTICS
// =====================================

async function loadDashboardStats() {

    try {

        const response = await fetch(
            "http://localhost:3000/api/admin/dashboard/stats",
            {
                method: "GET",
                headers: {
                    "Authorization": "Bearer " + adminToken
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {

            alert(data.message || "Unable to load dashboard statistics.");

            if (response.status === 401) {
                sessionStorage.removeItem("campusFindAdminToken");
                sessionStorage.removeItem("campusFindAdmin");
                window.location.href = "admin.html";
            }

            return;
        }

        document.getElementById("totalStudents").textContent =
            data.totalStudents;

        document.getElementById("totalItems").textContent =
            data.totalItems;

        document.getElementById("totalClaims").textContent =
            data.totalClaims;

        document.getElementById("pendingClaims").textContent =
            data.pendingClaims;

        document.getElementById("recoveredClaims").textContent =
            data.recoveredClaims;

    } catch (error) {

        console.error("Dashboard statistics error:", error);

        alert("Unable to connect to the server.");

    }

}

// Load statistics when dashboard opens
loadDashboardStats();


// =====================================
// LOAD AND DISPLAY STUDENTS
// =====================================

let allStudents = [];

async function loadStudents() {

    const tableBody = document.getElementById("studentsTableBody");

    try {

        const response = await fetch(
            "http://localhost:3000/api/admin/students",
            {
                method: "GET",
                headers: {
                    "Authorization": "Bearer " + adminToken
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            tableBody.textContent = data.message || "Unable to load students.";
            return;
        }

        allStudents = data;

        displayStudents(allStudents);

    } catch (error) {

        console.error("Student loading error:", error);

        tableBody.textContent = "Unable to connect to server.";

    }

}

function displayStudents(students) {

    const tableBody = document.getElementById("studentsTableBody");

    tableBody.replaceChildren();

    if (students.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 4;
        cell.textContent = "No students found.";

        row.appendChild(cell);
        tableBody.appendChild(row);

        return;
    }

    students.forEach(student => {

        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = student.name || "N/A";

        const usnCell = document.createElement("td");
        usnCell.textContent = student.usn || "N/A";

        const emailCell = document.createElement("td");
        emailCell.textContent = student.email || "N/A";

        const dateCell = document.createElement("td");

        dateCell.textContent = student.createdAt
            ? new Date(student.createdAt).toLocaleDateString()
            : "N/A";

        
           
const actionCell = document.createElement("td");

const deleteButton = document.createElement("button");

deleteButton.textContent = "Delete";
deleteButton.className = "admin-delete-btn";

deleteButton.addEventListener("click", async function () {

    const confirmed = confirm(
        "Are you sure you want to delete student " +
        student.name + "?"
    );

    if (!confirmed) {
        return;
    }

    try {

        const response = await fetch(
            "http://localhost:3000/api/admin/students/" +
            encodeURIComponent(student._id),
            {
                method: "DELETE",
                headers: {
                    "Authorization": "Bearer " + adminToken
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Unable to delete student.");
            return;
        }

        alert("Student deleted successfully!");

        await loadStudents();
        await loadDashboardStats();

    } catch (error) {

        console.error("Student deletion error:", error);

        alert("Unable to connect to server.");

    }

});

actionCell.appendChild(deleteButton);

row.append(
    nameCell,
    usnCell,
    emailCell,
    dateCell,
    actionCell
);
 

        tableBody.appendChild(row);

    });

}

// Search students
document.getElementById("studentSearch").addEventListener(
    "input",
    function () {

        const searchValue = this.value.toLowerCase();

        const filteredStudents = allStudents.filter(student => {

            return (
                (student.name || "").toLowerCase().includes(searchValue) ||
                (student.usn || "").toLowerCase().includes(searchValue) ||
                (student.email || "").toLowerCase().includes(searchValue)
            );

        });

        displayStudents(filteredStudents);

    }
);

// Load students when dashboard opens
loadStudents();


// =====================================
// LOAD AND DISPLAY ALL REPORTS
// =====================================

let allItems = [];

async function loadItems() {

    const tableBody = document.getElementById("itemsTableBody");

    try {

        const response = await fetch(
            "http://localhost:3000/api/admin/items",
            {
                method: "GET",
                headers: {
                    "Authorization": "Bearer " + adminToken
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            tableBody.textContent = data.message || "Unable to load reports.";
            return;
        }

        allItems = data;
        console.log("Admin reports data:", data);

        displayItems(allItems);

    } catch (error) {

        console.error("Report loading error:", error);

        tableBody.textContent = "Unable to connect to server.";

    }

}

function displayItems(items) {

    const tableBody = document.getElementById("itemsTableBody");

    tableBody.replaceChildren();

    if (items.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = "No reports found.";

        row.appendChild(cell);
        tableBody.appendChild(row);

        return;
    }

    items.forEach(item => {

        const row = document.createElement("tr");

        const itemName = document.createElement("td");
        itemName.textContent = item.name || "N/A";

        const type = document.createElement("td");
        type.textContent = item.type || "N/A";

        const category = document.createElement("td");
        category.textContent = item.category || "N/A";

        const location = document.createElement("td");
        location.textContent = item.location || "N/A";

        const owner = document.createElement("td");
owner.textContent = item.owner?.name || "N/A";

        const date = document.createElement("td");

        date.textContent = item.createdAt
            ? new Date(item.createdAt).toLocaleDateString()
            : "N/A";

        
const action = document.createElement("td");

const deleteButton = document.createElement("button");

deleteButton.textContent = "Delete";
deleteButton.className = "admin-delete-btn";

deleteButton.addEventListener("click", async function () {

    const confirmed = confirm(
        "Are you sure you want to delete this report?"
    );

    if (!confirmed) {
        return;
    }

    try {

        const response = await fetch(
            "http://localhost:3000/api/admin/items/" +
            encodeURIComponent(item.id),
            {
                method: "DELETE",
                headers: {
                    "Authorization": "Bearer " + adminToken
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Unable to delete report.");
            return;
        }

        alert("Report deleted successfully!");

        await loadItems();
        await loadDashboardStats();

    } catch (error) {

        console.error("Admin delete error:", error);

        alert("Unable to connect to server.");

    }

});

action.appendChild(deleteButton);

row.append(
    itemName,
    type,
    category,
    location,
    owner,
    date,
    action
);


        tableBody.appendChild(row);

    });

}

// Search reports
document.getElementById("itemSearch").addEventListener(
    "input",
    function () {

        const searchValue = this.value.toLowerCase();

        const filteredItems = allItems.filter(item => {

            return (
                (item.name || "").toLowerCase().includes(searchValue)||ß
                (item.category || "").toLowerCase().includes(searchValue) ||
                (item.location || "").toLowerCase().includes(searchValue)
            );

        });

        displayItems(filteredItems);

    }
);

// Load reports when dashboard opens
loadItems();


// =====================================
// LOAD AND DISPLAY ALL CLAIMS
// =====================================

let allClaims = [];

async function loadClaims() {

    const tableBody = document.getElementById("claimsTableBody");

    try {

        const response = await fetch(
            "http://localhost:3000/api/admin/claims",
            {
                method: "GET",
                headers: {
                    "Authorization": "Bearer " + adminToken
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            tableBody.textContent =
                data.message || "Unable to load claims.";
            return;
        }

        allClaims = data;

        displayClaims(allClaims);

    } catch (error) {

        console.error("Claims loading error:", error);

        tableBody.textContent = "Unable to connect to server.";

    }

}

function displayClaims(claims) {

    const tableBody = document.getElementById("claimsTableBody");

    tableBody.replaceChildren();

    if (claims.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = "No claims found.";

        row.appendChild(cell);
        tableBody.appendChild(row);

        return;
    }

    claims.forEach(claim => {

        const row = document.createElement("tr");

        const claimId = document.createElement("td");
        claimId.textContent = claim.id || "N/A";

        const itemName = document.createElement("td");
        itemName.textContent = claim.itemName || "N/A";

        const studentName = document.createElement("td");
        studentName.textContent =
            claim.claimant?.name || claim.studentName || "N/A";

        const reason = document.createElement("td");
        reason.textContent = claim.reason || "N/A";

        const date = document.createElement("td");
        date.textContent = claim.dateSubmitted || "N/A";

        const status = document.createElement("td");
        status.textContent = claim.status || "N/A";

        row.append(
            claimId,
            itemName,
            studentName,
            reason,
            date,
            status
        );

        tableBody.appendChild(row);

    });

}


function filterClaims() {

    const searchValue = document
        .getElementById("claimSearch")
        .value.toLowerCase();

    const selectedStatus = document
        .getElementById("claimStatusFilter")
        .value;

    const filteredClaims = allClaims.filter(claim => {

        const matchesSearch =
            (claim.id || "").toLowerCase().includes(searchValue) ||
            (claim.itemName || "").toLowerCase().includes(searchValue) ||
            (claim.studentName || "").toLowerCase().includes(searchValue) ||
            (claim.claimant?.name || "").toLowerCase().includes(searchValue) ||
            (claim.status || "").toLowerCase().includes(searchValue);

        const matchesStatus =
            selectedStatus === "All" ||
            claim.status === selectedStatus;

        return matchesSearch && matchesStatus;

    });

    displayClaims(filteredClaims);

}
// search event listener
document.getElementById("claimSearch").addEventListener(
    "input",
    filterClaims
);

document.getElementById("claimStatusFilter").addEventListener(
    "change",
    filterClaims
);


// Load claims when dashboard opens
loadClaims();
