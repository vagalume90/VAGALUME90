const express = require('express');
const MatrixProject = require('../models/MatrixProject');

const router = express.Router();

function requireMatrixLogin(req, res, next) {
    if (!req.session || !req.session.userId || !req.session.uid) {
        return res.status(401).json({
            success: false,
            error: 'Inicia sessão para usar a Matrix.'
        });
    }

    next();
}

function cleanText(value, maxLength) {
    return String(value || '').trim().slice(0, maxLength);
}

router.get('/projects', requireMatrixLogin, async (req, res) => {
    try {
        const projects = await MatrixProject.find({
            owner_uid: req.session.uid,
            status: 'active'
        })
            .sort({ updated_at: -1 })
            .lean();

        return res.json({
            success: true,
            projects
        });
    } catch (error) {
        console.error('Matrix listar projetos:', error);
        return res.status(500).json({
            success: false,
            error: 'Não foi possível carregar os projetos da Matrix.'
        });
    }
});

router.post('/projects', requireMatrixLogin, async (req, res) => {
    try {
        const name = cleanText(req.body?.name, 100);
        const description = cleanText(req.body?.description, 2000);
        const visibility = req.body?.visibility === 'public' ? 'public' : 'private';

        if (name.length < 2) {
            return res.status(400).json({
                success: false,
                error: 'O nome do projeto deve ter pelo menos 2 caracteres.'
            });
        }

        const project = await MatrixProject.create({
            name,
            description,
            visibility,
            owner_uid: req.session.uid
        });

        return res.status(201).json({
            success: true,
            message: 'Projeto criado com sucesso.',
            project
        });
    } catch (error) {
        console.error('Matrix criar projeto:', error);
        return res.status(500).json({
            success: false,
            error: 'Não foi possível criar o projeto da Matrix.'
        });
    }
});

module.exports = router;
