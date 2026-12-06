require("dotenv").config({ path: __dirname + "/.env" });


const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

// Import Item model
const Item = require("./models/Item");
const Claim = require("./models/Claim");
const Student = require("./models/Student");
const Admin = require("./models/Admin");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Notification = require("./models/Notification");

async function createNotification(studentId, message, session = null) {

    const notification = new Notification({
        student: studentId,
        message: message
    });

    await notification.save(
        session ? { session } : {}
    );

}

const app = express();


const PORT = 3000;

// Middleware
app.use(express.json({ limit: "10mb" }));
app.use(cors());

// Home route
app.get("/", (req, res) => {
    res.send("CampusFind Backend is Running!");
});

// POST API - Save new items to MongoDB

app.post("/api/items", authenticateToken, async (req, res, next) => {

    try {

        // Check whether custom ID exists
        if (!req.body.id) {
            return res.status(400).json({
                message: "Report ID is required"
            });
        }

        // Check for duplicate ID
        const existingItem = await Item.findOne({
            id: String(req.body.id)
        });

        if (existingItem) {
            return res.status(409).json({
                message: "Report ID already exists"
            });
        }

        const newItem = new Item({
    id: String(req.body.id),
    name: req.body.name,
    category: req.body.category,
    type: req.body.type,
    icon: req.body.icon,
    description: req.body.description,
    location: req.body.location,
    date: req.body.date,
    image: req.body.image || "",
    owner: req.student._id
});

        const savedItem = await newItem.save();


        res.status(201).json({
            message: "Item saved successfully!",
            item: savedItem
        });

    } 
    catch (error) {
    next(error);
}
});

// GET API - Retrieve all items from MongoDB
app.get("/api/items", async (req, res, next) => {

    try {

        const campusItems = await Item.find().sort({ createdAt: -1 });

        res.json(campusItems);

    } catch (error) {
    next(error);
}

});


// POST - SUBMIT A CLAIM
app.post("/api/claims", authenticateToken, async (req, res, next) => {
    try {
        const { itemId, reason } = req.body;

        // Validate required fields
        if (
            typeof itemId !== "string" ||
            !itemId.trim() ||
            typeof reason !== "string" ||
            !reason.trim()
        ) {
            return res.status(400).json({
                message: "Item ID and claim reason are required"
            });
        }

        const trimmedReason = reason.trim();

        if (trimmedReason.length > 500) {
            return res.status(400).json({
                message: "Claim reason cannot exceed 500 characters"
            });
        }

        // Find the reported item in the database
        const item = await Item.findOne({
            id: itemId.trim()
        });

        if (!item) {
            return res.status(404).json({
                message: "Item not found"
            });
        }

        // Prevent students from claiming their own reports
        if (String(item.owner) === String(req.student._id)) {
            return res.status(403).json({
                message: "You cannot claim your own report"
            });
        }

        // Prevent duplicate claims
        const duplicateClaim = await Claim.findOne({
            itemId: item.id,
            claimant: req.student._id
        });

        if (duplicateClaim) {
            return res.status(409).json({
                message: "You have already submitted a claim for this report"
            });
        }

        // Generate claim details on the server
        const newClaim = new Claim({
            id: new mongoose.Types.ObjectId().toString(),
            itemId: item.id,
            itemName: item.name,
            studentName: req.student.name,
            reason: trimmedReason,
            dateSubmitted: new Date().toISOString(),
            status: "Pending",
            claimant: req.student._id
        });

        const savedClaim = await newClaim.save();

        // Notify the report owner
        await createNotification(
            item.owner,
            req.student.name + " submitted a claim for your item: " + item.name
        );

        res.status(201).json({
            message: "Claim submitted successfully!",
            claim: savedClaim
        });

    } catch (error) {
        next(error);
    }
});

// =====================================
// GET - FETCH ALL CLAIMS
// =====================================

app.get("/api/claims", authenticateToken, async (req, res, next) => {
    try {
        const claims = await Claim.find({
            claimant: req.student._id
        }).sort({
            createdAt: -1
        });

        res.status(200).json(claims);

    } catch (error) {
        next(error);
    }
});
// =====================================
// GET - FETCH CLAIMS RECEIVED ON MY ITEMS
// =====================================

