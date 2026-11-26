/**
 * Gleanly - WhatsApp Simülatörü, Serbest Metin YZ Ayrıştırıcı & Çiftçi Bildirim Modülü
 */

import { CONFIG } from './data.js?v=4';
import { parseFarmerMessageSmart } from './ai-assistant.js?v=4';

let currentWeatherRef = null;
let currentProfileRef = null;
let currentBuyerRef = null;
let onReportAddedRef = null;

function escapeHtml(s) {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function updateChatProfile(profile, buyer = null) {
    currentProfileRef = profile;
    currentBuyerRef = buyer || profile?.buyers?.[0] || null;

    // Tab 2 köy seçicisini ve birim etiketlerini aktif profille senkronize et
    const villageSelect = document.getElementById('form-village');
    if (villageSelect && profile?.reports) {
        const opts = profile.reports.map(r => `<option value="${escapeHtml(r.village)}">${escapeHtml(r.village)}</option>`);
        opts.push('<option value="__custom__">+ Listede Olmayan Köy Ekle...</option>');
        villageSelect.innerHTML = opts.join('');
    }

    const sacksInput = document.getElementById('form-sacks');
    if (sacksInput && profile) {
        const defVal = profile.kgPerUnit >= 300 ? 6 : 35;
        sacksInput.value = String(defVal);
    }

    const sacksLabel = document.querySelector('label[for="form-sacks"]');
    if (sacksLabel && profile) {
        const capUnit = profile.unitLabel.charAt(0).toUpperCase() + profile.unitLabel.slice(1);
        sacksLabel.textContent = `Tahmini ${capUnit} Sayısı (${profile.kgPerUnit} kg/${profile.unitLabel})`;
    }

    const orgSub = document.getElementById('whatsapp-org-subtitle');
    if (orgSub && profile) {
        orgSub.textContent = `Çevrimiçi | ${profile.region} Toplama Merkezi`;
    }
}

export function initChatSimulator(weatherData, onReportAdded, activeProfile = null, activeBuyer = null) {
    currentWeatherRef = weatherData;
    onReportAddedRef = onReportAdded;
    updateChatProfile(activeProfile, activeBuyer);

    // 1. Yapılandırılmış Çiftçi Formu Gönderim Dinleyicisi
    const form = document.getElementById('farmer-report-form');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const villageSelect = document.getElementById('form-village');
            const customVillageInput = document.getElementById('form-custom-village');
            const sacksInput = document.getElementById('form-sacks');
            const farmerInput = document.getElementById('form-farmer');
            const roadRadio = document.querySelector('input[name="road-status"]:checked');

            let village = villageSelect.value;
            if (village === '__custom__' || (customVillageInput && customVillageInput.value.trim())) {
                village = customVillageInput.value.trim() || (villageSelect.options[0]?.value || 'Merkez Köy');
                let exists = false;
                for (let i = 0; i < villageSelect.options.length; i++) {
                    if (villageSelect.options[i].value.toLowerCase() === village.toLowerCase()) {
                        exists = true;
                        break;
                    }
                }
                if (!exists) {
                    const newOpt = document.createElement('option');
                    newOpt.value = village;
                    newOpt.textContent = village;
                    villageSelect.insertBefore(newOpt, villageSelect.lastElementChild);
                    villageSelect.value = village;
                }
            }

            const defaultUnits = (currentProfileRef?.kgPerUnit || 45) >= 300 ? 6 : 35;
            const sacks = parseInt(sacksInput.value, 10) || defaultUnits;
            const farmer = farmerInput.value.trim() || 'Taha Buğra Çiçek';
            const isBlocked = roadRadio ? roadRadio.value === 'blocked' : true;

            const newReport = createReportObject(farmer, village, sacks, isBlocked);
            if (typeof onReportAddedRef === 'function') onReportAddedRef(newReport);

            triggerWhatsAppMessage(farmer, village, sacks, isBlocked);
            showToast(`Bildirim Alındı: ${village} için ${sacks} ${currentProfileRef?.unitLabel || 'çuval'} sisteme eklendi ve rota güncellendi!`);

            farmerInput.value = '';
            sacksInput.value = String(defaultUnits);
            if (customVillageInput) customVillageInput.value = '';
            const wrap = document.getElementById('custom-village-wrap');
            if (wrap) wrap.style.display = 'none';
        });
    }

    // 2. Serbest Metin WhatsApp YZ Mesaj Gönderici
    const freeTextForm = document.getElementById('whatsapp-freetext-form');
    if (freeTextForm) {
        freeTextForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const input = document.getElementById('whatsapp-freetext-input');
            const text = input?.value?.trim();
            if (!text) return;
            input.value = '';
            await handleFreeTextMessage(text);
        });
    }

    // 3. İsteğe Bağlı Gemini API Anahtarı Kaydetme
    const keyForm = document.getElementById('gemini-key-form');
    if (keyForm) {
        keyForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const keyInput = document.getElementById('gemini-api-key-input');
            const val = keyInput?.value?.trim() || '';
            if (val) {
                localStorage.setItem('gleanly_gemini_key', val);
                showToast('Gemini API anahtarı yalnızca bu tarayıcıya kaydedildi (LLM modu aktif).');
            } else {
                localStorage.removeItem('gleanly_gemini_key');
                showToast('API anahtarı temizlendi (yerel NLP ayrıştırıcı aktif).');
            }
            updateAiEngineBadge();
        });
        updateAiEngineBadge();
    }

    // 4. Global Hızlı Soru ve Köy Değiştirici Fonksiyonları
    window.handleVillageSelectChange = function (select) {
        const wrap = document.getElementById('custom-village-wrap');
        const input = document.getElementById('form-custom-village');
        if (select.value === '__custom__') {
            if (wrap) wrap.style.display = 'block';
            if (input) input.focus();
        } else {
            if (wrap) wrap.style.display = 'none';
        }
    };

    window.toggleCustomVillageInput = function () {
        const wrap = document.getElementById('custom-village-wrap');
        const select = document.getElementById('form-village');
        const input = document.getElementById('form-custom-village');
        if (wrap) {
            if (wrap.style.display === 'none' || !wrap.style.display) {
                wrap.style.display = 'block';
                if (select) select.value = '__custom__';
                if (input) input.focus();
            } else {
                wrap.style.display = 'none';
                if (select && select.options.length > 0) select.value = select.options[0].value;
            }
        }
    };

    window.askBotQuestion = (type) => handleQuickQuestion(type);
}

