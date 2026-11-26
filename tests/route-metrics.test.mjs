import test from 'node:test';
import assert from 'node:assert/strict';
import {
    FUEL_MODEL_DEFAULTS,
    haversineKm,
    buildFallbackMatrix,
    calculateTourDistance,
    solveOptimalOrder,
    fuelRateForLoad,
    estimateLoadBasedFuel,
    calculateNetCo2e,
    compareOrders
} from '../src/js/route-metrics.js';

test('haversineKm symmetry and zero self-distance', () => {
    const unye = [41.1328, 37.2844];
    const carsamba = [41.1980, 36.7260];
    assert.equal(haversineKm(unye, unye), 0);
    const d1 = haversineKm(unye, carsamba);
    const d2 = haversineKm(carsamba, unye);
    assert.ok(Math.abs(d1 - d2) < 1e-9);
    assert.ok(d1 > 40 && d1 < 55, `Expected ~47 km straight-line, got ${d1}`);
});

test('buildFallbackMatrix is symmetric with zero diagonal', () => {
    const pts = [
        [41.1328, 37.2844],
        [41.0920, 37.2650],
        [41.1980, 36.7260]
    ];
    const { distancesKm, source } = buildFallbackMatrix(pts);
    assert.equal(source, 'haversine-fallback');
    for (let i = 0; i < pts.length; i++) {
        assert.equal(distancesKm[i][i], 0);
        for (let j = 0; j < pts.length; j++) {
            assert.ok(Math.abs(distancesKm[i][j] - distancesKm[j][i]) < 1e-9);
        }
    }
});

test('solveOptimalOrder handles single stop cleanly', () => {
    const matrix = [
        [0, 10, 50],
        [10, 0, 45],
        [50, 45, 0]
    ];
    const res = solveOptimalOrder([1], matrix, 0, 2);
    assert.deepEqual(res, [1]);
});

test('Held-Karp finds exact global optimum on known 4-stop asymmetric-like example', () => {
    // 0: depot, 1..4: stops, 5: plant
    // Optimal path: 0 -> 2 -> 1 -> 4 -> 3 -> 5 (cost 5 + 5 + 5 + 5 + 5 = 25)
    // Base order [1, 2, 3, 4] is much longer
    const M = [
        [0, 30, 5, 40, 35, 90],
        [30, 0, 5, 30, 5, 40],
        [5, 5, 0, 35, 30, 60],
        [40, 30, 35, 0, 5, 5],
        [35, 5, 30, 5, 0, 30],
        [90, 40, 60, 5, 30, 0]
    ];
    const opt = solveOptimalOrder([1, 2, 3, 4], M, 0, 5);
    assert.deepEqual(opt, [2, 1, 4, 3]);
    assert.equal(calculateTourDistance(opt, M, 0, 5), 25);
});

test('2-opt improves or matches base order for >9 stops', () => {
    // 12 stops arranged on a line along x = 1..12, depot at 0, plant at 13
    const n = 14;
    const M = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (_, j) => Math.abs(i - j) * 5)
    );
    const scrambled = [10, 2, 8, 1, 12, 4, 7, 3, 11, 5, 9, 6];
    const baseDist = calculateTourDistance(scrambled, M, 0, 13);
    const opt = solveOptimalOrder(scrambled, M, 0, 13);
    const optDist = calculateTourDistance(opt, M, 0, 13);

    assert.equal(opt.length, 12);
    assert.ok(optDist < baseDist, `Expected 2-opt (${optDist}) < base (${baseDist})`);
    assert.equal(optDist, 65, 'Optimal linear tour 0->1..12->13 should be 13*5 = 65 km');
});

test('fuelRateForLoad scales linearly between empty and full', () => {
    assert.equal(fuelRateForLoad(0), FUEL_MODEL_DEFAULTS.emptyLPerKm);
    assert.equal(fuelRateForLoad(25), FUEL_MODEL_DEFAULTS.fullLPerKm);
    const half = fuelRateForLoad(12.5);
    const expectedHalf = (FUEL_MODEL_DEFAULTS.emptyLPerKm + FUEL_MODEL_DEFAULTS.fullLPerKm) / 2;
    assert.ok(Math.abs(half - expectedHalf) < 1e-9);
});

test('compareOrders computes distance savings, load-based fuel, and net CO2e accurately', () => {
    const M = [
        [0, 30, 5, 40, 35, 90],
        [30, 0, 5, 30, 5, 40],
        [5, 5, 0, 35, 30, 60],
        [40, 30, 35, 0, 5, 5],
        [35, 5, 30, 5, 0, 30],
        [90, 40, 60, 5, 30, 0]
    ];
    const tons = { 1: 2.5, 2: 2.5, 3: 2.5, 4: 2.5 }; // total 10 tons
    const cmp = compareOrders([1, 2, 3, 4], [2, 1, 4, 3], tons, M, 0, 5);

    assert.ok(cmp.diff.savedKm > 0);
    assert.ok(cmp.diff.savedPct > 50);
    assert.ok(cmp.diff.savedLiters > 0);
    assert.equal(cmp.optimized.totalTons, 10);
    // Avoided open burning = 10 * 0.075 = 0.75 t CO2e; net = 0.75 - transportCo2eTons
    const expectedNet = 0.75 - cmp.optimized.transportCo2eTons;
    assert.ok(Math.abs(cmp.netImpact.netCo2eTons - expectedNet) < 1e-9);
});

test('calculateNetCo2e subtracts transport emissions from avoided open-burning emissions', () => {
    const res = calculateNetCo2e(10, 0.15, 0.075, 0.34);
    assert.ok(Math.abs(res.avoidedOpenBurningTons - 0.75) < 1e-9);
    assert.equal(res.transportEmissionTons, 0.15);
    assert.ok(Math.abs(res.netCo2eTons - 0.60) < 1e-9);
    assert.ok(Math.abs(res.fossilDisplacementTons - 3.4) < 1e-9);

    // Very small load on a long haul can yield negative net CO2e
    const neg = calculateNetCo2e(1, 0.25, 0.075);
    assert.ok(neg.netCo2eTons < 0);
});

test('solveOptimalOrder handles unreachable Infinity cells safely without undefined stops', () => {
    const M = [
        [0, Infinity, 10, 50],
        [Infinity, 0, Infinity, Infinity],
        [10, Infinity, 0, 20],
        [50, Infinity, 20, 0]
    ];
    const res = solveOptimalOrder([1, 2], M, 0, 3);
    assert.equal(res.length, 2);
    assert.ok(res.includes(1) && res.includes(2));
});

test('solveOptimalOrder respects prioritizeBlocked when enabled', () => {
    const M = [
        [0, 5, 10, 50],
        [5, 0, 8, 40],
        [10, 8, 0, 30],
        [50, 40, 30, 0]
    ];
    const res = solveOptimalOrder([1, 2], M, 0, 3, {
        blockedSet: new Set([2]),
        prioritizeBlocked: true
    });
    assert.deepEqual(res, [2, 1]);
});
