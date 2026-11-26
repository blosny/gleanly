/**
 * Gleanly - Rota, Yük Bazlı Yakıt ve Net Emisyon Motoru
 * - OSRM `table` servisi ile NxN gerçek yol mesafe matrisi (fallback: Haversine × kırsal viraj katsayısı)
 * - ≤9 durak için Held-Karp tam çözüm, >9 durak için 2-opt yerel iyileştirme
 * - Yük bazlı dizel tüketim modeli ve taşıma emisyonu düşülmüş net CO2e hesabı
 */

export const FUEL_MODEL_DEFAULTS = {
    // Ağır vasıta boş/dolu yakıt tüketim aralığı (varsayım — EMEP/EEA COPERT aralığı, pilotta ölçülecek)
    emptyLPerKm: 0.28,
    fullLPerKm: 0.42,
    truckCapacityTons: 25,
    // Dizel yakma emisyon faktörü (~2,68 kg CO2 / litre dizel, DEFRA / IPCC)
    dieselKgCo2PerLiter: 2.68,
    // Açıkta yakmanın önlenen CH4 + N2O emisyonu (IPCC 2006 Vol.4 Tablo 2.5-2.6, AR5 GWP100)
    avoidedOpenBurningTonCo2ePerTon: 0.075,
    // Santralde fosil yakıt ikamesi (ayrı raporlanır — fındık zürufu LHV ≈ 15 GJ/t, linyit/kömür ikamesi ~94.6 kg CO2/GJ × %30 çevrim)
    // Kaynak: K1 (4.232 kcal/kg briket; yaş/ham için konservatif 12 GJ/t = ~0.34 t CO2e/t, pilotta doğrulanacak)
    fossilDisplacementTonCo2ePerTon: 0.34,
    // OSRM erişilemezse kırsal yol viraj çarpanı
    fallbackRoadFactor: 1.32
};

/**
 * İki [lat, lon] noktası arasındaki kuş uçuşu mesafe (km)
 */
export function haversineKm(a, b) {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(b[0] - a[0]);
    const dLon = toRad(b[1] - a[1]);
    const lat1 = toRad(a[0]);
    const lat2 = toRad(b[0]);
    const sinLat = Math.sin(dLat / 2);
    const sinLon = Math.sin(dLon / 2);
    const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * OSRM yanıt vermezse kullanılacak simetrik yedek mesafe matrisi (km)
 */
export function buildFallbackMatrix(points, roadFactor = FUEL_MODEL_DEFAULTS.fallbackRoadFactor) {
    const n = points.length;
    const distancesKm = Array.from({ length: n }, () => Array(n).fill(0));
    const durationsMin = Array.from({ length: n }, () => Array(n).fill(0));

    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            const km = haversineKm(points[i], points[j]) * roadFactor;
            distancesKm[i][j] = km;
            distancesKm[j][i] = km;
            // Kırsal ortalama ~38 km/s varsayımı
            const min = (km / 38) * 60;
            durationsMin[i][j] = min;
            durationsMin[j][i] = min;
        }
    }

    return { distancesKm, durationsMin, source: 'haversine-fallback' };
}

/**
 * OSRM `table` servisi ile gerçek yol NxN mesafe (km) ve süre (dk) matrisi çeker.
 * points: Array<[lat, lon]> (index 0: depo, 1..k: köyler, k+1: alıcı santral)
 */
export async function fetchOsrmDistanceMatrix(points, fetchImpl = globalThis.fetch) {
    if (!Array.isArray(points) || points.length < 2) {
        return { distancesKm: [[0]], durationsMin: [[0]], source: 'empty' };
    }

    const coordsStr = points.map(([lat, lon]) => `${lon},${lat}`).join(';');
    const url = `https://router.project-osrm.org/table/v1/driving/${coordsStr}?annotations=distance,duration`;

    try {
        const res = await fetchImpl(url);
        if (res && res.ok) {
            const data = await res.json();
            if (data.code === 'Ok' && Array.isArray(data.distances) && Array.isArray(data.durations)) {
                const distancesKm = data.distances.map((row, i) =>
                    row.map((v, j) => {
                        if (typeof v === 'number' && Number.isFinite(v)) return v / 1000;
                        return i === j ? 0 : haversineKm(points[i], points[j]) * FUEL_MODEL_DEFAULTS.fallbackRoadFactor;
                    })
                );
                const durationsMin = data.durations.map((row, i) =>
                    row.map((v, j) => {
                        if (typeof v === 'number' && Number.isFinite(v)) return v / 60;
                        return i === j ? 0 : (distancesKm[i][j] / 38) * 60;
                    })
                );
                return { distancesKm, durationsMin, source: 'osrm-table' };
            }
        }
    } catch (err) {
        // Yedek matrise düş
    }

    return buildFallbackMatrix(points);
}

/**
 * Verilen durak sırasının toplam mesafesini hesaplar: startIdx -> order... -> endIdx
 */