app.get("/api/claims/received", authenticateToken, async (req, res, next) => {
    try {
        // Find reports owned by the logged-in student
        const myItems = await Item.find({
            owner: req.student._id
        }).select("id");

        const myItemIds = myItems.map(item => item.id);

        // Find claims submitted for those reports
        const claims = await Claim.find({
            itemId: { $in: myItemIds }
        }).sort({
            createdAt: -1
        });

        res.status(200).json(claims);

    } catch (error) {
        next(error);
    }
});
// =====================================
// PUT - UPDATE CLAIM STATUS
// =====================================

app.put("/api/claims/:id", authenticateToken, async (req, res, next) => {
    try {
        const { status } = req.body;

        const allowedStatuses = ["Accepted", "Rejected", "Recovered"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid claim status"
            });
        }

        const claim = await Claim.findOne({
            id: req.params.id
        });

        if (!claim) {
            return res.status(404).json({
                message: "Claim not found"
            });
        }

        const item = await Item.findOne({
            id: claim.itemId
        });

        if (!item) {
            return res.status(404).json({
                message: "Reported item not found"
            });
        }

        // Only the item owner can accept or reject
        if (status === "Accepted" || status === "Rejected") {

            if (String(item.owner) !== String(req.student._id)) {
                return res.status(403).json({
                    message: "Only the report owner can accept or reject claims"
                });
            }

            if (claim.status !== "Pending") {
                return res.status(400).json({
                    message: "This claim has already been processed"
                });
            }
        }

        // Only the claimant can mark an accepted claim as recovered
        if (status === "Recovered") {

            if (String(claim.claimant) !== String(req.student._id)) {
                return res.status(403).json({
                    message: "Only the claimant can mark this claim as recovered"
                });
            }

            if (claim.status !== "Accepted") {
                return res.status(400).json({
                    message: "Only accepted claims can be marked as recovered"
                });
            }
        }

        claim.status = status;

        const updatedClaim = await claim.save();
        
        // Notify claimant about claim decision
if (status === "Accepted" || status === "Rejected") {

    await createNotification(
        claim.claimant,
        "Your claim for " + claim.itemName +
        " was " + status.toLowerCase() + "."
    );

}
// Notify report owner when item is recovered
if (status === "Recovered") {
    await createNotification(
        item.owner,
        claim.studentName +
        " marked your item " + claim.itemName +
        " as recovered."
    );
}

        res.status(200).json({
            message: "Claim status updated successfully!",
            claim: updatedClaim
        });

    } catch (error) {
        next(error);
    }
});

app.put("/api/claims/edit/:id", authenticateToken, async (req, res, next) => {
    try {
        const { reason } = req.body;

       if (typeof reason !== "string" || !reason.trim()) {
    return res.status(400).json({
        message: "Claim reason cannot be empty"
    });
}

const trimmedReason = reason.trim();

if (trimmedReason.length > 500) {
    return res.status(400).json({
        message: "Claim reason cannot exceed 500 characters"
    });
}

        const claim = await Claim.findOne({
            id: req.params.id,
            claimant: req.student._id
        });

        if (!claim) {
            return res.status(404).json({
                message: "Claim not found or unauthorized"
            });
        }

        if (claim.status !== "Pending") {
            return res.status(400).json({
                message: "Only pending claims can be edited"
            });
        }

       claim.reason = trimmedReason;

        const updatedClaim = await claim.save();
        // Notify report owner when claimant edits their claim
const item = await Item.findOne({
    id: claim.itemId
});

if (item && String(item.owner) !== String(req.student._id)) {
    await createNotification(
        item.owner,
        claim.studentName +
        " updated their claim reason for: " + claim.itemName
    );
}
        
        res.status(200).json({
            message: "Claim updated successfully",
            claim: updatedClaim
        });

    } catch (error) {
        next(error);
    }
});
app.delete("/api/claims/cancel/:id", authenticateToken, async (req, res, next) => {
    
    try {

        const claim = await Claim.findOne({
            id: req.params.id,
            claimant: req.student._id
        });

        if (!claim) {
            return res.status(404).json({
                message: "Claim not found or unauthorized"
            });
        }

        if (claim.status !== "Pending") {
            return res.status(400).json({
                message: "Only pending claims can be cancelled"
            });
        }

        // Find the reported item
const item = await Item.findOne({
    id: claim.itemId
});

// Notify report owner before deleting the claim
if (item && String(item.owner) !== String(req.student._id)) {
    await createNotification(
        item.owner,
        claim.studentName +
        " cancelled their claim for: " + claim.itemName
    );
}

// Delete the claim
await claim.deleteOne();

        res.status(200).json({
            message: "Claim cancelled successfully"
        });

    } catch (error) {
        next(error);
    }
});