function updateAiEngineBadge() {
    const badge = document.getElementById('ai-engine-status-badge');
    if (!badge) return;
    const hasKey = Boolean(localStorage.getItem('gleanly_gemini_key'));
    badge.textContent = hasKey ? 'Motor: Gemini LLM (Canlı API)' : 'Motor: Yerel NLP Ayrıştırıcı (Offline Hazır)';
}

function createReportObject(farmer, village, units, isBlocked) {
    const baseCoords = currentProfileRef?.depot?.coords || CONFIG.unyeCenter;
    let lat, lon;
    const lower = village.toLowerCase();
    const existing = currentProfileRef?.reports?.find(r => r.village.toLowerCase() === lower);
    if (existing) {
        lat = existing.lat + (Math.random() - 0.5) * 0.008;
        lon = existing.lon + (Math.random() - 0.5) * 0.008;
    } else if (currentProfileRef?.id === 'hazelnut_husk' && (lower.includes('dereköy') || lower.includes('kadıhan'))) {
        lat = 41.0825;
        lon = 37.2885;
    } else {
        lat = baseCoords[0] - 0.02 - Math.random() * 0.06;
        lon = baseCoords[1] + (Math.random() - 0.5) * 0.10;
    }

    return {
        id: Date.now(),
        village,
        farmer,
        phone: "+90 53* *** ** **",
        lat,
        lon,
        sacks: units,
        status: isBlocked ? "Tek Şerit Yol Tıkalı" : "Harman Kenarı",
        urgency: isBlocked ? "critical" : "medium",
        time: "Az Önce",
        roadBlocked: isBlocked
    };
}

