'use strict';

function validarPedidoXP(body) {
    const data = body || {};

    const targetUid =
        typeof data.target_uid === 'string'
            ? data.target_uid.trim()
            : '';

    const operationId =
        typeof data.operation_id === 'string'
            ? data.operation_id.trim()
            : '';

    const amount = data.amount;

    if (
        !targetUid ||
        targetUid.length > 128 ||
        !Number.isSafeInteger(amount) ||
        amount <= 0 ||
        !operationId ||
        operationId.length < 8 ||
        operationId.length > 128
    ) {
        return { valid: false };
    }

    return {
        valid: true,
        targetUid,
        amount,
        operationId
    };
}

module.exports = { validarPedidoXP };