// CREATE NOTIFICATION
app.post("/api/notifications", authenticateToken, async (req, res, next) => {
    try {
        const { message } = req.body;

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                message: "Notification message is required"
            });
        }

        if (message.trim().length > 500) {
            return res.status(400).json({
                message: "Notification message cannot exceed 500 characters"
            });
        }

        const notification = new Notification({
            student: req.student._id,
            message: message.trim()
        });

        const savedNotification = await notification.save();

        res.status(201).json({
            message: "Notification created successfully",
            notification: savedNotification
        });

    } catch (error) {
        next(error);
    }
});

// MARK ALL NOTIFICATIONS AS READ
app.put("/api/notifications/read", authenticateToken, async (req, res, next) => {
    try {
        await Notification.updateMany(
            { student: req.student._id, read: false },
            { $set: { read: true } }
        );

        res.status(200).json({
            message: "Notifications marked as read"
        });

    } catch (error) {
        next(error);
    }
});

// CLEAR ALL NOTIFICATIONS
app.delete("/api/notifications", authenticateToken, async (req, res, next) => {
    try {
        await Notification.deleteMany({
            student: req.student._id
        });

        res.status(200).json({
            message: "Notifications cleared successfully"
        });

    } catch (error) {
        next(error);
    }
});

// PUT API - Update an existing report
app.put("/api/items/:id", authenticateToken, async (req, res, next) => {

    try {

        // Allow only approved report fields to be updated
const allowedFields = [
    "name",
    "category",
    "type",
    "icon",
    "description",
    "location",
    "date",
    "image"
];

const updates = {};

for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
    }
}

if (Object.keys(updates).length === 0) {
    return res.status(400).json({
        message: "No valid report fields provided"
    });
}

        const updatedItem = await Item.findOneAndUpdate(
            {
                id: req.params.id,
                owner: req.student._id
            },
            updates,
            { returnDocument: "after", runValidators: true }
        );

        if (!updatedItem) {
            return res.status(404).json({
                message: "Report not found or you are not authorized to edit it"
            });
        }
        // Find students who submitted claims for this report
const relatedClaims = await Claim.find({
    itemId: updatedItem.id
});

for (const claim of relatedClaims) {
    await createNotification(
        claim.claimant,
        "The report for " + updatedItem.name +
        " has been updated by its owner."
    );
}

        res.json({
            message: "Report updated successfully!",
            item: updatedItem
        });

    } catch (error) {
        next(error);
    }

});
// DELETE API - Delete an existing report
app.delete("/api/items/:id", authenticateToken, async (req, res, next) => {

    const session = await mongoose.startSession();

    try {

        await session.withTransaction(async () => {

            const query = mongoose.Types.ObjectId.isValid(req.params.id)
                ? {
                    $or: [
                        { id: req.params.id },
                        { _id: req.params.id }
                    ],
                    owner: req.student._id
                }
                : {
                    id: req.params.id,
                    owner: req.student._id
                };

            // Find the report owned by the logged-in student
            const existingItem = await Item.findOne(query).session(session);

            if (!existingItem) {
                const error = new Error(
                    "Report not found or you are not authorized to delete it"
                );
                error.status = 404;
                throw error;
            }

            // Find all associated claims
            const relatedClaims = await Claim.find({
                itemId: existingItem.id
            }).session(session);

            // Notify affected claimants
            for (const claim of relatedClaims) {

                const claimantExists = await Student.exists({
                    _id: claim.claimant
                }).session(session);

                if (claimantExists) {
                    await createNotification(
                        claim.claimant,
                        "The report for " + existingItem.name +
                        " has been deleted by its owner.",
                        session
                    );
                }
            }

            // Delete associated claims
            await Claim.deleteMany({
                itemId: existingItem.id
            }, { session });

            // Delete the report
            await Item.deleteOne({
                _id: existingItem._id
            }, { session });

        });

        res.json({
            message: "Report and associated claims deleted successfully!"
        });

    } catch (error) {

        next(error);

    } finally {

        await session.endSession();

    }

});