async function handleFreeTextMessage(text) {
    const chatContainer = document.getElementById('whatsapp-messages');
    if (!chatContainer) return;

    const timeStr = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    const knownVillages = (currentProfileRef?.reports || []).map(r => r.village);

    chatContainer.innerHTML += `
        <div class="chat-bubble farmer-bubble">
            <span class="chat-sender">Üretici (Serbest Mesaj):</span>
            <p>${escapeHtml(text)}</p>
            <span class="chat-time">${timeStr}</span>
        </div>
    `;
    chatContainer.scrollTop = chatContainer.scrollHeight;

    const parsed = await parseFarmerMessageSmart(text, knownVillages, currentProfileRef);
    const engineLabel = parsed.engine === 'gemini-llm' ? 'Gemini LLM' : 'Yerel NLP';
    const safeVillage = escapeHtml(parsed.village);
    const safeUnit = escapeHtml(parsed.unitLabel);

    let botReplyHtml = '';
    if (parsed.intent === 'report') {
        const newReport = createReportObject('WhatsApp Üreticisi', parsed.village, parsed.units, parsed.roadBlocked);
        if (typeof onReportAddedRef === 'function') onReportAddedRef(newReport);
        showToast(`${engineLabel} Çıkarımı: ${parsed.village} • ${parsed.units} ${parsed.unitLabel} haritaya eklendi!`);

        const smartText = parsed.replyTr
            ? escapeHtml(parsed.replyTr)
            : generateSmartBotResponse('Üreticimiz', parsed.village, parsed.units, parsed.roadBlocked);
        botReplyHtml = `
            <div style="font-size:0.74rem; background:#0F2E24; color:#A7F3D0; border:1px solid #34D399; padding:6px 10px; border-radius:8px; margin-bottom:8px;">
                <strong style="color:#FFFFFF;">${engineLabel} Çıkarımı:</strong> Konum: <em>${safeVillage}</em> · Miktar: <em>${parsed.units} ${safeUnit} (~${parsed.tons} t)</em> · Yol: <em>${parsed.roadBlocked ? 'Kapalı (Öncelikli)' : 'Açık'}</em>
            </div>
            ${smartText}
        `;
    } else if (parsed.intent === 'harvest_confirm') {
        botReplyHtml = `
            <strong>Hasat Doğrulaması Kaydedildi (${engineLabel}):</strong> Teşekkürler! <em>${safeVillage}</em> için toplama penceresi aktif edildi. Yaklaşık kaç ${safeUnit} olduğunu yazarsanız hemen rotaya ekleyelim.
        `;
    } else {
        const weather = currentWeatherRef || { temp: 16.5, humidity: 84, riskScore: 80, riskLevel: "Kritik" };
        botReplyHtml = parsed.replyTr
            ? escapeHtml(parsed.replyTr)
            : `Sorunuz alındı (${engineLabel}). Şu an bölgede hava <strong>${weather.temp}°C</strong>, nem <strong>%${weather.humidity}</strong>. Atığı yakmadan harman kenarında örtülü bekletebilirsiniz; köy adınızı ve ${safeUnit} sayısını yazarsanız hemen rotaya alalım.`;
    }

    setTimeout(() => {
        chatContainer.innerHTML += `
            <div class="chat-bubble bot-bubble">
                <span class="chat-sender">Gleanly Asistanı (${engineLabel}):</span>
                <p>${botReplyHtml}</p>
                <span class="chat-time">${timeStr}</span>
            </div>
        `;
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }, 350);
}

export function updateChatWeather(weatherData) {
    currentWeatherRef = weatherData;
}

