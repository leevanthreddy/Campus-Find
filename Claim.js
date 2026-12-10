
const mongoose = require("mongoose");

const claimSchema = new mongoose.Schema({

    id: {
        type: String,
        required: true,
        unique: true
    },

    itemId: {
        type: String,
        required: true
    },
    claimant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Student",
    required: true
},

    itemName: {
        type: String,
        required: true
    },

    studentName: {
        type: String,
        required: true,
        trim: true
    },

    reason: {
        type: String,
        required: true,
        trim: true
    },

    dateSubmitted: {
        type: String,
        required: true
    },

    status: {
        type: String,
        enum: ["Pending", "Accepted", "Rejected", "Recovered"],
        default: "Pending"
    },

    createdAt: {
        type: Date,
        default: Date.now
    }

});

module.exports = mongoose.model("Claim", claimSchema);
