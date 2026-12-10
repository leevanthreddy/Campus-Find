
// =====================================
// 1. SAMPLE CAMPUS ITEMS
// =====================================

const items = [];

// =====================================
// 2. LOAD REPORTS FROM MONGODB
// =====================================

let savedReports = [];
let dashboardReports = [];
let backendClaims = [];
let receivedClaims = [];

async function loadItemsFromBackend() {

    try {

        const response = await fetch(
            "http://localhost:3000/api/items"
        );

        if (!response.ok) {
            throw new Error("Could not retrieve backend items");
        }

        const backendItems = await response.json();

        const normalizedItems = backendItems.map(item => ({
            ...item,
            id: String(item.id || item._id)
        }));

        // Replace old reports with the latest MongoDB reports
        items.splice(0, items.length, ...normalizedItems);

        savedReports = normalizedItems.slice();

        // Keep browser storage synchronized with MongoDB
        localStorage.setItem(
            "campusFindReports",
            JSON.stringify(savedReports)
        );

        dashboardReports = normalizedItems;

        displayItems(items);
        displayDashboard();

        console.log("MongoDB reports loaded successfully!");

    } catch (error) {

        console.error("Could not load MongoDB reports:", error);

        // Do not display outdated browser reports
        items.splice(0, items.length);
        savedReports = [];
        dashboardReports = [];

        displayItems(items);
        displayDashboard();

    }
}

// =====================================
// LOAD CLAIMS FROM BACKEND
// =====================================

async function loadClaimsFromBackend() {
    try {
        const response = await fetch(
    "http://localhost:3000/api/claims",
    {
        headers: {
            "Authorization": "Bearer " + sessionStorage.getItem("campusFindToken")
        }
    }
);
        if (!response.ok) {
            throw new Error("Failed to load claims");
        }

        const claims = await response.json();

        backendClaims = Array.isArray(claims)
            ? claims
            : [];

        displayDashboard();

        console.log("Claims loaded from MongoDB:", backendClaims);

    } catch (error) {
        console.error("Error loading claims:", error);
    }
}
async function loadReceivedClaimsFromBackend() {
    try {
        const response = await fetch(
            "http://localhost:3000/api/claims/received",
            {
                headers: {
                    "Authorization": "Bearer " + sessionStorage.getItem("campusFindToken")
                }
            }
        );

        if (!response.ok) {
            throw new Error("Failed to load received claims");
        }

        const claims = await response.json();

        receivedClaims = Array.isArray(claims)
            ? claims
            : [];

        console.log("Received claims loaded:", receivedClaims);

        displayDashboard();

    } catch (error) {
        console.error("Error loading received claims:", error);
    }
}
// =====================================
// 3. GET HTML ELEMENTS
// =====================================

const itemsGrid = document.getElementById("itemsGrid");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");

const categoryButtons =
    document.querySelectorAll(".category-btn");

const emptyMessage = document.getElementById("emptyMessage");

const reportModal = document.getElementById("reportModal");

const openLostForm = document.getElementById("openLostForm");
const openFoundForm = document.getElementById("openFoundForm");

const closeModal = document.getElementById("closeModal");

const reportForm = document.getElementById("reportForm");

const formTitle = document.getElementById("formTitle");

const itemType = document.getElementById("itemType");

const itemImage = document.getElementById("itemImage");

const imagePreview = document.getElementById("imagePreview");

const previewImage = document.getElementById("previewImage");

const formError = document.getElementById("formError");

const formTabs = document.querySelectorAll(".form-tab");


// =====================================
// 4. SAFE HTML TEXT
// =====================================


function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function(char) {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];

    });

}


// =====================================
// MY DASHBOARD
// =====================================

const myReportsGrid = document.getElementById("myReportsGrid");
const myClaimsGrid = document.getElementById("myClaimsGrid");
const receivedClaimsGrid = document.getElementById("receivedClaimsGrid");