export function triggerWhatsAppMessage(farmer, village, sacks, isBlocked) {
    const chatContainer = document.getElementById('whatsapp-messages');
    if (!chatContainer) return;

    const timeStr = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    const unitLabel = escapeHtml(currentProfileRef?.unitLabel || 'çuval');

    const farmerBubble = `
        <div class="chat-bubble farmer-bubble">
            <span class="chat-sender">Üretici: ${escapeHtml(farmer)} (${escapeHtml(village)}):</span>
            <p>Selamlar, hasat bitti. ${isBlocked ? 'Yol tek şerit kapandı, acil açılması lazım.' : 'Harman kenarında bekletiyoruz.'} Yaklaşık ${sacks} ${unitLabel} var.</p>
            <span class="chat-time">${timeStr}</span>
        </div>
    `;

    const botReplyHtml = generateSmartBotResponse(farmer, village, sacks, isBlocked);

    const botBubble = `
        <div class="chat-bubble bot-bubble">
            <span class="chat-sender">Gleanly Asistanı:</span>
            <p>${botReplyHtml}</p>
            <span class="chat-time">${timeStr}</span>
        </div>
    `;

    chatContainer.innerHTML += farmerBubble;
    setTimeout(() => {
        chatContainer.innerHTML += botBubble;
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }, 450);
}

function generateSmartBotResponse(farmer, village, sacks, isBlocked) {
    const weather = currentWeatherRef || { temp: 16.5, humidity: 84, riskScore: 80, riskLevel: "Kritik" };
    const kgPerUnit = currentProfileRef?.kgPerUnit || 45;
    const unitLabel = escapeHtml(currentProfileRef?.unitLabel || 'çuval');
    const tons = ((sacks * kgPerUnit) / 1000).toFixed(1);
    const buyerName = currentBuyerRef?.name || currentProfileRef?.buyers?.[0]?.name || 'Çarşamba BES';

    if (weather.humidity >= 78 || weather.riskScore >= 70) {
        return `Aleyküm selam ${escapeHtml(farmer)}! <strong>Konum:</strong> ${escapeHtml(village)} talebiniz sisteme alındı.<br/><br/>
        <strong>Mikroklima Uyarısı:</strong> Hava şu an <strong>${weather.temp}°C</strong> ve nem <strong>%${weather.humidity}</strong>. Risk skoru (sezgisel) <strong>%${weather.riskScore} (${weather.riskLevel})</strong>.<br/>
        <em>Lütfen atığı bahçeye çiğ dökmeyin, toplanana kadar üzerini hava alacak şekilde örtün. Kesinlikle yakmayın!</em><br/><br/>
        ${isBlocked ? '<strong>Acil Yol Önceliği:</strong> Tek şerit tıkandığı için öncelikli toplama sırasına alındınız.' : '<strong>Yol Açık:</strong> Harman kenarında beklettiğiniz için teşekkürler.'}`;
    }

    return `Aleyküm selam ${escapeHtml(farmer)}! <strong>${escapeHtml(village)}</strong> için <strong>${sacks} ${unitLabel} (~${tons} ton)</strong> dinamik OSRM rotasına eklendi.<br/><br/>
    <strong>Canlı Hava:</strong> ${weather.temp}°C, nem %${weather.humidity}. ${isBlocked ? 'Yol kapalı bildirildiği için öncelikli sıraya alındınız.' : 'Standart toplama sırasına eklendiniz.'}<br/>
    <em>Nem uygunsa yükünüz ${escapeHtml(buyerName)} tesisine yönlendirilecektir.</em>`;
}

