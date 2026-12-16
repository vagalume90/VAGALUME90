'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
    prepararDistribuicaoBeneficio
} = require('../../core/operator/benefit-engine');

const catalog = Object.freeze({
    xp: Object.freeze({ enabled: true, maxAmount: 500 }),
    bonus: Object.freeze({ enabled: true, maxAmount: 100 }),
    future_reward: Object.freeze({ enabled: true }),
    disabled: Object.freeze({ enabled: false })
});

function pedido(overrides = {}) {
    return {
        targetUid: 'VG90-9999',
        actorUid: 'ARENA',
        operatorUid: 'VG90-2109',
        source: 'arena',
        benefitKey: 'xp',
        amount: 400,
        operationId: 'operation-001',
        catalog,
        ...overrides
    };
}

test('prepara uma distribuição normal dentro do limite', () => {
    const result = prepararDistribuicaoBeneficio(pedido());

    assert.equal(result.valid, true);
    assert.equal(result.policy, 'normal');
    assert.equal(result.amount, 400);
    assert.equal(result.source, 'arena');
    assert.equal(result.distributionStatus, 'prepared');
});

test('Operador Alfa pode conceder acima do limite a outro utilizador', () => {
    const result = prepararDistribuicaoBeneficio(pedido({
        actorUid: 'VG90-2109',
        source: 'operator_admin',
        targetUid: 'VG90-9999',
        amount: 900
    }));

    assert.equal(result.valid, true);
    assert.equal(result.isOperatorAlfa, true);
    assert.equal(result.policy, 'unlimited');
    assert.equal(result.normalLimitsBypassed, true);
});

test('ser destinatário Operador Alfa não permite ultrapassar o limite', () => {
    const result = prepararDistribuicaoBeneficio(pedido({
        targetUid: 'VG90-2109',
        amount: 900
    }));

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'normal_limit_exceeded');
    assert.equal(result.maxAmount, 500);
});

test('Arena não herda privilégios do Operador Alfa', () => {
    const result = prepararDistribuicaoBeneficio(pedido({
        actorUid: 'VG90-2109',
        source: 'arena',
        amount: 900
    }));

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'normal_limit_exceeded');
});

test('mantém compatibilidade com chamadas internas antigas da Arena', () => {
    const { actorUid, source, ...pedidoAntigo } = pedido();
    const result = prepararDistribuicaoBeneficio({
        ...pedidoAntigo,
        amount: 400
    });

    assert.equal(result.valid, true);
    assert.equal(result.actorUid, 'SYSTEM');
    assert.equal(result.source, 'arena');
    assert.equal(result.policy, 'normal');
});

test('rejeita quantidade acima do limite para operação normal', () => {
    const result = prepararDistribuicaoBeneficio(pedido({
        amount: 501
    }));

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'normal_limit_exceeded');
    assert.equal(result.maxAmount, 500);
});

test('permite benefícios futuros sem limite configurado', () => {
    const result = prepararDistribuicaoBeneficio(pedido({
        benefitKey: 'future_reward',
        amount: 700
    }));

    assert.equal(result.valid, true);
    assert.equal(result.policy, 'normal');
});

test('rejeita benefícios inexistentes ou desativados', () => {
    for (const benefitKey of ['unknown', 'disabled']) {
        const result = prepararDistribuicaoBeneficio(
            pedido({ benefitKey })
        );

        assert.equal(result.valid, false);
        assert.equal(result.reason, 'benefit_unavailable');
    }
});

test('rejeita configuração inválida do limite', () => {
    const result = prepararDistribuicaoBeneficio(pedido({
        catalog: {
            xp: { enabled: true, maxAmount: Infinity }
        }
    }));

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'invalid_benefit_configuration');
});

test('rejeita quantidades e identificadores inválidos', () => {
    const casos = [
        { amount: 0 },
        { amount: -1 },
        { amount: 1.5 },
        { amount: Number.MAX_SAFE_INTEGER + 1 },
        { operationId: 'curto' },
        { targetUid: '' }
    ];

    for (const dados of casos) {
        const result = prepararDistribuicaoBeneficio(pedido(dados));
        assert.equal(result.valid, false);
        assert.equal(result.reason, 'invalid_input');
    }
});

test('não aceita um catálogo controlado por uma chave herdada', () => {
    const result = prepararDistribuicaoBeneficio(pedido({
        benefitKey: 'toString',
        catalog: {}
    }));

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'benefit_unavailable');
});
