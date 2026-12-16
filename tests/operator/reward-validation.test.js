'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validarPedidoXP } = require('../../core/operator/reward-validation');

test('aceita um pedido XP válido', () => {
    assert.deepEqual(
        validarPedidoXP({
            target_uid: 'VG90-123',
            amount: 500,
            operation_id: 'operacao-123'
        }),
        {
            valid: true,
            targetUid: 'VG90-123',
            amount: 500,
            operationId: 'operacao-123'
        }
    );
});

test('remove espaços exteriores dos identificadores', () => {
    const result = validarPedidoXP({
        target_uid: ' VG90-123 ',
        amount: 10,
        operation_id: ' operacao-123 '
    });

    assert.equal(result.targetUid, 'VG90-123');
    assert.equal(result.operationId, 'operacao-123');
});

test('rejeita destinatário vazio ou demasiado longo', () => {
    assert.equal(validarPedidoXP({
        target_uid: ' ',
        amount: 10,
        operation_id: 'operacao-123'
    }).valid, false);

    assert.equal(validarPedidoXP({
        target_uid: 'A'.repeat(129),
        amount: 10,
        operation_id: 'operacao-123'
    }).valid, false);
});

test('rejeita quantidades inválidas', () => {
    for (const amount of [0, -1, 1.5, '100', null, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
        assert.equal(validarPedidoXP({
            target_uid: 'VG90-123',
            amount,
            operation_id: 'operacao-123'
        }).valid, false);
    }
});

test('aceita a maior quantidade inteira segura', () => {
    assert.equal(validarPedidoXP({
        target_uid: 'VG90-123',
        amount: Number.MAX_SAFE_INTEGER,
        operation_id: 'operacao-123'
    }).valid, true);
});

test('rejeita identificadores de operação inválidos', () => {
    for (const operation_id of ['', 'curto', 'A'.repeat(129), null, 123]) {
        assert.equal(validarPedidoXP({
            target_uid: 'VG90-123',
            amount: 10,
            operation_id
        }).valid, false);
    }
});

test('rejeita corpo ausente ou inválido', () => {
    assert.equal(validarPedidoXP().valid, false);
    assert.equal(validarPedidoXP(null).valid, false);
    assert.equal(validarPedidoXP('texto').valid, false);
});