// =====================================
// ADMIN DELETE REPORT API
// =====================================

app.delete(
    "/api/admin/students/:id",
    authenticateAdmin,
    async (req, res, next) => {

        const session = await mongoose.startSession();

        try {

            await session.withTransaction(async () => {

                const student = await Student.findById(
                    req.params.id
                ).session(session);

                if (!student) {
                    const error = new Error("Student not found");
                    error.status = 404;
                    throw error;
                }

                // Find reports owned by this student
                const studentItems = await Item.find({
                    owner: student._id
                }).session(session);

                const itemIds = studentItems.map(item => item.id);

                // Find related claims
                const relatedClaims = await Claim.find({
                    $or: [
                        { claimant: student._id },
                        { itemId: { $in: itemIds } }
                    ]
                }).session(session);

                // Notify affected students
                for (const claim of relatedClaims) {

                    const isOwnClaim =
                        claim.claimant.toString() ===
                        student._id.toString();

                    if (!isOwnClaim && itemIds.includes(claim.itemId)) {

                        const claimantExists = await Student.exists({
                            _id: claim.claimant
                        }).session(session);

                        if (claimantExists) {
                            await createNotification(
                                claim.claimant,
                                "A report you claimed has been removed because its owner's account was deleted.",
                                session
                            );
                        }
                    }
                }

                // Delete related claims
                await Claim.deleteMany({
                    $or: [
                        { claimant: student._id },
                        { itemId: { $in: itemIds } }
                    ]
                }, { session });

                // Delete reports
                await Item.deleteMany({
                    owner: student._id
                }, { session });

                // Delete student's notifications
                await Notification.deleteMany({
                    student: student._id
                }, { session });

                // Delete student account
                await Student.findByIdAndDelete(
                    student._id,
                    { session }
                );

            });

            res.json({
                message: "Student and associated records deleted successfully!"
            });

        } catch (error) {

            next(error);

        } finally {

            await session.endSession();

        }

    }
);

app.get("/api/notifications", authenticateToken, async (req, res, next) => {
    try {

        const notifications = await Notification.find({
            student: req.student._id
        }).sort({
            createdAt: -1
        });

        res.status(200).json(notifications);

    } catch (error) {
        next(error);
    }
});


// =====================================
// STUDENT REGISTRATION API
// =====================================