function displayDashboard() {

    if (!myReportsGrid || !myClaimsGrid || !receivedClaimsGrid) return;
    // =================================
    // DISPLAY REPORTED ITEMS
    // =================================

    myReportsGrid.innerHTML = "";

    const currentStudent = JSON.parse(
    sessionStorage.getItem("campusFindStudent") || "null"
);

const myOwnReports = currentStudent
    ? items.filter(function(item) {
        return String(item.owner) === String(currentStudent.id);
    })
    : [];

if (myOwnReports.length === 0) {
        myReportsGrid.innerHTML =
            "<p>You haven't reported any items yet.</p>";
    } else {

        myOwnReports.forEach(function(item) {
            const card = document.createElement("div");
            card.className = "dashboard-card";

            card.innerHTML = `
                <h4>${escapeHTML(item.name)}</h4>
                <p><strong>Type:</strong> ${escapeHTML(item.type)}</p>
                <p><strong>Category:</strong> ${escapeHTML(item.category)}</p>
                <p><strong>Location:</strong> ${escapeHTML(item.location)}</p>
                <p><strong>Date:</strong> ${escapeHTML(item.date)}</p>
                <span class="dashboard-status status-${item.type.toLowerCase()}">
    ${escapeHTML(item.type)}
</span>
            `;
          // Check whether this report belongs to this browser
const isOwnReport = currentStudent &&
    String(item.owner) === String(currentStudent.id);

// Add Edit and Delete buttons for own reports
if (isOwnReport) {

    const controls = document.createElement("div");
    controls.className = "claim-controls";

    const editBtn = document.createElement("button");
    editBtn.textContent = "✏️ Edit Report";
    editBtn.className = "accept-claim-btn";
    editBtn.addEventListener("click", function() {
    openEditForm(item);
});
    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "🗑️ Delete Report";
    deleteBtn.className = "reject-claim-btn";
    deleteBtn.addEventListener("click", function() {
    deleteReport(item.id);
});

    controls.appendChild(editBtn);
    controls.appendChild(deleteBtn);

    card.appendChild(controls);
}

myReportsGrid.appendChild(card);
        });
    }
    // =================================
    // DISPLAY CLAIM REQUESTS
    // =================================

    myClaimsGrid.innerHTML = "";

    let claims = backendClaims;
    if (claims.length === 0) {

        myClaimsGrid.innerHTML =
            "<p>You haven't submitted any claim requests yet.</p>";

    } else {

        claims.forEach(function(claim) {

            const card = document.createElement("div");
            card.className = "dashboard-card";

            card.innerHTML = `
                <h4>${escapeHTML(claim.itemName)}</h4>

                <p><strong>Your Name:</strong>
                    ${escapeHTML(claim.studentName)}</p>

                <p><strong>Reason:</strong>
                    ${escapeHTML(claim.reason)}</p>

                <p><strong>Submitted:</strong>
                    ${escapeHTML(claim.dateSubmitted)}</p>

                <span class="dashboard-status status-${(claim.status || "Pending").toLowerCase()}">
    ${escapeHTML(claim.status || "Pending")}
</span>
            `;
            // Add Edit button for pending claims
if (claim.status === "Pending") {

    const editBtn = document.createElement("button");

    editBtn.textContent = "✏️ Edit Claim";
    editBtn.className = "accept-claim-btn";

    editBtn.addEventListener("click", function() {
        editClaim(claim);
    });

    card.appendChild(editBtn);
    const cancelBtn = document.createElement("button");

cancelBtn.textContent = "✖ Cancel Claim";
cancelBtn.className = "reject-claim-btn";

cancelBtn.addEventListener("click", function() {
    cancelClaim(claim);
});

card.appendChild(cancelBtn);
}
            // Add Mark as Recovered button for accepted claims
            if (claim.status === "Accepted") {

                const recoveredBtn = document.createElement("button");

                recoveredBtn.textContent = "✓ Mark as Recovered";
                recoveredBtn.className = "accept-claim-btn";

                 recoveredBtn.addEventListener("click", function() {
                    updateClaimStatus(claim.id, "Recovered");
                });

            card.appendChild(recoveredBtn);
            }
            // Add buttons only for pending requests
            
            myClaimsGrid.appendChild(card);
        });
    }
        // =================================
    // DISPLAY CLAIMS RECEIVED
    // =================================

    receivedClaimsGrid.innerHTML = "";

    if (receivedClaims.length === 0) {

        receivedClaimsGrid.innerHTML =
            "<p>No one has submitted claims on your reports yet.</p>";

    } else {

        receivedClaims.forEach(function(claim) {

            const card = document.createElement("div");
            card.className = "dashboard-card";

            card.innerHTML = `
                <h4>${escapeHTML(claim.itemName)}</h4>
                <p><strong>Claimant:</strong>
                    ${escapeHTML(claim.studentName)}</p>
                <p><strong>Reason:</strong>
                    ${escapeHTML(claim.reason)}</p>
                <p><strong>Submitted:</strong>
                    ${escapeHTML(claim.dateSubmitted)}</p>
                <span class="dashboard-status status-${(claim.status || "Pending").toLowerCase()}">
                    ${escapeHTML(claim.status || "Pending")}
                </span>
            `;

            if (!claim.status || claim.status === "Pending") {

                const controls = document.createElement("div");
                controls.className = "claim-controls";

                const acceptBtn = document.createElement("button");
                acceptBtn.textContent = "Accept";
                acceptBtn.className = "accept-claim-btn";

                const rejectBtn = document.createElement("button");
                rejectBtn.textContent = "Reject";
                rejectBtn.className = "reject-claim-btn";

                acceptBtn.addEventListener("click", function() {
                    updateClaimStatus(claim.id, "Accepted");
                });

                rejectBtn.addEventListener("click", function() {
                    updateClaimStatus(claim.id, "Rejected");
                });

                controls.appendChild(acceptBtn);
                controls.appendChild(rejectBtn);

                card.appendChild(controls);
            }

            receivedClaimsGrid.appendChild(card);
        });
    }
}
async function cancelClaim(claim) {

    const confirmCancel = confirm(
        "Are you sure you want to cancel this claim?"
    );

    if (!confirmCancel) return;

    try {

        const response = await fetch(
            "http://localhost:3000/api/claims/cancel/" + claim.id,
            {
                method: "DELETE",
                headers: {
                    "Authorization": "Bearer " +
                        sessionStorage.getItem("campusFindToken")
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        alert("Claim cancelled successfully!");

        await loadClaimsFromBackend();
        await loadReceivedClaimsFromBackend();

    } catch (error) {

        console.error("Cancel claim error:", error);

        alert(error.message || "Could not cancel claim.");
    }
}
async function editClaim(claim) {

    const updatedReason = prompt(
        "Edit your claim reason:",
        claim.reason
    );

    if (updatedReason === null) return;

    if (!updatedReason.trim()) {
        alert("Claim reason cannot be empty!");
        return;
    }

    try {

        const response = await fetch(
            "http://localhost:3000/api/claims/edit/" + claim.id,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " +
                        sessionStorage.getItem("campusFindToken")
                },
                body: JSON.stringify({
                    reason: updatedReason
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        alert("Claim updated successfully!");

        await loadClaimsFromBackend();

    } catch (error) {

        console.error("Edit claim error:", error);

        alert(error.message || "Could not edit claim.");
    }
}
// =================================
// UPDATE CLAIM STATUS
// =================================

async function updateClaimStatus(claimId, newStatus) {

    const claim =
        backendClaims.find(function(item) {
            return String(item.id) === String(claimId);
        }) ||
        receivedClaims.find(function(item) {
            return String(item.id) === String(claimId);
        });

    if (!claim) {
        alert("Claim request not found!");
        return;
    }

    try {
        const response = await fetch(
            "http://localhost:3000/api/claims/" + claimId,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " +
                        sessionStorage.getItem("campusFindToken")
                },
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Could not update claim"
            );
        }

        await loadNotificationsFromBackend();

        // Reload both claim sections
        await loadClaimsFromBackend();
        await loadReceivedClaimsFromBackend();

        if (newStatus === "Accepted" || newStatus === "Recovered") {
            displayItems(items);
        }

        displayDashboard();

    } catch (error) {
        console.error("Claim status update error:", error);
        alert(error.message || "Could not update claim status.");
    }
}


// =====================================
// 5. DISPLAY ITEMS
// =====================================

function displayItems(itemList) {
    
   // Get IDs of items with accepted claims
const acceptedItemIds = backendClaims
    .filter(claim =>
        (claim.status === "Accepted" ||
         claim.status === "Recovered") &&
        claim.itemId
    )
    .map(claim => String(claim.itemId)); 

    itemsGrid.innerHTML = "";

// Hide items whose claims have been accepted
const visibleItems = itemList.filter(function(item) {

    return !(
        item.type === "Found" &&
        acceptedItemIds.includes(String(item.id))
    );

});

emptyMessage.style.display =
    visibleItems.length === 0 ? "block" : "none";

visibleItems.forEach(function(item) {

        const card = document.createElement("div");

        card.classList.add("item-card");
        card.dataset.id = item.id || "";
        card.dataset.description = item.description || "";
card.dataset.category = item.category || "";
card.dataset.location = item.location || "";
card.dataset.date = item.date || "";

        const statusClass = item.type.toLowerCase();

        const imageHTML = item.image
            ? `<img class="item-photo"
                    src="${item.image}"
                    alt="Photo of ${escapeHTML(item.name)}">`
            : "";
       const currentStudent = JSON.parse(
    sessionStorage.getItem("campusFindStudent") || "null"
);

const isUserReport = currentStudent &&
    String(item.owner) === String(currentStudent.id);
        card.innerHTML = `

            ${imageHTML}

            <div class="item-top">

                <div class="item-icon">
                    ${escapeHTML(item.icon || "📦")}
                </div>

                <span class="item-status ${statusClass}">
                    ${escapeHTML(item.type)}
                </span>

            </div>

            <h3>${escapeHTML(item.name)}</h3>

            <p>${escapeHTML(item.description)}</p>

            <div class="item-meta">

                <span>📍 ${escapeHTML(item.location)}</span>

                <span>${escapeHTML(item.date)}</span>

            </div>
           ${isUserReport && item.type === "Lost" ? `
    <button
        class="resolve-button"
        data-resolve-id="${item.id}">
        ✓ Mark as Found
    </button>
` : ""}
        `;

        itemsGrid.appendChild(card);

    });

}


// =====================================
// 6. SEARCH FUNCTION
// =====================================

function searchItems() {

    const searchText = searchInput.value
        .trim()
        .toLowerCase();

    const activeCategory = document.querySelector(
        ".category-btn.active"
    ).dataset.category;

    const filteredItems = items.filter(function(item) {

        const matchesSearch =
            item.name.toLowerCase().includes(searchText) ||
            item.description.toLowerCase().includes(searchText) ||
            item.location.toLowerCase().includes(searchText);

        const matchesCategory =
            activeCategory === "All" ||
            item.category === activeCategory;

        return matchesSearch && matchesCategory;

    });

    displayItems(filteredItems);

}


// =====================================
// 7. SEARCH EVENTS
// =====================================

searchButton.addEventListener("click", searchItems);

searchInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {
        searchItems();
    }

});


// =====================================
// 8. CATEGORY FILTERS
// =====================================

categoryButtons.forEach(function(button) {

    button.addEventListener("click", function() {

        categoryButtons.forEach(function(btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        searchItems();

    });

});


// =====================================
// 9. OPEN REPORT FORM
// =====================================

function openForm(type) {

    reportModal.classList.add("show");

    document.body.style.overflow = "hidden";

    setFormType(type);

    formError.textContent = "";
    formError.classList.remove("show");

}


openLostForm.addEventListener("click", function() {
    openForm("Lost");
});

openFoundForm.addEventListener("click", function() {
    openForm("Found");
});


// =====================================
// 10. CHANGE FORM TYPE
// =====================================

function setFormType(type) {

    itemType.value = type;

    formTitle.textContent =
        type === "Lost"
            ? "Report Lost Item"
            : "Report Found Item";

    formTabs.forEach(function(tab) {

        tab.classList.toggle(
            "active",
            tab.dataset.type === type
        );

    });

}


formTabs.forEach(function(tab) {

    tab.addEventListener("click", function() {

        setFormType(tab.dataset.type);

    });

});


// =====================================
// 11. CLOSE REPORT FORM
// =====================================

function hideModal() {

    reportModal.classList.remove("show");

    document.body.style.overflow = "";

    // Reset editing mode when modal closes
    editingReportId = null;

}


closeModal.addEventListener("click", hideModal);

reportModal.addEventListener("click", function(event) {

    if (event.target === reportModal) {
        hideModal();
    }

});

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape" &&
        reportModal.classList.contains("show")) {

        hideModal();

    }

});


