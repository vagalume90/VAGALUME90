'use strict';

/**
 * Decide a política de atribuição de um benefício.
 * Não altera saldos, não acede à BD e não concede recompensas.
 *
 * A autoridade pertence ao ator autenticado, nunca ao destinatário.
 */
function avaliarPoliticaBeneficio({
    targetUid,
    actorUid,
    operatorUid,
    source,
    benefitKey,
    catalog
}) {
    const uid = typeof targetUid === 'string' ? targetUid.trim() : '';
    const actor = typeof actorUid === 'string' ? actorUid.trim() : '';
    const operator = typeof operatorUid === 'string' ? operatorUid.trim() : '';
    const origin = typeof source === 'string' ? source.trim() : '';
    const key = typeof benefitKey === 'string' ? benefitKey.trim() : '';

    if (
        !uid ||
        !actor ||
        !key ||
        !['arena', 'operator_admin'].includes(origin) ||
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

    const isOperatorAlfa =
        Boolean(operator) && actor === operator;

    const bypassNormalLimits =
        isOperatorAlfa && origin === 'operator_admin';

    return {
        valid: true,
        benefitKey: key,
        isOperatorAlfa,
        bypassNormalLimits,
        policy: bypassNormalLimits ? 'unlimited' : 'normal'
    };
}

module.exports = { avaliarPoliticaBeneficio };
