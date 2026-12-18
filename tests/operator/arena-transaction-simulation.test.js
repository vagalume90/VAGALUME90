'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

function clonarEstado(estado) {
    return {
        users: new Map(
            [...estado.users].map(([id, user]) => [id, structuredClone(user)])
        ),
        submissions: new Map(
            [...estado.submissions].map(([id, item]) => [id, structuredClone(item)])
        ),
        audit: structuredClone(estado.audit)
    };
}

class ArenaSimulation {
    constructor() {
        this.state = {
            users: new Map([
                ['aluno-01', { xp: 0 }]
            ]),
            submissions: new Map(),
            audit: []
        };

        this.queue = Promise.resolve();
    }

    submit({
        userId,
        submissionId,
        reward,
        failAfterReward = false
    }) {
        const execute = async () => {
            const snapshot = clonarEstado(this.state);

            try {
                const key = `${userId}:${submissionId}`;
                const previous = this.state.submissions.get(key);

                if (previous) {
                    return {
                        status: 'duplicate',
                        reward: 0
                    };
                }

                const user = this.state.users.get(userId);

                if (!user) {
                    throw new Error('Utilizador inexistente');
                }

                user.xp += reward;

                if (failAfterReward) {
                    throw new Error('Falha simulada após recompensa');
                }

                this.state.submissions.set(key, {
                    userId,
                    submissionId,
                    reward
                });

                this.state.audit.push({
                    userId,
                    submissionId,
                    action: 'arena.reward'
                });

                return {
                    status: 'applied',
                    reward
                };
            } catch (error) {
                this.state = snapshot;
                throw error;
            }
        };

        const task = this.queue.then(execute, execute);

        this.queue = task.then(
            () => undefined,
            () => undefined
        );

        return task;
    }
}

test('duas submissões simultâneas não duplicam a recompensa', async () => {
    const arena = new ArenaSimulation();

    const results = await Promise.all([
        arena.submit({
            userId: 'aluno-01',
            submissionId: 'tentativa-123',
            reward: 400
        }),
        arena.submit({
            userId: 'aluno-01',
            submissionId: 'tentativa-123',
            reward: 400
        })
    ]);

    assert.equal(
        results.filter(result => result.status === 'applied').length,
        1
    );

    assert.equal(
        results.filter(result => result.status === 'duplicate').length,
        1
    );

    assert.equal(arena.state.users.get('aluno-01').xp, 400);
    assert.equal(arena.state.submissions.size, 1);
    assert.equal(arena.state.audit.length, 1);
});

test('uma falha reverte todos os efeitos simulados', async () => {
    const arena = new ArenaSimulation();

    await assert.rejects(
        arena.submit({
            userId: 'aluno-01',
            submissionId: 'tentativa-falha',
            reward: 400,
            failAfterReward: true
        }),
        /Falha simulada após recompensa/
    );

    assert.equal(arena.state.users.get('aluno-01').xp, 0);
    assert.equal(arena.state.submissions.size, 0);
    assert.equal(arena.state.audit.length, 0);
});

test('tentativas diferentes podem receber recompensas independentes', async () => {
    const arena = new ArenaSimulation();

    await Promise.all([
        arena.submit({
            userId: 'aluno-01',
            submissionId: 'tentativa-001',
            reward: 400
        }),
        arena.submit({
            userId: 'aluno-01',
            submissionId: 'tentativa-002',
            reward: 400
        })
    ]);

    assert.equal(arena.state.users.get('aluno-01').xp, 800);
    assert.equal(arena.state.submissions.size, 2);
    assert.equal(arena.state.audit.length, 2);
});