export function calculateTourDistance(orderIndices, matrix, startIdx, endIdx) {
    if (!orderIndices || orderIndices.length === 0) {
        return matrix[startIdx]?.[endIdx] ?? 0;
    }
    let total = matrix[startIdx][orderIndices[0]];
    for (let i = 0; i < orderIndices.length - 1; i++) {
        total += matrix[orderIndices[i]][orderIndices[i + 1]];
    }
    total += matrix[orderIndices[orderIndices.length - 1]][endIdx];
    return total;
}

/**
 * Held-Karp (Exact DP) — ≤9 durak için sabit başlangıç (startIdx) ve bitiş (endIdx) arasında en kısa yol
 */
function solveHeldKarp(stopIndices, matrix, startIdx, endIdx) {
    const k = stopIndices.length;
    if (k <= 1) return [...stopIndices];

    const size = 1 << k;
    const dp = Array.from({ length: size }, () => new Float64Array(k).fill(Infinity));
    const parent = Array.from({ length: size }, () => new Int32Array(k).fill(-1));

    for (let i = 0; i < k; i++) {
        dp[1 << i][i] = matrix[startIdx][stopIndices[i]];
    }

    for (let mask = 1; mask < size; mask++) {
        for (let last = 0; last < k; last++) {
            if (!(mask & (1 << last))) continue;
            const curCost = dp[mask][last];
            if (!Number.isFinite(curCost)) continue;

            for (let next = 0; next < k; next++) {
                if (mask & (1 << next)) continue;
                const nextMask = mask | (1 << next);
                const cand = curCost + matrix[stopIndices[last]][stopIndices[next]];
                if (cand < dp[nextMask][next]) {
                    dp[nextMask][next] = cand;
                    parent[nextMask][next] = last;
                }
            }
        }
    }

    const fullMask = size - 1;
    let bestLast = 0;
    let bestCost = Infinity;
    for (let last = 0; last < k; last++) {
        const total = dp[fullMask][last] + matrix[stopIndices[last]][endIdx];
        if (total < bestCost) {
            bestCost = total;
            bestLast = last;
        }
    }

    if (!Number.isFinite(bestCost)) {
        return [...stopIndices];
    }

    const path = new Array(k);
    let mask = fullMask;
    let cur = bestLast;
    for (let pos = k - 1; pos >= 0; pos--) {
        path[pos] = stopIndices[cur];
        const prev = parent[mask][cur];
        mask ^= (1 << cur);
        cur = prev;
    }

    return path;
}

/**
 * 2-opt yerel arama (>9 durak için en yakın komşu + 2-opt iyileştirmesi)
 */
function solveTwoOpt(stopIndices, matrix, startIdx, endIdx) {
    // 1. En yakın komşu başlangıç sırası
    const unvisited = [...stopIndices];
    const route = [];
    let cur = startIdx;
    while (unvisited.length > 0) {
        let bestI = 0;
        let bestD = Infinity;
        for (let i = 0; i < unvisited.length; i++) {
            const d = matrix[cur][unvisited[i]];
            if (d < bestD) {
                bestD = d;
                bestI = i;
            }
        }
        cur = unvisited.splice(bestI, 1)[0];
        route.push(cur);
    }

    // 2. 2-opt iyileştirmesi
    let improved = true;
    let bestDist = calculateTourDistance(route, matrix, startIdx, endIdx);
    let iterations = 0;

    while (improved && iterations < 200) {
        improved = false;
        iterations++;
        for (let i = 0; i < route.length - 1; i++) {
            for (let j = i + 1; j < route.length; j++) {
                const candidate = [
                    ...route.slice(0, i),
                    ...route.slice(i, j + 1).reverse(),
                    ...route.slice(j + 1)
                ];
                const candDist = calculateTourDistance(candidate, matrix, startIdx, endIdx);
                if (candDist + 1e-6 < bestDist) {
                    route.splice(0, route.length, ...candidate);
                    bestDist = candDist;
                    improved = true;
                }
            }
        }
    }

    return route;
}

/**
 * Durakları optimize eder.
 * - prioritizeBlocked=true ise yolu kapalı duraklar önce (kendi içinde optimal), sonra açık duraklar (kendi içinde optimal) sıralanır.
 * - ≤9 durak: Held-Karp (tam çözüm), >9 durak: 2-opt.
 */
export function solveOptimalOrder(stopIndices, matrix, startIdx, endIdx, options = {}) {
    const { blockedSet = null, prioritizeBlocked = false } = options;
    if (!stopIndices || stopIndices.length <= 1) return [...(stopIndices || [])];

    const solveSegment = (segment, segStart, segEnd) => {
        if (segment.length <= 1) return [...segment];
        return segment.length <= 9
            ? solveHeldKarp(segment, matrix, segStart, segEnd)
            : solveTwoOpt(segment, matrix, segStart, segEnd);
    };

    if (prioritizeBlocked && blockedSet && blockedSet.size > 0) {
        const blocked = stopIndices.filter(i => blockedSet.has(i));
        const open = stopIndices.filter(i => !blockedSet.has(i));
        if (blocked.length > 0 && open.length > 0) {
            // Önce kapalı yolları optimal gez; bitiş noktası olarak açıkların ilkine yakın olanı değerlendirmek için
            // kapalıları start->end arası sıralayıp, sonra açıkları son kapalı duraktan end'e sırala
            const orderedBlocked = solveSegment(blocked, startIdx, endIdx);
            const lastBlocked = orderedBlocked[orderedBlocked.length - 1];
            const orderedOpen = solveSegment(open, lastBlocked, endIdx);
            return [...orderedBlocked, ...orderedOpen];
        }
    }

    return solveSegment(stopIndices, startIdx, endIdx);
}

