/**
 * Gleanly - Gerçek Yol Takip Motoru & Leaflet Harita Modülü
 * OSRM `table` NxN mesafe matrisi + Held-Karp/2-opt sıralama + yük bazlı yakıt & net CO2e
 */

import { CONFIG } from './data.js?v=4';
import {
    FUEL_MODEL_DEFAULTS,
    fetchOsrmDistanceMatrix,
    solveOptimalOrder,
    compareOrders,
    calculateTourDistance
} from './route-metrics.js?v=4';

let mapInstance = null;
let markersLayer = null;
let routePolyline = null;
let routeShadowPolyline = null;
let markerMap = {};
let allReportsCache = [];
let renderRequestId = 0;
let prioritizeBlockedMode = false;

let activeContext = {
    depotCoords: CONFIG.unyeCenter,
    depotName: 'Ünye Ziraat Odası (Filo Çıkış)',
    zoom: CONFIG.defaultZoom,
    buyer: CONFIG.buyerFacility,
    kgPerUnit: CONFIG.kgPerSack,
    unitLabel: 'çuval',
    co2OffsetPerTon: CONFIG.co2OffsetPerTon
};

function escapeHtml(s) {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function fmtSigned(val, decimals = 1, suffix = '') {
    const clean = Math.abs(val) < 0.05 ? 0 : val;
    if (clean === 0) return `0.${'0'.repeat(decimals)}${suffix}`;
    const sign = clean > 0 ? '-' : '+';
    return `${sign}${Math.abs(clean).toFixed(decimals)}${suffix}`;
}

export function invalidateMapSize() {
    if (mapInstance) {
        setTimeout(() => mapInstance.invalidateSize(), 60);
    }
}

export function setMapContext(ctx = {}) {
    activeContext = { ...activeContext, ...ctx };
    if (mapInstance && activeContext.depotCoords) {
        mapInstance.setView(activeContext.depotCoords, activeContext.zoom || 11, { animate: true });
    }
}

export function initMap(containerId, reports, ctx = null) {
    if (ctx) activeContext = { ...activeContext, ...ctx };
    if (mapInstance) {
        mapInstance.remove();
    }

    mapInstance = L.map(containerId, {
        center: activeContext.depotCoords,
        zoom: activeContext.zoom || 11,
        zoomControl: true
    });

    const darkLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        className: 'dark-osm-tiles',
        maxZoom: 19
    });

    const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19
    });

    const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 18
    });

    darkLayer.addTo(mapInstance);

    L.control.layers({
        "Obsidian Dark (B2B)": darkLayer,
        "Sokak & Köy Yolları": streetLayer,
        "Uydu & Bahçeler": satelliteLayer
    }, null, { position: 'topright' }).addTo(mapInstance);

    markersLayer = L.layerGroup().addTo(mapInstance);

    const recenterBtn = document.getElementById('btn-recenter-map');
    if (recenterBtn) {
        recenterBtn.onclick = () => {
            mapInstance.setView(activeContext.depotCoords, activeContext.zoom || 11, { animate: true });
        };
    }

    // Opsiyonel: "Önce kapalı yollar" öncelik anahtarı
    const prioToggle = document.getElementById('toggle-priority-blocked');
    if (prioToggle) {
        prioToggle.checked = prioritizeBlockedMode;
        prioToggle.onchange = () => {
            prioritizeBlockedMode = prioToggle.checked;
            renderReports(allReportsCache, { isFiltered: false });
        };
    }

    // Event delegation for route timeline clicks (XSS-safe)
    const timelineEl = document.getElementById('route-timeline-list');
    if (timelineEl) {
        timelineEl.addEventListener('click', (e) => {
            const step = e.target.closest('.timeline-step[data-village]');
            if (step) {
                const v = step.getAttribute('data-village');
                if (v) window.panToVillage(v);
            }
        });
    }

    setupFilterChips(reports);
    renderReports(reports, { isFiltered: false });

    return mapInstance;
}

