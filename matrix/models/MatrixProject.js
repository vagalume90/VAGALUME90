const mongoose = require('mongoose');

const MatrixProjectSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },
        description: {
            type: String,
            default: '',
            trim: true,
            maxlength: 2000
        },
        owner_uid: {
            type: String,
            required: true,
            index: true
        },
        visibility: {
            type: String,
            enum: ['private', 'public'],
            default: 'private',
            index: true
        },
        status: {
            type: String,
            enum: ['active', 'archived'],
            default: 'active',
            index: true
        }
    },
    {
        collection: 'matrix_projects',
        timestamps: {
            createdAt: 'created_at',
            updatedAt: 'updated_at'
        }
    }
);

module.exports = mongoose.models.MatrixProject || mongoose.model('MatrixProject', MatrixProjectSchema);