function handleQuickQuestion(type) {
    const chatContainer = document.getElementById('whatsapp-messages');
    if (!chatContainer) return;

    const timeStr = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    const weather = currentWeatherRef || { temp: 16.5, humidity: 84, riskScore: 80, riskLevel: "Kritik" };

    let questionText = "";
    let answerText = "";

    if (type === 'harvest_confirm') {
        questionText = "Patoz bitti mi? (Tek tıkla hasat doğrulaması: Evet, bugün bitti!)";
        answerText = `
            <strong>Hasat Doğrulaması Alındı!</strong> Teşekkürler — harmanınız aktif toplama penceresine işlendi.
            Tahmini miktarı ve yol durumunu aşağıdaki mesaj kutusuna yazarak (ör. <em>"Yazkonağı 40 çuval yol kapalı"</em>) hemen OSRM rotasına ekleyebilirsiniz.
        `;
    } else if (type === 'weather') {
        questionText = "Hava yağmurlu ve sisli gözüküyor, harman kenarındaki atığı ne yapayım?";
        answerText = `
            Şu an hava <strong>${weather.temp}°C</strong> ve nem <strong>%${weather.humidity}</strong> seviyesinde.
            Atığın üstünü hava alacak bir brandayla örtün, doğrudan ocak dibine dökmeyin ve kesinlikle yakmayın. Nem eşiği aşılırsa yükünüz kompost hattına yönlendirilir.
        `;
    } else if (type === 'eta') {
        questionText = "Kamyon nerede, hava muhalefetinden dolayı gecikir mi?";
        answerText = `
            OSRM canlı rotasına göre ekiplerimiz planlanan durak sırasıyla ilerliyor.
            ${weather.humidity > 75 ? 'Yağış/sis nedeniyle güvenlik protokolü gereği 1–2 saat esneklik olabilir.' : 'Hava açık, planlanan saat aralığında gecikme öngörülmüyor.'}
            Şoförümüz köye girmeden 15 dakika önce arayacaktır.
        `;
    } else if (type === 'road') {
        questionText = "Bizim köyün yolu tek şerit tamamen kapandı, kamyon yolu açabilir mi?";
        answerText = `
            Acil durum bildirimi kayda geçti! Tek şerit yol tıkanıklığı operatör rotasında kayda alındı.
            Lütfen atığı dere yatağına dökmeyin veya ateşe vermeyin.
        `;
    }

    chatContainer.innerHTML += `
        <div class="chat-bubble farmer-bubble">
            <span class="chat-sender">Üretici:</span>
            <p>${questionText}</p>
            <span class="chat-time">${timeStr}</span>
        </div>
    `;
    setTimeout(() => {
        chatContainer.innerHTML += `
            <div class="chat-bubble bot-bubble">
                <span class="chat-sender">Gleanly Asistanı:</span>
                <p>${answerText}</p>
                <span class="chat-time">${timeStr}</span>
            </div>
        `;
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }, 350);
}

export function sendWeighbridgeReceipt(buyer, profile, totalTons, totalValueTL) {
    const chatContainer = document.getElementById('whatsapp-messages');
    const timeStr = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    const ticketNo = `GLN-${String(Date.now()).slice(-5)}`;
    const compostKg = Math.round(totalTons * 55); // Örnek: ton başına ~55 kg kompost geri dönüşü

    if (chatContainer) {
        chatContainer.innerHTML += `
            <div class="chat-bubble bot-bubble">
                <span class="chat-sender">Gleanly Dijital Kantar Fişi (#${ticketNo}):</span>
                <div style="background:#0F2E24; color:#F2F6F3; border:1px solid #34D399; border-radius:8px; padding:10px 12px; margin-top:4px; font-size:0.78rem; line-height:1.55;">
                    <div style="color:#4FC984; font-weight:800; margin-bottom:4px;">TESLİMAT TAMAMLANDI ✓</div>
                    <div><strong>Tesis:</strong> ${escapeHtml(buyer.name)}</div>
                    <div><strong>Ürün:</strong> ${escapeHtml(profile.name)}</div>
                    <div><strong>Net Tartım:</strong> ${totalTons.toFixed(1)} Ton (Nem ≤ %${buyer.maxMoisturePct})</div>
                    <div><strong>Kantar Değeri:</strong> ${totalValueTL > 0 ? `${totalValueTL.toLocaleString('tr-TR')} ₺ + KDV` : 'Kompost Hattı Teslimi'}</div>
                    <div style="border-top:1px solid rgba(255,255,255,0.14); margin-top:6px; padding-top:6px; color:#A7F3D0;">
                        <strong>Çiftçi Kompost Hakkı:</strong> ~${compostKg} kg Trichoderma kompost dönüş seferine işlendi.
                    </div>
                </div>
                <span class="chat-time">${timeStr}</span>
            </div>
        `;
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    showToast(`Kantar Fişi #${ticketNo} WhatsApp asistanına iletildi (${totalTons.toFixed(1)} t)!`);
}

export function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.innerText = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}