function stopPopupHtml(item, stopNum, etaMin) {
    const kgPerUnit = activeContext.kgPerUnit || 45;
    const unitLabel = escapeHtml(activeContext.unitLabel || 'çuval');
    const eta = etaMin === null
        ? 'Sürüş süresi rota yüklenince hesaplanır'
        : `Depodan sürüş süresi: <strong>~${etaMin} dk</strong> <small>(OSRM, yükleme hariç)</small>`;
    return `
        <div class="map-popup-card">
            <div class="popup-header">
                <span class="stop-badge">Durak #${stopNum}</span>
                <h4>${escapeHtml(item.village)}</h4>
            </div>
            <p><b>Üretici:</b> ${escapeHtml(item.farmer)}</p>
            <p><b>Atık Miktarı:</b> <span class="badge-sacks">${item.sacks} ${unitLabel} (~${Math.round(item.sacks * kgPerUnit)} kg)</span></p>
            <p><b>Durum:</b> ${escapeHtml(item.status)}</p>
            ${item.roadBlocked ? '<p class="tag-road-blocked">Tek Şerit Köy Yolu Tıkalı</p>' : ''}
            <div class="popup-eta">${eta}</div>
        </div>
    `;
}

export async function renderReports(reports, options = {}) {
    const { isFiltered = false } = options;
    if (!markersLayer) return;

    const myReqId = ++renderRequestId;
    markersLayer.clearLayers();
    markerMap = {};

    const depotCoords = activeContext.depotCoords;
    const plant = activeContext.buyer;
    const kgPerUnit = activeContext.kgPerUnit || 45;

    // 1. Filo Çıkış / Depo İkonu
    const hqIcon = L.divIcon({
        className: 'custom-hq-marker',
        html: `
            <div class="marker-hq-badge">
                <span class="hq-icon">
                    <svg class="icon-svg sm" viewBox="0 0 24 24"><path d="M3 21h18"></path><path d="M5 21V7l8-4v18"></path><path d="M19 21V11l-6-4"></path><path d="M9 9h1"></path><path d="M9 13h1"></path><path d="M9 17h1"></path></svg>
                </span>
                <span class="hq-title">${escapeHtml(activeContext.depotName)}</span>
            </div>
        `,
        iconSize: [230, 48],
        iconAnchor: [115, 48]
    });

    L.marker(depotCoords, { icon: hqIcon })
        .bindPopup(`<b>Başlangıç: ${escapeHtml(activeContext.depotName)}</b><br/>Toplama aracı buradan hareket eder.`)
        .addTo(markersLayer);

    // 2. Hedef Alıcı / Tesis İkonu
    const isCompost = plant.type === 'compost';
    const accentHex = isCompost ? '#167A45' : '#C9935E';
    const textHex = isCompost ? '#167A45' : '#96622B';
    const besIcon = L.divIcon({
        className: 'custom-bes-marker',
        html: `
            <div class="marker-hq-badge" style="background:#FCFDFC; border-color:${accentHex}; box-shadow:0 0 16px rgba(201, 147, 94, 0.4);">
                <span class="hq-icon" style="background:${accentHex}; color:#FFFFFF;">
                    <svg class="icon-svg sm" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
                </span>
                <span class="hq-title" style="color:${textHex};">${escapeHtml(plant.name)}</span>
            </div>
        `,
        iconSize: [260, 48],
        iconAnchor: [130, 48]
    });

    L.marker(plant.coords, { icon: besIcon })
        .bindPopup(`
            <div class="map-popup-card">
                <div class="popup-header">
                    <span class="stop-badge" style="background:rgba(201, 147, 94, 0.2); color:${textHex}; border-color:${accentHex};">Hedef Teslim Noktası</span>
                    <h4>${escapeHtml(plant.name)}</h4>
                </div>
                <p><b>Konum:</b> ${escapeHtml(plant.location)}</p>
                <p><b>Kapasite / Tür:</b> ${escapeHtml(plant.capacity)}</p>
                <p><b>Alım bilgisi:</b> ${escapeHtml(plant.note || `${plant.pricePerTonTL} TL/ton, maks. %${plant.maxMoisturePct} nem`)}</p>
                <p><a href="kaynakca.html#d-fiyat" target="_blank" rel="noopener noreferrer">Doğrulama durumu ↗</a></p>
            </div>
        `)
        .addTo(markersLayer);

    if (!reports || reports.length === 0) {
        if (routePolyline) mapInstance.removeLayer(routePolyline);
        if (routeShadowPolyline) mapInstance.removeLayer(routeShadowPolyline);
        updateRouteTimeline([]);
        return;
    }

    // 3. OSRM `table` NxN mesafe matrisi ile gerçek yol tabanlı sıralama (Held-Karp / 2-opt)
    const points = [
        depotCoords,
        ...reports.map(r => [r.lat, r.lon]),
        plant.coords
    ];
    const startIdx = 0;
    const endIdx = points.length - 1;
    const baseIndices = reports.map((_, i) => i + 1);
    const blockedSet = new Set(reports.map((r, i) => (r.roadBlocked ? i + 1 : null)).filter(Boolean));
    const stopTonsByIdx = {};
    reports.forEach((r, i) => {
        stopTonsByIdx[i + 1] = (r.sacks * kgPerUnit) / 1000;
    });

    const matrixData = await fetchOsrmDistanceMatrix(points);
    if (myReqId !== renderRequestId) return; // Eski asenkron yanıtı yoksay

    const optimizedIndices = solveOptimalOrder(baseIndices, matrixData.distancesKm, startIdx, endIdx, {
        blockedSet,
        prioritizeBlocked: prioritizeBlockedMode
    });

    const comparison = compareOrders(
        baseIndices,
        optimizedIndices,
        stopTonsByIdx,
        matrixData.distancesKm,
        startIdx,
        endIdx,
        {
            ...FUEL_MODEL_DEFAULTS,
            avoidedOpenBurningTonCo2ePerTon: activeContext.co2OffsetPerTon
        }
    );

    const fallbackDurationMin = Math.round(
        calculateTourDistance(optimizedIndices, matrixData.durationsMin, startIdx, endIdx)
    );
    const orderedStops = optimizedIndices.map(idx => reports[idx - 1]);

    // 4. Durak pinlerini ekle
    const stopMarkers = [];
    orderedStops.forEach((item, index) => {
        const stopNum = index + 1;
        const isCritical = item.urgency === 'critical';
        const colorClass = isCritical ? 'urgency-critical' : (item.urgency === 'high' ? 'urgency-high' : 'urgency-medium');

        const markerIcon = L.divIcon({
            className: `custom-waste-marker ${colorClass}`,
            html: `
                <div class="waste-pin-styled">
                    <span class="pulse-ring"></span>
                    <span class="stop-number">#${stopNum}</span>
                    <span class="pin-sacks">${item.sacks}</span>
                </div>
            `,
            iconSize: [44, 44],
            iconAnchor: [22, 22]
        });

        const marker = L.marker([item.lat, item.lon], { icon: markerIcon })
            .bindPopup(stopPopupHtml(item, stopNum, null))
            .addTo(markersLayer);

        markerMap[item.village] = marker;
        stopMarkers.push({ marker, item, stopNum });
    });

    // 5. Gerçek yol çizgisini OSRM route/v1/driving ile çiz
    await drawRealRoadRoute(orderedStops, stopMarkers, comparison, matrixData.source, fallbackDurationMin, isFiltered, myReqId);
    if (myReqId !== renderRequestId) return;
    updateRouteTimeline(orderedStops);
}

