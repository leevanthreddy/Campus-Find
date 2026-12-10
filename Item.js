
const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema({
    
    id: {
    type: String,
    required: [true, "Report ID is required"],
    unique: true,
    trim: true
},
owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Student",
    required: true
},

    name: {
    type: String,
    required: [true, "Item name is required"],
    trim: true,
    minlength: [2, "Item name must contain at least 2 characters"],
    maxlength: [100, "Item name cannot exceed 100 characters"]
},


    category: {
    type: String,
    required: [true, "Category is required"],
    trim: true,
    enum: {
        values: [
            "Electronics",
            "Accessories",
            "Documents",
            "Other"
        ],
        message: "Invalid item category"
    }
},

    type: {
    type: String,
    required: [true, "Report type is required"],
    trim: true,
    enum: {
        values: ["Lost", "Found"],
        message: "Type must be either Lost or Found"
    }
},

    icon: String,

    description: {
    type: String,
    trim: true,
    maxlength: [500, "Description cannot exceed 500 characters"]
},

    location: {
    type: String,
    trim: true,
    maxlength: [100, "Location cannot exceed 100 characters"]
},

    date: String,

    image: {
    type: String,
    default: "",
    maxlength: [5000000, "Image data is too large"]
},

    createdAt: {
        type: Date,
        default: Date.now
    }

});

module.exports = mongoose.model("Item", itemSchema);
