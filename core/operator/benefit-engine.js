'use strict';

const {
    avaliarPoliticaBeneficio
} = require('./benefit-policy');

/**
 * Prepara uma distribuição universal de benefícios.
 * Não altera saldos, não acede à BD e não executa pagamentos.
 *
 * catalog deve ser fornecido exclusivamente pelo código do servidor.
 *
 * Sem ator/origem explícitos, a operação é considerada interna da Arena.
 */
function prepararDistribuicaoBeneficio({
    targetUid,
    actorUid = 'SYSTEM',
    operatorUid,
    source = 'arena',
    benefitKey,
    amount,
    operationId,
    catalog
} = {}) {
    const uid = typeof targetUid === 'string' ? targetUid.trim() : '';
    const actor = typeof actorUid === 'string' ? actorUid.trim() : '';
    const operator = typeof operatorUid === 'string' ? operatorUid.trim() : '';
    const origin = typeof source === 'string' ? source.trim() : '';
    const key = typeof benefitKey === 'string' ? benefitKey.trim() : '';
    const id = typeof operationId === 'string' ? operationId.trim() : '';

    if (
        !uid ||
        uid.length > 128 ||
        !actor ||
        actor.length > 128 ||
        !key ||
        key.length > 64 ||
        !['arena', 'operator_admin'].includes(origin) ||
        !Number.isSafeInteger(amount) ||
        amount <= 0 ||
        !id ||
        id.length < 8 ||
        id.length > 128 ||
        !catalog ||
        typeof catalog !== 'object' ||
        Array.isArray(catalog)
    ) {
        return { valid: false, reason: 'invalid_input' };
    }

    if (!Object.prototype.hasOwnProperty.call(catalog, key)) {
        return { valid: false, reason: 'benefit_unavailable' };
    }

    const benefit = catalog[key];

    if (!benefit || benefit.enabled !== true) {
        return { valid: false, reason: 'benefit_unavailable' };
    }

    if (
        Object.prototype.hasOwnProperty.call(benefit, 'maxAmount') &&
        (!Number.isSafeInteger(benefit.maxAmount) || benefit.maxAmount <= 0)
    ) {
        return { valid: false, reason: 'invalid_benefit_configuration' };
    }

    const policy = avaliarPoliticaBeneficio({
        targetUid: uid,
        actorUid: actor,
        operatorUid: operator,
        source: origin,
        benefitKey: key,
        catalog
    });

    if (!policy.valid) {
        return policy;
    }

    if (
        !policy.bypassNormalLimits &&
        Number.isSafeInteger(benefit.maxAmount) &&
        amount > benefit.maxAmount
    ) {
        return {
            valid: false,
            reason: 'normal_limit_exceeded',
            maxAmount: benefit.maxAmount
        };
    }

    return {
        valid: true,
        targetUid: uid,
        actorUid: actor,
        source: origin,
        benefitKey: key,
        amount,
        operationId: id,
        isOperatorAlfa: policy.isOperatorAlfa,
        policy: policy.policy,
        normalLimitsBypassed: policy.bypassNormalLimits,
        distributionStatus: 'prepared'
    };
}

module.exports = { prepararDistribuicaoBeneficio };