window.panToVillage = function (village) {
    const marker = markerMap[village];
    if (marker && mapInstance) {
        mapInstance.flyTo(marker.getLatLng(), 14, { duration: 0.8 });
        marker.openPopup();
    }
};

function renderRouteComparisonCard(comparison, matrixSource) {
    const routeInfoElem = document.getElementById('ai-route-info');
    if (!routeInfoElem || !comparison) return;

    const { base, optimized, diff, netImpact } = comparison;
    const kmDiffText = fmtSigned(diff.savedKm, 1, ' km');
    const pctDiffText = fmtSigned(diff.savedPct, 1, '%');
    const fuelDiffText = fmtSigned(diff.savedLiters, 1, ' L dizel');
    const srcLabel = matrixSource === 'osrm-table' ? 'OSRM table (gerçek yol)' : 'Yedek mesafe matrisi';
    const modeNote = prioritizeBlockedMode
        ? ' • Kapalı yol önceliği açık (mesafe yerine aciliyet önce)'
        : ' • En kısa OSRM yol sırası (Held-Karp / 2-opt)';

    routeInfoElem.innerHTML = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <div style="background:rgba(15,46,36,0.05); padding:8px 10px; border-radius:8px;">
                <div style="font-size:0.68rem; color:#5B6B61; font-weight:700; text-transform:uppercase;">Plansız (Bildirim Sırası)</div>
                <div style="font-size:0.92rem; font-weight:800; color:#0F2E24;">${base.totalKm.toFixed(1)} km</div>
                <div style="font-size:0.72rem; color:#3D5247;">~${base.totalLiters.toFixed(1)} L dizel</div>
            </div>
            <div style="background:rgba(22,122,69,0.10); border:1px solid rgba(22,122,69,0.25); padding:8px 10px; border-radius:8px;">
                <div style="font-size:0.68rem; color:#167A45; font-weight:700; text-transform:uppercase;">Optimize Sıra</div>
                <div style="font-size:0.92rem; font-weight:800; color:#167A45;">${optimized.totalKm.toFixed(1)} km</div>
                <div style="font-size:0.72rem; color:#167A45;">~${optimized.totalLiters.toFixed(1)} L · ${optimized.litersPerTon.toFixed(1)} L/t</div>
            </div>
        </div>
        <div style="background:rgba(201,147,94,0.12); padding:8px 10px; border-radius:8px; margin-bottom:8px; font-size:0.76rem; color:#0F2E24;">
            <strong>Sıralama Farkı:</strong> ${kmDiffText} (${pctDiffText}) · ${fuelDiffText}
        </div>
        <div style="font-size:0.74rem; color:#2F463B; line-height:1.5; border-top:1px solid rgba(15,46,36,0.08); padding-top:6px;">
            <strong>Net Etki (Taşıma Düşülmüş):</strong>
            Önlenen <strong>${netImpact.avoidedOpenBurningTons.toFixed(2)} t</strong> − Taşıma <strong>${netImpact.transportEmissionTons.toFixed(2)} t</strong> =
            <strong style="color:${netImpact.netCo2eTons >= 0 ? '#167A45' : '#B91C1C'};">${netImpact.netCo2eTons.toFixed(2)} t CO₂e</strong><br/>
            <span style="color:#0369A1;"><strong>Fosil Yakıt İkamesi (Ayrı Satır):</strong> ~${netImpact.fossilDisplacementTons.toFixed(2)} t CO₂e <small>(santral kömür/linyit ikamesi tahmini)</small></span><br/>
            <span style="font-size:0.68rem; color:#6B7A73;">Model tahmini (pilotta ölçülecek) · ${srcLabel}${modeNote}</span>
        </div>
    `;
}

async function drawRealRoadRoute(orderedStops, stopMarkers = [], comparison = null, matrixSource = 'osrm-table', fallbackDurationMin = 0, isFiltered = false, reqId = 0) {
    if (routePolyline) mapInstance.removeLayer(routePolyline);
    if (routeShadowPolyline) mapInstance.removeLayer(routeShadowPolyline);
    if (orderedStops.length === 0) return;

    const depot = activeContext.depotCoords;
    const plant = activeContext.buyer;
    const kgPerUnit = activeContext.kgPerUnit || 45;

    renderRouteComparisonCard(comparison, matrixSource);

    if (comparison) {
        if (!isFiltered) {
            const co2El = document.getElementById('metric-co2');
            if (co2El) co2El.innerText = `${comparison.netImpact.netCo2eTons.toFixed(2)} t Net CO₂e`;
        }
        const elemDist = document.getElementById('telemetry-distance');
        const elemCycle = document.getElementById('telemetry-cycle-time');
        const elemFuel = document.getElementById('telemetry-diesel');
        const elemTruck = document.getElementById('telemetry-truck-load');
        if (elemDist) elemDist.innerText = `${comparison.optimized.totalKm.toFixed(1)} km`;
        if (elemCycle && fallbackDurationMin > 0) elemCycle.innerText = `${fallbackDurationMin} Dakika`;
        if (elemFuel) elemFuel.innerText = `~${comparison.optimized.totalLiters.toFixed(1)} L (yük bazlı)`;
        if (elemTruck) {
            const totalTons = orderedStops.reduce((a, c) => a + c.sacks * (kgPerUnit / 1000), 0);
            const pct = Math.min(100, Math.round((totalTons / FUEL_MODEL_DEFAULTS.truckCapacityTons) * 100));
            elemTruck.innerText = `${totalTons.toFixed(1)} Ton / 25t Tır (%${pct})`;
        }
    }

    const waypoints = [
        `${depot[1]},${depot[0]}`,
        ...orderedStops.map(s => `${s.lon},${s.lat}`),
        `${plant.coords[1]},${plant.coords[0]}`
    ];
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${waypoints.join(';')}?overview=full&geometries=geojson`;

    try {
        const response = await fetch(osrmUrl);
        if (reqId !== renderRequestId) return;
        if (response.ok) {
            const data = await response.json();
            if (reqId !== renderRequestId) return;
            if (data.routes && data.routes.length > 0) {
                const route = data.routes[0];
                const latLngs = route.geometry.coordinates.map(c => [c[1], c[0]]);

                routeShadowPolyline = L.polyline(latLngs, {
                    color: '#062B1F',
                    weight: 8,
                    opacity: 0.55
                }).addTo(mapInstance);

                routePolyline = L.polyline(latLngs, {
                    color: '#1E9E5A',
                    weight: 5,
                    opacity: 0.95,
                    dashArray: '1, 10',
                    lineJoin: 'round'
                }).addTo(mapInstance);

                const durationMin = Math.round(route.duration / 60);
                let elapsedSec = 0;
                stopMarkers.forEach(({ marker, item, stopNum }, idx) => {
                    const leg = route.legs && route.legs[idx];
                    if (!leg) return;
                    elapsedSec += leg.duration;
                    marker.setPopupContent(stopPopupHtml(item, stopNum, Math.round(elapsedSec / 60)));
                });

                const elemCycle = document.getElementById('telemetry-cycle-time');
                if (elemCycle) elemCycle.innerText = `${durationMin} Dakika`;
                return;
            }
        }
    } catch (e) {
        console.warn("OSRM servisi yanıt vermedi, sıralı yedek çizgi kullanılıyor:", e);
    }

    if (reqId !== renderRequestId) return;
    const fallbackPoints = [
        depot,
        ...orderedStops.map(s => [s.lat, s.lon]),
        plant.coords
    ];
    routePolyline = L.polyline(fallbackPoints, {
        color: '#1E9E5A',
        weight: 4,
        opacity: 0.85,
        dashArray: '8, 8'
    }).addTo(mapInstance);
}