// =====================================
// 12. IMAGE UPLOAD PREVIEW
// =====================================

let selectedImage = "";
let editingReportId = null;
function openEditForm(item) {

    editingReportId = item.id;

    // Fill the form with existing report details
    document.getElementById("itemName").value = item.name;
    document.getElementById("itemCategory").value = item.category;
    document.getElementById("itemLocation").value = item.location;
    document.getElementById("itemDescription").value = item.description;
    document.getElementById("itemType").value = item.type;

    // Set the existing date
    const parsedDate = new Date(item.date);

    if (!isNaN(parsedDate.getTime())) {
        const year = parsedDate.getFullYear();
        const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
        const day = String(parsedDate.getDate()).padStart(2, "0");

        document.getElementById("itemDate").value =
            `${year}-${month}-${day}`;
    }

    // Preserve the existing image
    selectedImage = item.image || "";
    if (selectedImage) {
    previewImage.src = selectedImage;
    imagePreview.classList.add("show");
} else {
    previewImage.removeAttribute("src");
    imagePreview.classList.remove("show");
}

    // Open the report modal using the normal form method
openForm(item.type);
}

itemImage.addEventListener("change", function() {

    const file = itemImage.files[0];

    selectedImage = "";

    imagePreview.classList.remove("show");

    if (!file) {
        return;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {

        showError("Please select a JPG, PNG or WebP image.");

        itemImage.value = "";
        return;

    }

    if (file.size > 1024 * 1024) {

        showError("Image size must be less than 1 MB.");

        itemImage.value = "";
        return;

    }

    const reader = new FileReader();

    reader.onload = function(event) {

        selectedImage = event.target.result;

        previewImage.src = selectedImage;

        imagePreview.classList.add("show");

        clearError();

    };

    reader.onerror = function() {

        showError("Unable to read this image. Try another file.");

    };

    reader.readAsDataURL(file);

});
// =================================
// DELETE REPORT
// =================================


async function deleteReport(reportId) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this report?"
    );

    if (!confirmDelete) return;

    try {

        const response = await fetch(
            `http://localhost:3000/api/items/${encodeURIComponent(reportId)}`,
            {
    method: "DELETE",
    headers: {
        "Authorization": "Bearer " + sessionStorage.getItem("campusFindToken")
    }
}
        );

        if (!response.ok) {
    throw new Error("Could not delete report from backend.");
}
        // Remove from saved reports
        savedReports = savedReports.filter(function(report) {
            return String(report.id) !== String(reportId);
        });

        // Remove from main items array
        const itemIndex = items.findIndex(function(item) {
            return String(item.id) === String(reportId);
        });

        if (itemIndex !== -1) {
            items.splice(itemIndex, 1);
        }

        // Update browser storage
        localStorage.setItem(
            "campusFindReports",
            JSON.stringify(savedReports)
        );

        // Refresh website
        displayItems(items);
        displayDashboard();

        alert("Report deleted successfully!");

    } catch (error) {

        console.error("Delete error:", error);
        alert("Could not delete the report. Please check your backend.");

    }
}

