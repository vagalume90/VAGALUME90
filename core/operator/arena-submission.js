'use strict';

const crypto = require('crypto');

function validarPedidoArena(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { valid: false };
    }

    const submissionId =
        typeof body.submission_id === 'string'
            ? body.submission_id.trim()
            : '';

    const challengeId =
        typeof body.desafio_id === 'string'
            ? body.desafio_id.trim()
            : '';

    const answer =
        body.resposta_utilizador == null
            ? ''
            : typeof body.resposta_utilizador === 'string'
                ? body.resposta_utilizador
                : null;

    if (
        !/^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/.test(submissionId) ||
        !challengeId ||
        challengeId.length > 128 ||
        answer === null ||
        answer.length > 5000
    ) {
        return { valid: false };
    }

    return {
        valid: true,
        submissionId,
        challengeId,
        answer
    };
}

function criarHashResposta(answer) {
    return crypto
        .createHash('sha256')
        .update(String(answer).toLowerCase(), 'utf8')
        .digest('hex');
}

function correspondeSubmissao(registo, pedido) {
    if (!registo || !pedido || !pedido.valid) {
        return false;
    }

    return (
        registo.desafio_id === pedido.challengeId &&
        registo.resposta_hash === criarHashResposta(pedido.answer)
    );
}

module.exports = {
    validarPedidoArena,
    criarHashResposta,
    correspondeSubmissao
};