app.post("/api/auth/register", async (req, res, next) => {

    try {

        const { name, usn, email, password } = req.body;

        // Check required fields
        if (!name || !usn || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // Validate email
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email.trim())) {
            return res.status(400).json({
                message: "Enter a valid email address"
            });
        }

        // Validate password
        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        // Check duplicate USN or email
        const existingStudent = await Student.findOne({
            $or: [
                { usn: usn.trim().toUpperCase() },
                { email: email.trim().toLowerCase() }
            ]
        });

        if (existingStudent) {
            return res.status(409).json({
                message: "USN or email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create student
        const newStudent = new Student({
            name: name.trim(),
            usn: usn.trim().toUpperCase(),
            email: email.trim().toLowerCase(),
            password: hashedPassword
        });

        await newStudent.save();

        // Generate JWT token
        const token = jwt.sign(
            { studentId: newStudent._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(201).json({
            message: "Student registered successfully!",
            token,
            student: {
    id: newStudent._id,
    name: newStudent.name,
    usn: newStudent.usn,
    email: newStudent.email,
    createdAt: newStudent.createdAt
}
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "USN or email already registered"
            });
        }

        next(error);
    }

});

// =====================================
// STUDENT LOGIN API
// =====================================

app.post("/api/auth/login", async (req, res, next) => {

    try {

        const { usn, password } = req.body;

        // Check required fields
        if (!usn || !password) {
            return res.status(400).json({
                message: "USN and password are required"
            });
        }

        // Find student by USN
        const student = await Student.findOne({
            usn: usn.trim().toUpperCase()
        });

        if (!student) {
            return res.status(401).json({
                message: "Invalid USN or password"
            });
        }

        // Compare password
        const isPasswordValid = await bcrypt.compare(
            password,
            student.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid USN or password"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            { studentId: student._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful!",
            token,
            student: {
                id: student._id,
                name: student.name,
                usn: student.usn,
                email: student.email,
                createdAt: student.createdAt
            }
        });

    } catch (error) {
        next(error);
    }

});


// =====================================
// ADMIN LOGIN API
// =====================================

app.post("/api/admin/login", async (req, res, next) => {

    try {

        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: "Username and password are required"
            });
        }

        const admin = await Admin.findOne({
            username: username.trim().toLowerCase()
        });

        if (!admin) {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            admin.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        }

        const token = jwt.sign(
            { adminId: admin._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Admin login successful!",
            token,
            admin: {
                id: admin._id,
                username: admin.username
            }
        });

    } catch (error) {
        next(error);
    }

});


// =====================================
// ADMIN VIEW ALL STUDENTS API
// =====================================

app.get(
    "/api/admin/students",
    authenticateAdmin,
    async (req, res, next) => {

        try {

            const students = await Student.find()
                .select("-password")
                .sort({ createdAt: -1 });

            res.json(students);

        } catch (error) {

            next(error);

        }

    }
);



 // =====================================
 // ADMIN VIEW ALL REPORTS API
 // =====================================


app.get(
    "/api/admin/items",
    authenticateAdmin,
    async (req, res, next) => {

        try {

            const items = await Item.find()
                .populate("owner", "name usn")
                .sort({ createdAt: -1 });

            res.json(items);
            

        } catch (error) {

            next(error);

        }

    }
);

// =====================================
// ADMIN DELETE REPORT API
// =====================================

app.delete(
    "/api/admin/items/:id",
    authenticateAdmin,
    async (req, res, next) => {

        const session = await mongoose.startSession();

        try {

            await session.withTransaction(async () => {

                const existingItem = await Item.findOne({
                    id: req.params.id
                }).session(session);

                if (!existingItem) {
                    const error = new Error("Report not found");
                    error.status = 404;
                    throw error;
                }

                // Find claims related to this report
                const relatedClaims = await Claim.find({
                    itemId: existingItem.id
                }).session(session);

                // Notify affected claimants
                for (const claim of relatedClaims) {

                    const claimantExists = await Student.exists({
                        _id: claim.claimant
                    }).session(session);

                    if (claimantExists) {
                        await createNotification(
                            claim.claimant,
                            "The report for " + existingItem.name +
                            " has been deleted by the administrator.",
                            session
                        );
                    }
                }

                // Delete related claims
                await Claim.deleteMany({
                    itemId: existingItem.id
                }, { session });

                // Delete report
                await Item.findOneAndDelete({
                    id: existingItem.id
                }, { session });

            });

            res.json({
                message: "Report and associated claims deleted successfully!"
            });

        } catch (error) {

            next(error);

        } finally {

            await session.endSession();

        }

    }
);

// =====================================
// ADMIN VIEW ALL CLAIMS API
// =====================================

app.get(
    "/api/admin/claims",
    authenticateAdmin,
    async (req, res, next) => {

        try {

            const claims = await Claim.find()
                .populate("claimant", "name usn email")
                .sort({ createdAt: -1 });

            res.json(claims);

        } catch (error) {

            next(error);

        }

    }
);