function updateRouteTimeline(orderedStops) {
    const timelineContainer = document.getElementById('route-timeline-list');
    if (!timelineContainer) return;

    const kgPerUnit = activeContext.kgPerUnit || 45;
    const unitLabel = escapeHtml(activeContext.unitLabel || 'çuval');

    let html = '';
    orderedStops.forEach((stop, idx) => {
        const isBlocked = !!stop.roadBlocked;
        const roadBadge = isBlocked
            ? `<span class="badge-road-blocked">Tek Şerit Tıkalı (Acil)</span>`
            : `<span class="badge-road-open">Yol Açık (Harman Önü)</span>`;
        const safeVillage = escapeHtml(stop.village);
        const safeFarmer = escapeHtml(stop.farmer || 'Üretici');

        html += `
            <div class="timeline-step ${isBlocked ? 'step-urgent' : ''}" data-village="${safeVillage}" style="cursor:pointer;" title="Haritada ${safeVillage} noktasına odaklan">
                <span class="step-circle ${isBlocked ? 'circle-urgent' : ''}">#${idx + 1}</span>
                <div class="step-details">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                        <span class="step-village">${safeVillage}</span>
                        <span style="font-size:0.72rem; color:#5B6B61;">${safeFarmer}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:3px; gap:6px;">
                        <span class="step-sacks">${stop.sacks} ${unitLabel} <small style="color:#6B7A73;">(~${((stop.sacks * kgPerUnit) / 1000).toFixed(1)}t)</small></span>
                        ${roadBadge}
                    </div>
                </div>
            </div>
        `;
    });
    timelineContainer.innerHTML = html;
}

