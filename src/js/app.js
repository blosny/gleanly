/**
 * Gleanly - Ana Uygulama Kontrolörü (Master Orchestrator)
 * Çoklu atık profili, çoklu alıcı yönlendirmesi, OSRM rota/yakıt motoru,
 * 14 günlük tonaj/nem tahmini ve serbest metin YZ çiftçi asistanı.
 */

import { WASTE_PROFILES, recommendBuyer } from './data.js?v=4';
import { fetchUnyeWeather } from './weather.js?v=4';
import { fetch14DayForecast } from './forecast.js?v=4';
import { initMap, setMapContext, renderReports, updateFilterCounts, invalidateMapSize } from './map.js?v=5';
import { initChatSimulator, updateChatWeather, updateChatProfile, sendWeighbridgeReceipt } from './chat.js?v=5';
import { initModal } from './modal.js?v=2';
import { initLanguage } from './lang.js?v=5';

const STORAGE_REPORTS_KEY = 'gleanly_reports_by_profile_v1';

function loadSavedReports(profileKey) {
    try {
        const all = JSON.parse(localStorage.getItem(STORAGE_REPORTS_KEY) || '{}');
        if (Array.isArray(all[profileKey]) && all[profileKey].length > 0) {
            return all[profileKey];
        }
    } catch (e) {}
    return WASTE_PROFILES[profileKey].reports.map(r => ({ ...r }));
}

function saveReports(profileKey, list) {
    try {
        const all = JSON.parse(localStorage.getItem(STORAGE_REPORTS_KEY) || '{}');
        all[profileKey] = list;
        localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(all));
    } catch (e) {}
}

let activeProfileKey = 'hazelnut_husk';
let activeProfile = WASTE_PROFILES[activeProfileKey];
let activeBuyer = activeProfile.buyers[0];
let reports = loadSavedReports(activeProfileKey);
let currentWeatherData = null;