// =====================================
// 13. FORM ERROR HANDLING
// =====================================

function showError(message) {

    formError.textContent = message;

    formError.classList.add("show");

}

function clearError() {

    formError.textContent = "";

    formError.classList.remove("show");

}


// =====================================
// 14. SUBMIT REPORT
// =====================================

reportForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    clearError();

    const name = document.getElementById("itemName").value.trim();

    const category = document.getElementById("itemCategory").value;

    const location = document.getElementById("itemLocation").value.trim();

    const description = document.getElementById("itemDescription").value.trim();

    const date = document.getElementById("itemDate").value;

    const type = itemType.value;



    if (!name || !category || !location || !description || !date) {

        showError("Please complete all required fields.");

        return;

    }

    if (new Date(date + "T00:00:00") > new Date()) {

        showError("The report date cannot be in the future.");

        return;

    }


    // Convert date into readable format

    const readableDate = new Date(
        date + "T00:00:00"
    ).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });


    // Choose an icon based on category

    const icons = {
        Electronics: "💻",
        Accessories: "🎒",
        Documents: "📄",
        Other: "📦"
    };


    // Create a new report object

// Create report data
const reportData = {

    id: editingReportId !== null
        ? editingReportId
        : Date.now(),
    

    name: name,
    category: category,
    type: type,
    icon: icons[category],
    description: description,
    location: location,
    date: readableDate,
    image: selectedImage

};
    const isEditing = editingReportId !== null;

    // Send report to MongoDB
try {

    if (isEditing) {

        const reportExists = savedReports.some(function(report) {
            return String(report.id) === String(editingReportId);
        });

        if (!reportExists) {
            showError("Report not found!");
            return;
        }

        const response = await fetch(
            `http://localhost:3000/api/items/${encodeURIComponent(editingReportId)}`,
            {
                method: "PUT",
                headers: {
    "Content-Type": "application/json",
    "Authorization": "Bearer " + sessionStorage.getItem("campusFindToken")
},
                body: JSON.stringify(reportData)
            }
        );

        if (!response.ok) {
            throw new Error("Could not update report in MongoDB.");
        }

    } else {

        const result = await sendItemToBackend(reportData);

reportData.owner = result.item.owner;

    }

} catch (error) {

    console.error("Report submission error:", error);

    showError("Could not save your report. Please check whether the backend is running.");

    return;
}

    // Keep previous data in case local saving fails
    const previousReports = savedReports.slice();
    const previousItems = items.slice();


if (editingReportId !== null) {

    // Find existing report
    const reportIndex = savedReports.findIndex(function(report) {
        return String(report.id) === String(editingReportId);
    });

    if (reportIndex === -1) {
        showError("Report not found!");
        return;
    }

    // Preserve original report ownership
reportData.owner = savedReports[reportIndex].owner;

// Update existing report
savedReports[reportIndex] = reportData;
    const itemIndex = items.findIndex(function(item) {
        return String(item.id) === String(editingReportId);
    });

    if (itemIndex !== -1) {
        items[itemIndex] = reportData;
    }

} else {

    // Add a new report
    items.unshift(reportData);
    savedReports.unshift(reportData);

}

// Save reports in browser storage
try {

    localStorage.setItem(
        "campusFindReports",
        JSON.stringify(savedReports)
    );

} catch (error) {

    items.splice(0, items.length, ...previousItems);
    savedReports.splice(0, savedReports.length, ...previousReports);

    showError("Could not save the report.");

    console.error(error);

    return;
}


    // Refresh item cards

    // Reset filters so the new report is visible

    searchInput.value = "";

    categoryButtons.forEach(function(button) {

        button.classList.toggle(
            "active",
            button.dataset.category === "All"
        );

    });

    displayItems(items);
    displayDashboard();


    // Reset form

    reportForm.reset();

    selectedImage = "";

    imagePreview.classList.remove("show");

    previewImage.removeAttribute("src");


    // Close modal

    hideModal();


    // Show success message

    alert(
    isEditing
        ? "Report updated successfully!"
        : type + " item report submitted successfully!"
);

    // Move to item section

    document.getElementById("items").scrollIntoView({
        behavior: "smooth"
    });

});


// =====================================
// 15. SET DEFAULT DATE
// =====================================

const dateInput = document.getElementById("itemDate");

const today = new Date();

const localToday = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

dateInput.value = localToday;

dateInput.max = localToday;


// =====================================
// 16. INITIALIZE CAMPUSFIND
// =====================================

loadItemsFromBackend();

if (sessionStorage.getItem("campusFindToken")) {
    loadClaimsFromBackend();
    loadReceivedClaimsFromBackend();
    loadNotificationsFromBackend();
}

displayDashboard();

console.log("CampusFind reporting system is ready!");
// =================================
// CAMPUSFIND - ITEM DETAILS POPUP
// =================================

const itemModal = document.getElementById("itemModal");
const itemDetailsCloseBtn =
    document.getElementById("closeItemDetailsModal");
const modalItemName = document.getElementById("modalItemName");
const modalDescription = document.getElementById("modalDescription");
const modalCategory = document.getElementById("modalCategory");
const modalLocation = document.getElementById("modalLocation");
const modalDate = document.getElementById("modalDate");
const modalStatus = document.getElementById("modalStatus");
const modalItemImage = document.getElementById("modalItemImage");

// OPEN POPUP
let currentItemId = null;
function openItemModal(item) {

    currentItemId = item.id || null;
    modalItemName.textContent = item.name;
    modalDescription.textContent = item.description;
    modalCategory.textContent = item.category;
    modalLocation.textContent = item.location;
    modalDate.textContent = item.date;
    modalStatus.textContent = item.type || item.status || "";

    // Handle item image
    const modalImageContainer =
        document.querySelector(".modal-image");

    if (item.image) {
        modalItemImage.src = item.image;
        modalImageContainer.style.display = "flex";
    } else {
        modalItemImage.removeAttribute("src");
        modalImageContainer.style.display = "none";
    }

    // Reset claim form whenever a new item opens
    const claimForm = document.getElementById("claimForm");
    const claimMessage = document.getElementById("claimMessage");

    claimForm.reset();
    claimForm.hidden = true;
    claimMessage.textContent = "";

    itemModal.style.display = "flex";

    // Start popup at the top
    document.querySelector(".modal-content").scrollTop = 0;
}