export function setupFilterChips(reports) {
    allReportsCache = [...reports];
    updateFilterCounts(allReportsCache);

    const filterRow = document.querySelector('.sidebar-filter-row');
    if (!filterRow) return;

    const chips = filterRow.querySelectorAll('.filter-chip');
    chips.forEach(chip => {
        chip.onclick = () => {
            chips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');

            const filterType = chip.getAttribute('data-filter') || 'all';
            let filtered = [...allReportsCache];
            if (filterType === 'blocked') {
                filtered = allReportsCache.filter(r => r.roadBlocked);
            } else if (filterType === 'open') {
                filtered = allReportsCache.filter(r => !r.roadBlocked);
            }
            renderReports(filtered, { isFiltered: filterType !== 'all' });
        };
    });
}

export function updateFilterCounts(reports) {
    allReportsCache = [...reports];
    const filterRow = document.querySelector('.sidebar-filter-row');
    if (!filterRow) return;

    const allCount = reports.length;
    const blockedCount = reports.filter(r => r.roadBlocked).length;
    const openCount = reports.filter(r => !r.roadBlocked).length;

    const chips = filterRow.querySelectorAll('.filter-chip');
    if (chips.length >= 3) {
        chips[0].setAttribute('data-filter', 'all');
        chips[0].textContent = `Tümü (${allCount})`;
        chips[1].setAttribute('data-filter', 'blocked');
        chips[1].textContent = `Tek Şerit Kapalı (${blockedCount})`;
        chips[2].setAttribute('data-filter', 'open');
        chips[2].textContent = `Açık (${openCount})`;

        chips.forEach((c, idx) => c.classList.toggle('active', idx === 0));
    }
}