/**
 * Yük bazlı yakıt tüketimi (L/km)
 */
export function fuelRateForLoad(loadTons, params = FUEL_MODEL_DEFAULTS) {
    const { emptyLPerKm, fullLPerKm, truckCapacityTons } = { ...FUEL_MODEL_DEFAULTS, ...params };
    const ratio = truckCapacityTons > 0 ? Math.max(0, Math.min(1, loadTons / truckCapacityTons)) : 0;
    return emptyLPerKm + (fullLPerKm - emptyLPerKm) * ratio;
}

/**
 * Bacak bacak yük bazlı yakıt ve taşıma emisyonu hesabı
 */
export function estimateLoadBasedFuel(orderIndices, stopTonsByIdx, matrix, startIdx, endIdx, params = FUEL_MODEL_DEFAULTS) {
    const cfg = { ...FUEL_MODEL_DEFAULTS, ...params };
    const sequence = [startIdx, ...orderIndices, endIdx];
    let currentLoad = 0;
    let totalKm = 0;
    let totalLiters = 0;
    const legs = [];

    for (let i = 0; i < sequence.length - 1; i++) {
        const from = sequence[i];
        const to = sequence[i + 1];
        const km = matrix[from]?.[to] ?? 0;
        const rate = fuelRateForLoad(currentLoad, cfg);
        const liters = km * rate;

        legs.push({ from, to, km, loadTons: currentLoad, rateLPerKm: rate, liters });
        totalKm += km;
        totalLiters += liters;

        // Varış bir duraksa (son hedef değilse) yükü ekle
        if (i + 1 < sequence.length - 1) {
            currentLoad += stopTonsByIdx[to] || 0;
        }
    }

    const totalTons = currentLoad;
    const transportCo2eTons = (totalLiters * cfg.dieselKgCo2PerLiter) / 1000;

    return {
        totalKm,
        totalLiters,
        totalTons,
        kmPerTon: totalTons > 0 ? totalKm / totalTons : 0,
        litersPerTon: totalTons > 0 ? totalLiters / totalTons : 0,
        transportCo2eTons,
        legs
    };
}

/**
 * Taşıma emisyonu düşülmüş net CO2e hesabı (t CO2e) + ayrı satır olarak fosil yakıt ikamesi
 */
export function calculateNetCo2e(
    totalTons,
    transportCo2eTons,
    avoidedPerTon = FUEL_MODEL_DEFAULTS.avoidedOpenBurningTonCo2ePerTon,
    fossilDisplacementPerTon = FUEL_MODEL_DEFAULTS.fossilDisplacementTonCo2ePerTon
) {
    const avoidedOpenBurningTons = totalTons * avoidedPerTon;
    const netCo2eTons = avoidedOpenBurningTons - transportCo2eTons;
    const fossilDisplacementTons = totalTons * fossilDisplacementPerTon;
    return {
        avoidedOpenBurningTons,
        transportEmissionTons: transportCo2eTons,
        netCo2eTons,
        fossilDisplacementTons
    };
}

/**
 * Plansız (bildirim sırası) ve optimize edilmiş sırayı OSRM mesafesi ve yakıtıyla karşılaştırır.
 */
export function compareOrders(baseOrder, optimizedOrder, stopTonsByIdx, matrix, startIdx, endIdx, params = FUEL_MODEL_DEFAULTS) {
    const base = estimateLoadBasedFuel(baseOrder, stopTonsByIdx, matrix, startIdx, endIdx, params);
    const optimized = estimateLoadBasedFuel(optimizedOrder, stopTonsByIdx, matrix, startIdx, endIdx, params);

    const savedKm = base.totalKm - optimized.totalKm;
    const savedPct = base.totalKm > 0 ? (savedKm / base.totalKm) * 100 : 0;
    const savedLiters = base.totalLiters - optimized.totalLiters;
    const savedCo2eTons = base.transportCo2eTons - optimized.transportCo2eTons;

    const netImpact = calculateNetCo2e(
        optimized.totalTons,
        optimized.transportCo2eTons,
        params.avoidedOpenBurningTonCo2ePerTon ?? FUEL_MODEL_DEFAULTS.avoidedOpenBurningTonCo2ePerTon
    );

    return {
        base,
        optimized,
        diff: {
            savedKm,
            savedPct,
            savedLiters,
            savedCo2eTons
        },
        netImpact
    };
}
