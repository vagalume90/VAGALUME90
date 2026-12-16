'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
    validarPedidoArena,
    criarHashResposta,
    correspondeSubmissao
} = require('../../core/operator/arena-submission');

test('aceita uma submissão válida', () => {
    const result = validarPedidoArena({
        submission_id: 'tentativa-123',
        desafio_id: 'opt_01',
        resposta_utilizador: 'low-data-metric'
    });

    assert.equal(result.valid, true);
    assert.equal(result.submissionId, 'tentativa-123');
    assert.equal(result.challengeId, 'opt_01');
});

test('rejeita identificadores de submissão inválidos', () => {
    for (const submission_id of ['', 'curto', 'A'.repeat(129), null, 123, 'com espaços 123']) {
        assert.equal(validarPedidoArena({
            submission_id,
            desafio_id: 'opt_01',
            resposta_utilizador: 'resposta'
        }).valid, false);
    }
});

test('rejeita desafio e resposta inválidos', () => {
    assert.equal(validarPedidoArena({
        submission_id: 'tentativa-123',
        desafio_id: '',
        resposta_utilizador: 'resposta'
    }).valid, false);

    assert.equal(validarPedidoArena({
        submission_id: 'tentativa-123',
        desafio_id: 'opt_01',
        resposta_utilizador: {}
    }).valid, false);

    assert.equal(validarPedidoArena({
        submission_id: 'tentativa-123',
        desafio_id: 'opt_01',
        resposta_utilizador: 'A'.repeat(5001)
    }).valid, false);
});

test('permite resposta vazia como tentativa incorreta', () => {
    const result = validarPedidoArena({
        submission_id: 'tentativa-123',
        desafio_id: 'opt_01',
        resposta_utilizador: ''
    });

    assert.equal(result.valid, true);
    assert.equal(result.answer, '');
});

test('hash ignora diferenças entre maiúsculas e minúsculas', () => {
    assert.equal(
        criarHashResposta('LOW-DATA-METRIC'),
        criarHashResposta('low-data-metric')
    );
});

test('reconhece repetição da mesma tentativa', () => {
    const pedido = validarPedidoArena({
        submission_id: 'tentativa-123',
        desafio_id: 'opt_01',
        resposta_utilizador: 'low-data-metric'
    });

    const registo = {
        desafio_id: 'opt_01',
        resposta_hash: criarHashResposta('low-data-metric')
    };

    assert.equal(correspondeSubmissao(registo, pedido), true);
});

test('não confunde respostas ou desafios diferentes', () => {
    const pedido = validarPedidoArena({
        submission_id: 'tentativa-123',
        desafio_id: 'opt_01',
        resposta_utilizador: 'resposta-a'
    });

    assert.equal(correspondeSubmissao({
        desafio_id: 'opt_02',
        resposta_hash: criarHashResposta('resposta-a')
    }, pedido), false);

    assert.equal(correspondeSubmissao({
        desafio_id: 'opt_01',
        resposta_hash: criarHashResposta('resposta-b')
    }, pedido), false);
});