// CLOSE POPUP
function closeItemModal() {
    itemModal.style.display = "none";
}

itemDetailsCloseBtn.addEventListener(
    "click",
    closeItemModal
);

// CLOSE WHEN CLICKING OUTSIDE
itemModal.addEventListener("click", function(event) {
    if (event.target === itemModal) {
        closeItemModal();
    }
});

// CLOSE USING ESCAPE KEY
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        closeItemModal();
    }
});

// CONNECT EXISTING ITEM CARDS TO DETAILS POPUP

if (itemsGrid) {

    itemsGrid.addEventListener("click", async function(event) {

        // Handle Mark as Found button
const resolveButton = event.target.closest(".resolve-button");

if (resolveButton) {
    event.stopPropagation();
    console.log("Mark as Found button clicked!");

    const reportId = resolveButton.dataset.resolveId;

    const report = savedReports.find(
        item => String(item.id) === String(reportId)
    );

    if (!report) {
        alert("Report not found!");
        return;
    }

    try {
        const response = await fetch(
            "http://localhost:3000/api/items/" +
            encodeURIComponent(reportId),
            {
                method: "PUT",
                headers: {
    "Content-Type": "application/json",
    "Authorization": "Bearer " + sessionStorage.getItem("campusFindToken")
},
                body: JSON.stringify({
                    ...report,
                    type: "Found"
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Could not update item"
            );
        }

        report.type = "Found";

        const mainItem = items.find(
            item => String(item.id) === String(reportId)
        );

        if (mainItem) {
            mainItem.type = "Found";
        }

        localStorage.setItem(
            "campusFindReports",
            JSON.stringify(savedReports)
        );

        displayItems(items);
        displayDashboard();

        alert("Item status updated to Found!");

    } catch (error) {
        console.error("Mark as Found error:", error);
        alert(error.message || "Could not update item.");
    }

    return;
}

        const card = event.target.closest(".item-card");

        if (!card) return;

        const itemName =
            card.querySelector("h3")?.textContent.trim() || "Item";

        const status =
            card.querySelector(".item-status")?.textContent.trim() || "";

        const image =
            card.querySelector(".item-photo img, img.item-photo");

        const meta =
            card.querySelector(".item-meta");

        openItemModal({
            id: card.dataset.id,
            name: itemName,
            description: card.dataset.description || "No description available.",
            category: card.dataset.category || "Not specified",
            location: card.dataset.location || meta?.textContent.trim() || "Not specified",
            date: card.dataset.date || "Not specified",
            status: status,
            image: image?.src || ""
        });

    });

}


const campusClaimButton = document.getElementById("claimItemBtn");
const campusClaimForm = document.getElementById("claimForm");
const campusClaimMessage = document.getElementById("claimMessage");

campusClaimButton.addEventListener("click", function () {
    campusClaimForm.hidden = false;
    campusClaimMessage.textContent = "";
});


campusClaimForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const reason = document
        .getElementById("claimReason")
        .value.trim();

    if (!reason) {
        campusClaimMessage.textContent =
            "Please enter your reason for claiming this item.";
        return;
    }

    const newClaim = {
        itemId: String(currentItemId),
        reason: reason
    };

    try {
        const response = await fetch(
            "http://localhost:3000/api/claims",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " +
                        sessionStorage.getItem("campusFindToken")
                },
                body: JSON.stringify(newClaim)
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Could not submit claim"
            );
        }

        backendClaims.unshift(result.claim);

        displayDashboard();

        await loadNotificationsFromBackend();

        campusClaimMessage.textContent =
            "Your claim request has been submitted successfully!";

        campusClaimForm.reset();

    } catch (error) {
        console.error("Claim submission error:", error);

        campusClaimMessage.textContent =
            error.message ||
            "Could not connect to the backend. Please try again.";
    }
});



 // =================================
 // NOTIFICATION PANEL
 // =================================

const notificationBtn =
    document.getElementById("notificationBtn");

const notificationPanel =
    document.getElementById("notificationPanel");

const closeNotifications =
    document.getElementById("closeNotifications");

const clearNotifications =
    document.getElementById("clearNotifications");

const notificationList =
    document.getElementById("notificationList");

const notificationCount =
    document.getElementById("notificationCount");

let notifications = [];