function escapeHtml(s) {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function buildMapContext() {
    return {
        depotCoords: activeProfile.depot.coords,
        depotName: activeProfile.depot.name,
        zoom: activeProfile.depot.zoom,
        buyer: activeBuyer,
        kgPerUnit: activeProfile.kgPerUnit,
        unitLabel: activeProfile.unitLabel,
        co2OffsetPerTon: activeProfile.co2OffsetPerTon
    };
}

document.addEventListener('DOMContentLoaded', async () => {
    initLanguage();
    setupProfileAndBuyerControls();
    initMap('map', reports, buildMapContext());

    setupTabNavigation();
    const urlParams = new URLSearchParams(window.location.search);
    const initialTab = urlParams.get('tab');
    if (initialTab === 'farmer') {
        window.switchRole('farmer');
    } else if (initialTab === 'disease') {
        const tabDisease = document.getElementById('tab-btn-disease');
        if (tabDisease) tabDisease.click();
    }

    updateMetrics();
    updateBuyerSummaryCard();
    renderReportList();
    initChatSimulator(currentWeatherData, handleNewReport, activeProfile, activeBuyer);
    initModal({ suppressAutoOpen: Boolean(initialTab) });

    const [lat, lon] = activeProfile.depot.coords;
    await Promise.all([loadWeather(lat, lon), load14DayForecast()]);
});

function setupProfileAndBuyerControls() {
    const profileSel = document.getElementById('waste-profile-select');
    const buyerSel = document.getElementById('buyer-facility-select');

    if (profileSel) {
        profileSel.innerHTML = Object.values(WASTE_PROFILES)
            .map(p => `<option value="${p.id}" ${p.id === activeProfileKey ? 'selected' : ''}>${p.name} — ${p.region} [${p.status}]</option>`)
            .join('');

        profileSel.addEventListener('change', async () => {
            activeProfileKey = profileSel.value;
            activeProfile = WASTE_PROFILES[activeProfileKey] || WASTE_PROFILES.hazelnut_husk;
            activeBuyer = activeProfile.buyers[0];
            reports = loadSavedReports(activeProfileKey);

            populateBuyerSelect();
            updateChatProfile(activeProfile, activeBuyer);
            setMapContext(buildMapContext());
            updateFilterCounts(reports);
            updateMetrics();
            updateBuyerSummaryCard();
            renderReportList();
            renderReports(reports, { isFiltered: false });

            const [lat, lon] = activeProfile.depot.coords;
            await Promise.all([loadWeather(lat, lon), load14DayForecast()]);
        });
    }

    populateBuyerSelect();

    if (buyerSel) {
        buyerSel.addEventListener('change', () => {
            const found = activeProfile.buyers.find(b => b.id === buyerSel.value);
            if (found) {
                activeBuyer = found;
                updateChatProfile(activeProfile, activeBuyer);
                setMapContext(buildMapContext());
                updateFilterCounts(reports);
                updateMetrics();
                updateBuyerSummaryCard();
                renderReports(reports, { isFiltered: false });
            }
        });
    }
}

function populateBuyerSelect() {
    const buyerSel = document.getElementById('buyer-facility-select');
    if (!buyerSel) return;
    buyerSel.innerHTML = activeProfile.buyers
        .map(b => `<option value="${b.id}" ${b.id === activeBuyer.id ? 'selected' : ''}>${b.name} (${b.pricePerTonTL > 0 ? `${b.pricePerTonTL.toLocaleString('tr-TR')} ₺/t` : 'Kompost'} · ≤%${b.maxMoisturePct} nem)</option>`)
        .join('');
}

function updateBuyerSummaryCard() {
    const titleEl = document.getElementById('sidebar-buyer-name');
    const descEl = document.getElementById('sidebar-buyer-desc');
    const statsEl = document.getElementById('sidebar-buyer-stats');
    const corridorEl = document.getElementById('map-corridor-title');
    const corridorTagEl = document.getElementById('map-corridor-tag');

    const totalUnits = reports.reduce((acc, cur) => acc + cur.sacks, 0);
    const totalTons = Math.round(((totalUnits * activeProfile.kgPerUnit) / 1000) * 10) / 10;
    const valueTL = Math.round(totalTons * activeBuyer.pricePerTonTL);
    const avoidedCo2 = (totalTons * activeProfile.co2OffsetPerTon).toFixed(2);

    if (titleEl) titleEl.textContent = `${activeBuyer.name} (${activeBuyer.capacity})`;
    if (descEl) descEl.textContent = `${activeBuyer.location} • ${activeBuyer.note}`;
    if (statsEl) {
        statsEl.innerHTML = `
            <span>Toplam Yük: <strong>${totalTons} Ton</strong></span>
            <span>Değer: <strong>${valueTL > 0 ? `${valueTL.toLocaleString('tr-TR')} ₺` : 'Kompost Dönüşü'}</strong></span>
            <span>Önlenen: <strong>${avoidedCo2} t CO₂e</strong></span>
        `;
    }
    if (corridorEl) {
        corridorEl.textContent = `OSRM Lojistik Koridoru: ${activeProfile.region} ➔ ${activeBuyer.name}`;
    }
    if (corridorTagEl) {
        corridorTagEl.textContent = activeProfile.region;
    }
}

async function load14DayForecast() {
    const container = document.getElementById('forecast-14d-body');
    const recEl = document.getElementById('buyer-recommendation-pill');
    if (!container) return;

    const totalUnits = reports.reduce((acc, cur) => acc + cur.sacks, 0);
    const currentTons = Math.round(((totalUnits * activeProfile.kgPerUnit) / 1000) * 10) / 10;
    const [lat, lon] = activeProfile.depot.coords;

    const fc = await fetch14DayForecast(lat, lon, currentTons, activeProfile.maxMoisturePct);

    if (recEl) {
        const rec = recommendBuyer(activeProfile, fc.avgMoisturePct);
        if (rec) {
            recEl.textContent = `Önerilen (ort. %${fc.avgMoisturePct} tahmini nem): ${rec.name}`;
        }
    }

    container.innerHTML = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <div style="background:rgba(22,122,69,0.09); border:1px solid rgba(22,122,69,0.22); padding:8px 10px; border-radius:8px;">
                <div style="font-size:0.68rem; color:#167A45; font-weight:700; text-transform:uppercase;">Kuru Yük (≤%${fc.maxMoisturePct})</div>
                <div style="font-size:0.95rem; font-weight:800; color:#167A45;">~${fc.dryTons} Ton</div>
                <div style="font-size:0.72rem; color:#2F463B;">${fc.dryDays} gün → Enerji Tesisi</div>
            </div>
            <div style="background:rgba(201,147,94,0.12); border:1px solid rgba(201,147,94,0.3); padding:8px 10px; border-radius:8px;">
                <div style="font-size:0.68rem; color:#96622B; font-weight:700; text-transform:uppercase;">Islak Yük (>%${fc.maxMoisturePct})</div>
                <div style="font-size:0.95rem; font-weight:800; color:#96622B;">~${fc.wetTons} Ton</div>
                <div style="font-size:0.72rem; color:#2F463B;">${fc.wetDays} gün → Kompost / Kurutma</div>
            </div>
        </div>
        <div style="font-size:0.73rem; color:#3D5247; line-height:1.45;">
            <strong>14 Gün Toplam Öngörü:</strong> ~${fc.totalProjectedTons} t · En uzun kuru pencere: <strong>${fc.bestDryStreakDays} gün</strong><br/>
            <span style="font-size:0.68rem; color:#6B7A73;">${fc.isLive ? 'Open-Meteo canlı 14 günlük tahmin' : 'Mevsimsel yedek tahmin'} · Sezgisel nem modeli (pilotta kalibre edilecek)</span>
        </div>
    `;
}

async function loadWeather(lat = 41.1328, lon = 37.2844) {
    const weatherBadge = document.getElementById('weather-badge');
    const riskIndicator = document.getElementById('risk-indicator');
    const riskText = document.getElementById('risk-recommendation');

    currentWeatherData = await fetchUnyeWeather(lat, lon);
    updateChatWeather(currentWeatherData);

    if (weatherBadge) {
        weatherBadge.innerHTML = `
            <div class="weather-chip">
                <span class="weather-temp">
                    <svg class="icon-svg sm" viewBox="0 0 24 24"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"></path></svg>
                    ${currentWeatherData.temp}°C
                </span>
                <span class="weather-sep">|</span>
                <span class="weather-hum">
                    <svg class="icon-svg sm" viewBox="0 0 24 24"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path></svg>
                    %${currentWeatherData.humidity} Nem
                </span>
                <span class="weather-live-tag">${currentWeatherData.isLive ? 'Canlı Veri' : 'Tahmini'}</span>
            </div>
        `;
    }

    if (riskIndicator) {
        riskIndicator.innerHTML = `
            <div class="risk-indicator-box">
                <span class="risk-level-badge ${currentWeatherData.riskLevel === 'Kritik' ? 'critical' : (currentWeatherData.riskLevel === 'Orta Risk' ? 'moderate' : 'low')}">
                    <svg class="icon-svg sm" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                    <span>Külleme Risk Skoru (sezgisel): %${currentWeatherData.riskScore} (${currentWeatherData.riskLevel})</span>
                </span>
            </div>
        `;
    }

    if (riskText) {
        riskText.innerHTML = `<strong>AI Saha Tavsiyesi:</strong> ${currentWeatherData.recommendation}`;
    }
}

function updateMetrics() {
    const totalUnits = reports.reduce((acc, cur) => acc + cur.sacks, 0);
    const totalTons = Math.round(((totalUnits * activeProfile.kgPerUnit) / 1000) * 10) / 10;
    const valueTL = Math.round(totalTons * activeBuyer.pricePerTonTL);
    const co2Offset = (totalTons * activeProfile.co2OffsetPerTon).toFixed(2);
    const blockedReports = reports.filter(r => r.roadBlocked);
    const roadBlockedCount = blockedReports.length;

    const unitCap = activeProfile.unitLabel.charAt(0).toUpperCase() + activeProfile.unitLabel.slice(1);
    const capacityTargetTons = 15;
    const fillPct = Math.min(100, Math.round((totalTons / capacityTargetTons) * 100));

    const wasteTitleEl = document.getElementById('kpi-waste-title');
    if (wasteTitleEl) wasteTitleEl.textContent = `Bildirilen ${activeProfile.name.split('(')[0].trim()}`;

    const buyerTitleEl = document.getElementById('kpi-buyer-title');
    if (buyerTitleEl) buyerTitleEl.textContent = `${activeBuyer.name.split('—')[0].trim()} Değeri`;

    const buyerCapEl = document.getElementById('kpi-buyer-cap');
    if (buyerCapEl) buyerCapEl.textContent = activeBuyer.capacity;

    document.getElementById('metric-sacks').innerText = `${totalUnits} ${unitCap}`;
    document.getElementById('metric-tons').innerText = `${totalTons} Ton Biyokütle • ${activeProfile.kgPerUnit} kg/${activeProfile.unitLabel}`;

    const progFill = document.getElementById('kpi-progress-fill');
    const progMeta = document.getElementById('kpi-progress-meta');
    if (progFill) progFill.style.width = `${fillPct}%`;
    if (progMeta) progMeta.innerHTML = `<span>Günlük Hedef: ${capacityTargetTons} Ton</span><span>%${fillPct} Doluluk</span>`;

    document.getElementById('metric-val-tl').innerText = valueTL > 0 ? `${valueTL.toLocaleString('tr-TR')} ₺` : 'Kompost';
    document.getElementById('metric-val-usd').innerText = activeBuyer.pricePerTonTL > 0
        ? `${totalTons} t × ${activeBuyer.pricePerTonTL.toLocaleString('tr-TR')} ₺/t`
        : 'Çiftçiye ücretsiz kompost dönüşü';

    document.getElementById('metric-road-blocked').innerText = `${roadBlockedCount} Nokta`;
    const blockedListEl = document.getElementById('kpi-blocked-list');
    if (blockedListEl) {
        blockedListEl.textContent = blockedReports.length > 0
            ? blockedReports.map(r => r.village.replace(/ (Köyü|Mahallesi|Mah\.)$/i, '')).join(', ')
            : 'Kapalı yol bildirimi yok';
    }
    document.getElementById('metric-co2').innerText = `${co2Offset} Ton CO₂e`;
}

function renderReportList() {
    const tableBody = document.getElementById('reports-table-body');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    reports.forEach(item => {
        const tr = document.createElement('tr');
        tr.className = item.urgency === 'critical' ? 'row-critical' : '';
        tr.innerHTML = `
            <td><strong>${escapeHtml(item.village)}</strong><br/><small class="text-muted">${escapeHtml(item.farmer)}</small></td>
            <td><span class="badge-pill">${item.sacks} ${escapeHtml(activeProfile.unitLabel)}</span></td>
            <td><span class="urgency-badge ${item.urgency}">${item.urgency === 'critical' ? 'Kritik' : (item.urgency === 'high' ? 'Yüksek' : 'Normal')}</span></td>
            <td>${item.roadBlocked ? '<span class="status-blocked">Yol Kapalı</span>' : '<span class="status-open">Açık</span>'}</td>
        `;
        tableBody.appendChild(tr);
    });
}

function handleNewReport(newReport) {
    reports.unshift(newReport);
    saveReports(activeProfileKey, reports);
    updateFilterCounts(reports);
    renderReports(reports, { isFiltered: false });
    updateMetrics();
    updateBuyerSummaryCard();
    renderReportList();
    load14DayForecast();
}

window.triggerWeighbridgeReceipt = function() {
    const totalUnits = reports.reduce((acc, cur) => acc + cur.sacks, 0);
    const totalTons = Math.round(((totalUnits * activeProfile.kgPerUnit) / 1000) * 10) / 10;
    const totalValueTL = Math.round(totalTons * activeBuyer.pricePerTonTL);
    sendWeighbridgeReceipt(activeBuyer, activeProfile, totalTons, totalValueTL);
};

window.resetDemoReports = function() {
    reports = activeProfile.reports.map(r => ({ ...r }));
    saveReports(activeProfileKey, reports);
    updateFilterCounts(reports);
    renderReports(reports, { isFiltered: false });
    updateMetrics();
    updateBuyerSummaryCard();
    renderReportList();
    load14DayForecast();
};

function setupTabNavigation() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            const targetId = btn.getAttribute('data-target');
            const targetContent = document.getElementById(targetId);
            if (targetContent) targetContent.classList.add('active');
            if (targetId === 'tab-operator') invalidateMapSize();
            if (targetId === 'tab-farmer') {
                const chatBody = document.getElementById('whatsapp-messages');
                if (chatBody) chatBody.scrollTop = chatBody.scrollHeight;
            }
        });
    });
}

window.switchRole = function (role) {
    const opBtn = document.getElementById('role-operator-btn');
    const faBtn = document.getElementById('role-farmer-btn');
    if (opBtn) opBtn.classList.toggle('active', role === 'operator');
    if (faBtn) faBtn.classList.toggle('active', role === 'farmer');

    if (role === 'operator') {
        const tabOp = document.getElementById('tab-btn-operator');
        if (tabOp) tabOp.click();
    } else {
        const tabFa = document.getElementById('tab-btn-farmer');
        if (tabFa) tabFa.click();
    }
};
