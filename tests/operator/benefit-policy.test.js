'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
    avaliarPoliticaBeneficio
} = require('../../core/operator/benefit-policy');

const catalog = {
    xp: { enabled: true },
    bonus: { enabled: true },
    disabled_reward: { enabled: false }
};

function politica(overrides = {}) {
    return avaliarPoliticaBeneficio({
        targetUid: 'VG90-9999',
        actorUid: 'ARENA',
        operatorUid: 'VG90-2109',
        source: 'arena',
        benefitKey: 'xp',
        catalog,
        ...overrides
    });
}

test('reconhece o Operador Alfa pela identidade do ator', () => {
    assert.deepEqual(
        politica({
            actorUid: 'VG90-2109',
            source: 'operator_admin'
        }),
        {
            valid: true,
            benefitKey: 'xp',
            isOperatorAlfa: true,
            bypassNormalLimits: true,
            policy: 'unlimited'
        }
    );
});

test('Operador Alfa pode autorizar benefícios para outro destinatário', () => {
    const result = politica({
        targetUid: 'VG90-9999',
        actorUid: 'VG90-2109',
        source: 'operator_admin'
    });

    assert.equal(result.valid, true);
    assert.equal(result.isOperatorAlfa, true);
    assert.equal(result.bypassNormalLimits, true);
    assert.equal(result.policy, 'unlimited');
});

test('ser destinatário Operador Alfa não concede autoridade', () => {
    const result = politica({
        targetUid: 'VG90-2109',
        actorUid: 'ARENA',
        source: 'arena'
    });

    assert.equal(result.valid, true);
    assert.equal(result.isOperatorAlfa, false);
    assert.equal(result.bypassNormalLimits, false);
    assert.equal(result.policy, 'normal');
});

test('a identidade do Operador Alfa sem origem administrativa não ignora limites', () => {
    const result = politica({
        actorUid: 'VG90-2109',
        source: 'arena'
    });

    assert.equal(result.valid, true);
    assert.equal(result.isOperatorAlfa, true);
    assert.equal(result.bypassNormalLimits, false);
    assert.equal(result.policy, 'normal');
});

test('aplica a mesma política a benefícios diferentes', () => {
    for (const benefitKey of ['xp', 'bonus']) {
        const result = politica({
            actorUid: 'VG90-2109',
            source: 'operator_admin',
            benefitKey
        });

        assert.equal(result.valid, true);
        assert.equal(result.bypassNormalLimits, true);
        assert.equal(result.policy, 'unlimited');
    }
});

test('não reconhece o Operador Alfa sem UID oficial configurado', () => {
    const result = politica({
        actorUid: 'VG90-2109',
        operatorUid: ''
    });

    assert.equal(result.valid, true);
    assert.equal(result.isOperatorAlfa, false);
    assert.equal(result.policy, 'normal');
});

test('rejeita benefícios não registados ou desativados', () => {
    for (const benefitKey of ['unknown', 'disabled_reward']) {
        const result = politica({ benefitKey });

        assert.equal(result.valid, false);
        assert.equal(result.reason, 'benefit_unavailable');
    }
});

test('rejeita dados de entrada inválidos', () => {
    const casos = [
        { targetUid: '' },
        { actorUid: '' },
        { source: 'unknown' }
    ];

    for (const dados of casos) {
        const result = politica(dados);
        assert.equal(result.valid, false);
        assert.equal(result.reason, 'invalid_input');
    }
});