// LOAD NOTIFICATIONS FROM DATABASE
async function loadNotificationsFromBackend() {
    const token = sessionStorage.getItem("campusFindToken");

    if (!token) {
        notifications = [];
        displayNotifications();
        return;
    }

    try {
        const response = await fetch(
            "http://localhost:3000/api/notifications",
            {
                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to load notifications");
        }

        notifications = data.map(function(notification) {
            return {
                id: notification._id,
                message: notification.message,
                read: notification.read,
                date: new Date(notification.createdAt).toLocaleString()
            };
        });

        displayNotifications();

    } catch (error) {
        console.error("Notification loading error:", error);
    }
}

// DISPLAY NOTIFICATIONS
function displayNotifications() {
    const unreadCount = notifications.filter(
        notification => !notification.read
    ).length;

    notificationCount.textContent = unreadCount;
    notificationList.innerHTML = "";

    if (notifications.length === 0) {
        notificationList.innerHTML =
            "<p>No notifications yet.</p>";
        return;
    }

    notifications.forEach(function(notification) {
        const card = document.createElement("div");
        card.className = "notification-card";

        const message = document.createElement("p");
        message.textContent = notification.message;

        const date = document.createElement("small");
        date.textContent = notification.date;

        card.appendChild(message);
        card.appendChild(date);

        if (!notification.read) {
            card.style.borderLeft = "3px solid #a78bfa";
        }

        notificationList.appendChild(card);
    });
}

// MARK ALL NOTIFICATIONS AS READ
async function markNotificationsRead() {
    const token = sessionStorage.getItem("campusFindToken");

    if (!token) return;

    try {
        const response = await fetch(
            "http://localhost:3000/api/notifications/read",
            {
                method: "PUT",
                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Could not mark notifications as read");
        }

        notifications.forEach(function(notification) {
            notification.read = true;
        });

        displayNotifications();

    } catch (error) {
        console.error("Mark notifications read error:", error);
    }
}

// MARK ALL AS READ BUTTON
document.getElementById("markAllRead").addEventListener("click", async function() {
    await markNotificationsRead();
});


// OPEN NOTIFICATION PANEL
notificationBtn.addEventListener("click", async function() {
    notificationPanel.classList.toggle("show");

    if (notificationPanel.classList.contains("show")) {
        await loadNotificationsFromBackend();
        await markNotificationsRead();
    }
});

// CLOSE NOTIFICATION PANEL
closeNotifications.addEventListener("click", function() {
    notificationPanel.classList.remove("show");
});

// CLEAR ALL NOTIFICATIONS
clearNotifications.addEventListener("click", async function() {
    const confirmClear = confirm(
        "Are you sure you want to clear all notifications?"
    );

    if (!confirmClear) return;

    const token = sessionStorage.getItem("campusFindToken");

    if (!token) return;

    try {
        const response = await fetch(
            "http://localhost:3000/api/notifications",
            {
                method: "DELETE",
                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Could not clear notifications");
        }

        notifications = [];
        displayNotifications();

    } catch (error) {
        console.error("Clear notifications error:", error);
        alert(error.message || "Could not clear notifications.");
    }
});

// INITIAL DISPLAY
displayNotifications();


// =================================
// DASHBOARD TAB SWITCHING
// =================================

const dashboardTabs =
    document.querySelectorAll(".dashboard-tab");

const dashboardContents =
    document.querySelectorAll(".dashboard-content");

dashboardTabs.forEach(function(tab) {

    tab.addEventListener("click", function() {

        // Remove active class from all tabs
        dashboardTabs.forEach(function(button) {
            button.classList.remove("active");
        });

        // Hide all dashboard sections
        dashboardContents.forEach(function(content) {
            content.classList.remove("active");
        });

        // Activate selected tab
        tab.classList.add("active");

        const targetTab = document.getElementById(
            tab.dataset.tab
        );

        targetTab.classList.add("active");

    });

});
// =================================
// CAMPUSFIND THEME SWITCHER
// =================================

const campusThemeButton = document.getElementById("themeBtn");
const campusThemeDropdown = document.getElementById("themeDropdown");
const campusThemeOptions = document.querySelectorAll(".theme-option");

// Open and close theme dropdown
campusThemeButton.addEventListener("click", () => {
    campusThemeDropdown.classList.toggle("show");
});

// Change theme
campusThemeOptions.forEach(option => {
    option.addEventListener("click", () => {

        const selectedTheme = option.dataset.theme;

        document.body.setAttribute("data-theme", selectedTheme);

        localStorage.setItem("campusFindTheme", selectedTheme);

        campusThemeDropdown.classList.remove("show");
    });
});

// Load saved theme after refreshing
const savedCampusTheme = localStorage.getItem("campusFindTheme");

if (savedCampusTheme) {
    document.body.setAttribute("data-theme", savedCampusTheme);
}

async function sendItemToBackend(reportData) {

    const response = await fetch(
        "http://localhost:3000/api/items",
        {
            method: "POST",
            headers: {
    "Content-Type": "application/json",
    "Authorization": "Bearer " + sessionStorage.getItem("campusFindToken")
},
            body: JSON.stringify(reportData)
        }
    );

    if (!response.ok) {
        throw new Error("Backend could not save the report.");
    }

    return await response.json();
}


// =====================================
// CAMPUSFIND AUTHENTICATION
// =====================================

// Restore logged-in student after page refresh
const savedStudent = sessionStorage.getItem("campusFindStudent");
const savedToken = sessionStorage.getItem("campusFindToken");

const authModal = document.getElementById("authModal");

if (savedStudent && savedToken) {

    const student = JSON.parse(savedStudent);

        document.getElementById("profileName").textContent =
        "Name: " + student.name;

    document.getElementById("profileUSN").textContent =
        "USN: " + student.usn;

    document.getElementById("profileEmail").textContent =
        "Email: " + student.email;

    document.getElementById("dashboardStudentName").textContent =
        "Welcome, " + student.name + "!";

    document.getElementById("dashboardStudentUSN").textContent =
        "USN: " + student.usn;

    // Keep login modal hidden
    authModal.style.display = "none";

} else {

    // Keep the public campus view open until login is requested
    authModal.style.display = "none";
    authModal.classList.remove("show");

}


const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const authTitle = document.getElementById("authTitle");
const authSubtitle = document.getElementById("authSubtitle");
const authMessage = document.getElementById("authMessage");
const authSwitchText = document.getElementById("authSwitchText");
const authSwitchButton = document.getElementById("authSwitchButton");

let isRegisterMode = false;

const navLoginButton = document.getElementById("navLoginButton");
const closeAuthModal = document.getElementById("closeAuthModal");

if (navLoginButton) {
    navLoginButton.addEventListener("click", function() {
        authModal.style.display = "flex";
        authModal.classList.add("show");
    });
}

if (closeAuthModal) {
    closeAuthModal.addEventListener("click", function() {
        authModal.style.display = "none";
        authModal.classList.remove("show");
    });
}

authSwitchButton.addEventListener("click", () => {
    isRegisterMode = !isRegisterMode;

    authMessage.textContent = "";

    if (isRegisterMode) {
        loginForm.style.display = "none";
        registerForm.style.display = "block";
        authTitle.textContent = "Student Registration";
        authSubtitle.textContent = "Create your CampusFind account";
        authSwitchText.textContent = "Already have an account?";
        authSwitchButton.textContent = "Login";
    } else {
        registerForm.style.display = "none";
        loginForm.style.display = "block";
        authTitle.textContent = "Student Login";
        authSubtitle.textContent = "Login to your CampusFind account";
        authSwitchText.textContent = "Don't have an account?";
        authSwitchButton.textContent = "Register";
    }
});
// STUDENT REGISTRATION

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const usn = document.getElementById("registerUSN").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
        authMessage.textContent = "Passwords do not match!";
        return;
    }

    try {
        const response = await fetch("http://localhost:3000/api/auth/register", {
            method: "POST",
            headers: {
    "Content-Type": "application/json"
},
            body: JSON.stringify({
                name,
                usn,
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed");
        }

        authMessage.textContent = "Registration successful! Please login.";
        authMessage.style.color = "green";

        registerForm.reset();

    } catch (error) {
        authMessage.textContent = error.message;
        authMessage.style.color = "red";
    }
});
// STUDENT LOGIN

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const usn = document.getElementById("loginUSN").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        const response = await fetch("http://localhost:3000/api/auth/login", {
            method: "POST",
        headers: {
    "Content-Type": "application/json"
},    
            body: JSON.stringify({
                usn,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed");
        }

        sessionStorage.setItem("campusFindToken", data.token);
        sessionStorage.setItem("campusFindStudent", JSON.stringify(data.student));
        await loadClaimsFromBackend();
        await loadReceivedClaimsFromBackend();
        await loadNotificationsFromBackend();

displayDashboard();

        authMessage.textContent = "Login successful!";
authMessage.style.color = "green";

authModal.style.display = "none";

const student = data.student;

// Display student details in profile
document.getElementById("profileName").textContent =
    "Name: " + student.name;

document.getElementById("profileUSN").textContent =
    "USN: " + student.usn;

document.getElementById("profileEmail").textContent =
    "Email: " + student.email;

// Display student details in dashboard
document.getElementById("dashboardStudentName").textContent =
    "Welcome, " + student.name + "!";

document.getElementById("dashboardStudentUSN").textContent =
    "USN: " + student.usn;

console.log("Logged-in student:", student.name);

loginForm.reset();

    } catch (error) {
        authMessage.textContent = error.message;
        authMessage.style.color = "red";
    }
});

document.getElementById("logoutButton").addEventListener("click", () => {

    sessionStorage.removeItem("campusFindToken");
    sessionStorage.removeItem("campusFindStudent");

    backendClaims = [];
    receivedClaims = [];
    notifications = [];

    displayDashboard();
    displayNotifications();

    document.getElementById("authModal").style.display = "flex";

    console.log("Student logged out");

});
// =====================================
// AUTOMATIC NOTIFICATION CHECK
// =====================================

setInterval(function() {

    if (sessionStorage.getItem("campusFindToken")) {
        loadNotificationsFromBackend();
    }

}, 10000);

// OPEN STUDENT PROFILE
document.getElementById("viewProfileButton").addEventListener("click", function() {
    document.getElementById("profileModal").style.display = "flex";
});

// CLOSE STUDENT PROFILE
document.getElementById("closeProfileButton").addEventListener("click", function() {
    document.getElementById("profileModal").style.display = "none";
});

// OPEN CHANGE PASSWORD SECTION
document.getElementById("changePasswordButton").addEventListener("click", function() {
    document.getElementById("changePasswordSection").style.display = "block";
    document.getElementById("passwordMessage").textContent = "";
});

// SAVE NEW PASSWORD
document.getElementById("savePasswordButton").addEventListener("click", async function() {

    const currentPassword = document.getElementById("currentPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmNewPassword = document.getElementById("confirmNewPassword").value;
    const message = document.getElementById("passwordMessage");

    if (!currentPassword || !newPassword || !confirmNewPassword) {
        message.textContent = "Please fill all fields.";
        return;
    }

    if (newPassword !== confirmNewPassword) {
        message.textContent = "New passwords do not match.";
        return;
    }

    if (newPassword.length < 8) {
        message.textContent = "Password must contain at least 8 characters.";
        return;
    }

    try {
        const response = await fetch(
            "http://localhost:3000/api/auth/change-password",
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + sessionStorage.getItem("campusFindToken")
                },
                body: JSON.stringify({
                    currentPassword,
                    newPassword
                })
            }
        );

        const data = await response.json();
        message.textContent = data.message;

        if (response.ok) {
            document.getElementById("currentPassword").value = "";
            document.getElementById("newPassword").value = "";
            document.getElementById("confirmNewPassword").value = "";
        }

    } catch (error) {
        message.textContent = "Unable to connect to the server.";
    }
});


// =====================================
// DASHBOARD PANEL + SIDEBAR CONTROLLER
// =====================================

(function () {

    const dashboardPanel = document.getElementById("myReports");
    const navDashboardButton = document.getElementById("navDashboardButton");
    const openDashboardButton = document.getElementById("openDashboardSidebar");

    const sidebar = document.getElementById("dashboardSidebar");
    const overlay = document.getElementById("dashboardSidebarOverlay");
    const closeSidebarButton = document.getElementById("closeDashboardSidebar");

    const sidebarLinks = document.querySelectorAll(".sidebar-link");

    const sidebarName = document.getElementById("sidebarStudentName");
    const sidebarUSN = document.getElementById("sidebarStudentUSN");

    const profileButton = document.getElementById("sidebarProfileButton");
    const passwordButton = document.getElementById("sidebarPasswordButton");
    const profileChangePasswordButton = document.getElementById("profileChangePasswordButton");
const profileSavePasswordButton = document.getElementById("profileSavePasswordButton");
const profilePasswordSection = document.getElementById("profilePasswordSection");
    const sidebarLogoutButton = document.getElementById("sidebarLogoutButton");

    const viewProfileButton = document.getElementById("viewProfileButton");
    const changePasswordButton = document.getElementById("changePasswordButton");
    const mainLogoutButton = document.getElementById("logoutButton");

    const myClaimsGrid = document.getElementById("myClaimsGrid");
    const receivedClaimsGrid = document.getElementById("receivedClaimsGrid");

    const myClaimsBlock = myClaimsGrid
        ? myClaimsGrid.parentElement
        : null;

    const receivedClaimsBlock = receivedClaimsGrid
        ? receivedClaimsGrid.parentElement
        : null;

    let previousBodyOverflow = "";

    // Update student information in the sidebar
    function updateSidebarStudentInfo() {

        try {

            const studentData = sessionStorage.getItem("campusFindStudent");

            if (!studentData) {
                return;
            }

            const student = JSON.parse(studentData);

            if (sidebarName) {
                sidebarName.textContent = student.name || "Student";
            }

            if (sidebarUSN) {
                sidebarUSN.textContent = student.usn
                    ? "USN: " + student.usn
                    : "Student Account";
            }

        } catch (error) {
            console.error("Could not load sidebar student information:", error);
        }
    }

    // Update the My Profile page with logged-in student details
function updateDashboardProfile() {

    const savedStudent = sessionStorage.getItem("campusFindStudent");

    if (!savedStudent) {
        return;
    }

    const student = JSON.parse(savedStudent);

    const profileName = document.getElementById("dashboardProfileName");
    const profileUSN = document.getElementById("dashboardProfileUSN");
    const profileEmail = document.getElementById("dashboardProfileEmail");
    const profileCreated = document.getElementById("dashboardProfileCreated");

    if (profileName) {
        profileName.textContent = student.name || "Not available";
    }

    if (profileUSN) {
        profileUSN.textContent = student.usn || "Not available";
    }

    if (profileEmail) {
        profileEmail.textContent = student.email || "Not available";
    }

    if (profileCreated) {

        const createdDate = student.createdAt
            ? new Date(student.createdAt)
            : null;

        profileCreated.textContent =
            createdDate && !Number.isNaN(createdDate.getTime())
                ? createdDate.toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                })
                : "Not available";
    }
}

    // Open the dashboard and sidebar
    function openDashboard() {

        if (
    !sessionStorage.getItem("campusFindToken") ||
    !sessionStorage.getItem("campusFindStudent")
)  {

            const authModal = document.getElementById("authModal");

            if (authModal) {
                authModal.style.display = "flex";
            }

            return;
        }

        if (!dashboardPanel) {
            return;
        }

        previousBodyOverflow = document.body.style.overflow;

        dashboardPanel.classList.add("dashboard-open");
        document.body.classList.add("dashboard-mode");
        document.body.style.overflow = "hidden";

        if (sidebar) {
            sidebar.classList.add("active");
        }

        if (overlay) {
            overlay.classList.add("active");
        }

        updateSidebarStudentInfo();
        updateDashboardProfile();

        activateDashboardTab("reportsTab");
    }

    // Close dashboard and return to homepage
    function closeDashboard() {

        if (dashboardPanel) {
            dashboardPanel.classList.remove("dashboard-open");
        }

        if (sidebar) {
            sidebar.classList.remove("active");
        }

        if (overlay) {
            overlay.classList.remove("active");
        }

        document.body.classList.remove("dashboard-mode");

        document.body.style.overflow = previousBodyOverflow;
    }

    // Activate the requested dashboard tab
    // Activate the requested dashboard tab
function activateDashboardTab(tabId) {

    // Get all dashboard pages
    const dashboardTabs = document.querySelectorAll(".dashboard-content");

    // Hide all pages
    dashboardTabs.forEach(function (tab) {
        tab.classList.remove("active");
    });

    // Display only the selected page
    const selectedTab = document.getElementById(tabId);

    if (selectedTab) {
        selectedTab.classList.add("active");
    }

}
    // Navbar My Dashboard button
    if (navDashboardButton) {
        navDashboardButton.addEventListener("click", function () {
            openDashboard();
        });
    }

    // Dashboard's own open-sidebar button
    if (openDashboardButton) {
        openDashboardButton.addEventListener("click", function () {

            if (!dashboardPanel.classList.contains("dashboard-open")) {
                openDashboard();
                return;
            }

            if (sidebar) {
                sidebar.classList.add("active");
            }

            if (overlay) {
                overlay.classList.add("active");
            }
        });
    }

    // Close only the sidebar, keeping dashboard open
function closeStudentSidebar() {

    if (sidebar) {
        sidebar.classList.remove("active");
    }

    if (overlay) {
        overlay.classList.remove("active");
    }
}

// Sidebar navigation
// Sidebar navigation
sidebarLinks.forEach(function (link) {

    link.addEventListener("click", function () {

        const tabId = link.dataset.dashboardTab;

        if (!tabId) return;

        sidebarLinks.forEach(function (item) {
            item.classList.remove("active");
        });

        link.classList.add("active");

        activateDashboardTab(tabId);

        closeStudentSidebar();

    });

});
// Close dashboard using its close button
if (closeSidebarButton) {
    closeSidebarButton.addEventListener("click", closeDashboard);
}

// Clicking outside closes only the sidebar
if (overlay) {
    overlay.addEventListener("click", closeStudentSidebar);
}

    // Open My Profile inside the dashboard
if (profileButton) {

    profileButton.addEventListener("click", function () {

        activateDashboardTab("profileTab");

        closeStudentSidebar();

    });

}

    // Open My Profile and show Change Password section
if (passwordButton) {

    passwordButton.addEventListener("click", function () {

        activateDashboardTab("profileTab");

        profilePasswordSection.style.display = "block";

        closeStudentSidebar();

    });

}

    // Reuse the existing logout functionality
    if (sidebarLogoutButton && mainLogoutButton) {

        sidebarLogoutButton.addEventListener("click", function () {
            closeDashboard();
            mainLogoutButton.click();
        });
    }

    // Close dashboard with Escape key
    document.addEventListener("keydown", function (event) {

        if (
            event.key === "Escape" &&
            dashboardPanel &&
            dashboardPanel.classList.contains("dashboard-open")
        ) {
            closeDashboard();
        }
    });

    // Load student information when this controller starts
    updateSidebarStudentInfo();


    // Open Change Password section inside My Profile
if (profileChangePasswordButton) {

    profileChangePasswordButton.addEventListener("click", function () {

        profilePasswordSection.style.display = "block";

        document.getElementById("profilePasswordMessage").textContent = "";

    });

}


// Update Password
if (profileSavePasswordButton) {

    profileSavePasswordButton.addEventListener("click", async function () {

        const currentPassword = document.getElementById("profileCurrentPassword").value;

        const newPassword = document.getElementById("profileNewPassword").value;

        const confirmPassword = document.getElementById("profileConfirmPassword").value;

        const message = document.getElementById("profilePasswordMessage");


        if (!currentPassword || !newPassword || !confirmPassword) {

            message.textContent = "Please fill all fields.";

            return;

        }


        if (newPassword !== confirmPassword) {

            message.textContent = "New passwords do not match.";

            return;

        }


        if (newPassword.length < 8) {

            message.textContent = "Password must contain at least 8 characters.";

            return;

        }


        try {

            const response = await fetch(
                "http://localhost:3000/api/auth/change-password",
                {
                    method: "PUT",

                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": "Bearer " + sessionStorage.getItem("campusFindToken")
                    },

                    body: JSON.stringify({
                        currentPassword,
                        newPassword
                    })
                }
            );


            const data = await response.json();

            message.textContent = data.message;


            if (response.ok) {

                document.getElementById("profileCurrentPassword").value = "";

                document.getElementById("profileNewPassword").value = "";

                document.getElementById("profileConfirmPassword").value = "";

            }

        } catch (error) {

            message.textContent = "Unable to connect to the server.";

        }

    });

}

})();