// =====================================
// ADMIN DASHBOARD STATISTICS API
// =====================================

app.get(
    "/api/admin/dashboard/stats",
    authenticateAdmin,
    async (req, res, next) => {

        try {

            const [
                totalStudents,
                totalItems,
                totalClaims,
                pendingClaims,
                recoveredClaims
            ] = await Promise.all([

                Student.countDocuments(),

                Item.countDocuments(),

                Claim.countDocuments(),

                Claim.countDocuments({
                    status: "Pending"
                }),

                Claim.countDocuments({
                    status: "Recovered"
                })

            ]);

            res.json({
                totalStudents,
                totalItems,
                totalClaims,
                pendingClaims,
                recoveredClaims
            });

        } catch (error) {

            next(error);

        }

    }
);

// =====================================
// AUTHENTICATION MIDDLEWARE
// =====================================

async function authenticateToken(req, res, next) {

    try {

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Access denied. Please login."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const student = await Student.findById(
            decoded.studentId
        ).select("-password");

        if (!student) {
            return res.status(401).json({
                message: "Student account not found"
            });
        }

        req.student = student;

        next();

    } catch (error) {

        if (error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError") {

            return res.status(401).json({
                message: "Invalid or expired token"
            });
        }

        next(error);
    }
}

async function authenticateAdmin(req, res, next) {

    try {

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Admin login required"
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const admin = await Admin.findById(
            decoded.adminId
        ).select("-password");

        if (!admin) {
            return res.status(401).json({
                message: "Admin account not found"
            });
        }

        req.admin = admin;

        next();

    } catch (error) {

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError"
        ) {
            return res.status(401).json({
                message: "Invalid or expired admin token"
            });
        }

        next(error);
    }
}

// =====================================
// GET LOGGED-IN STUDENT
// =====================================

app.get("/api/auth/me", authenticateToken, (req, res) => {

    res.json({
        message: "Student authenticated successfully",
        student: req.student
    });

});

// =====================================
// CHANGE STUDENT PASSWORD API
// =====================================

app.put("/api/auth/change-password", authenticateToken, async (req, res, next) => {

    try {

        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: "Both passwords are required"
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: "New password must contain at least 8 characters"
            });
        }

        // Find student with password
        const student = await Student.findById(req.student._id);

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        // Verify current password
        const isPasswordValid = await bcrypt.compare(
            currentPassword,
            student.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Current password is incorrect"
            });
        }

        // Prevent reusing the same password
        const isSamePassword = await bcrypt.compare(
            newPassword,
            student.password
        );

        if (isSamePassword) {
            return res.status(400).json({
                message: "New password must be different"
            });
        }

        // Hash and save new password
        student.password = await bcrypt.hash(newPassword, 12);

        await student.save();

        res.status(200).json({
            message: "Password changed successfully"
        });

    } catch (error) {
        next(error);
    }

});
// =====================================
// CENTRALIZED ERROR HANDLING
// =====================================

// Handle unknown API routes

// Handle unknown API routes
app.use((req, res, next) => {

    res.status(404).json({
        message: "API route not found"
    });

});

// Handle all application errors
app.use((error, req, res, next) => {

    console.error("Backend Error:", error);

    // Duplicate key error
    if (error.code === 11000) {
        return res.status(409).json({
            message: "A record with this value already exists"
        });
    }

    // Validation error
    if (error.name === "ValidationError") {
        return res.status(400).json({
            message: "Invalid details",
            error: error.message
        });
    }

    // Handle custom status codes
    const statusCode = error.status || error.statusCode || 500;

    res.status(statusCode).json({
        message: statusCode === 500
            ? "Internal server error"
            : error.message
    });

});

// Connect to MongoDB and start server
    mongoose.connect(process.env.MONGODB_URI)
    .then(() => {

        console.log("MongoDB connected successfully!");

        app.listen(PORT, () => {
            console.log(`CampusFind server running at http://localhost:${PORT}`);
        });

    })
    .catch((error) => {

        console.error("MongoDB connection failed:", error);

    });