
require("dotenv").config({
    path: require("path").join(__dirname, ".env")
});

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Admin = require("./models/Admin");

async function createAdmin() {

    try {

        const username = process.env.ADMIN_USERNAME;
        const password = process.env.ADMIN_PASSWORD;

        if (!username || !password) {
            throw new Error("Admin credentials missing in .env");
        }

        await mongoose.connect(
            "mongodb://127.0.0.1:27017/campusfind"
        );

        const normalizedUsername = username.trim().toLowerCase();

        const hashedPassword = await bcrypt.hash(password, 12);

        const existingAdmin = await Admin.findOne({
            username: normalizedUsername
        });

        if (existingAdmin) {

            existingAdmin.password = hashedPassword;

            await existingAdmin.save();

            console.log("Existing admin password updated successfully!");

        } else {

            const newAdmin = new Admin({
                username: normalizedUsername,
                password: hashedPassword
            });

            await newAdmin.save();

            console.log("Admin account created successfully!");

        }

    } catch (error) {

        console.error("Admin creation failed:", error);

    } finally {

        await mongoose.disconnect();

    }

}

createAdmin();
