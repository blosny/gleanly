/**
 * Gleanly - Serbest Metin Çiftçi Asistanı (NLP Ayrıştırıcı + İsteğe Bağlı Gemini LLM)
 * Çiftçinin WhatsApp'tan yazdığı doğal Türkçe/İngilizce mesajdan köy, miktar ve yol durumunu çıkarır.
 */

const BLOCKED_KEYWORDS = [
    'kapalı', 'kapali', 'kapandı', 'kapandi', 'tıkalı', 'tikali', 'tıkandı', 'tikandi',
    'tek şerit', 'tek serit', 'acil', 'geçilmiyor', 'gecilmiyor', 'blocked', 'closed', 'urgent'
];

const HARVEST_CONFIRM_KEYWORDS = [
    'patoz bitti', 'hasat bitti', 'evet bitti', 'bitirdik', 'hazır', 'hazir',
    'harvest done', 'threshing done', 'ready for pickup'
];

/**
 * Türkçe karakterleri normalize eder (eşleştirme için)
 */
function normalizeTr(str) {
    return (str || '')
        .toLowerCase()
        .replace(/ı/g, 'i')
        .replace(/ğ/g, 'g')
        .replace(/ü/g, 'u')
        .replace(/ş/g, 's')
        .replace(/ö/g, 'o')
        .replace(/ç/g, 'c');
}

/**
 * Sıfır-API yerel doğal dil ayrıştırıcı (offline/demo garantisi)
 */
export function parseFarmerMessageLocal(message, knownVillages = [], profile = null) {
    const raw = (message || '').trim();
    const norm = normalizeTr(raw);
    const kgPerUnit = profile?.kgPerUnit || 45;
    const unitLabel = profile?.unitLabel || 'çuval';

    // 1. Köy / Mahalle eşleştirme
    let village = null;
    for (const v of knownVillages) {
        const stem = normalizeTr(v).split(/[\s/]+/)[0];
        if (stem && stem.length >= 3 && norm.includes(stem)) {
            village = v;
            break;
        }
    }

    if (!village) {
        // "Dereköy'de", "Kadıhan mahallesinde", "Tekkiraz köyünde" gibi kalıpları yakala
        const locMatch = raw.match(/([A-ZÇĞİÖŞÜa-zçğıöşü]{3,})(?:'?(?:da|de|ta|te|nda|nde))?\s+(?:köy|koy|mahalle|mah|harman)/i);
        if (locMatch && locMatch[1]) {
            village = `${locMatch[1]} Köyü`;
        }
    }

    // 2. Miktar (çuval / balya / big bag / ton — saat ifadelerini 14:30 yoksay)
    const normNoTime = norm.replace(/\b\d{1,2}:\d{2}\b/g, ' ');
    let units = null;
    const tonMatch = normNoTime.match(/(\d+(?:[.,]\d+)?)\s*(?:ton|t\b)/);
    const unitMatch = normNoTime.match(/(\d+)\s*(?:cuval|balya|big\s*bag|bag|sack|sacks|bale|bales|adet)/);
    const plainNumMatch = normNoTime.match(/\b(\d{1,3})\b/);

    if (tonMatch) {
        const tons = parseFloat(tonMatch[1].replace(',', '.'));
        if (Number.isFinite(tons) && tons > 0) {
            units = Math.max(1, Math.round((tons * 1000) / kgPerUnit));
        }
    } else if (unitMatch) {
        units = parseInt(unitMatch[1], 10);
    } else if (plainNumMatch) {
        units = parseInt(plainNumMatch[1], 10);
    }

    // 3. Yol durumu
    const roadBlocked = BLOCKED_KEYWORDS.some(k => norm.includes(normalizeTr(k)));

    // 4. Niyet (bildirim mi, hasat doğrulaması mı, soru mu?)
    const isHarvestConfirm = HARVEST_CONFIRM_KEYWORDS.some(k => norm.includes(normalizeTr(k)));
    const hasQuestionWord = /\b(ne zaman|nerede|kac|nasil|kim|when|where|how)\b/.test(norm);
    const isQuestion = (raw.includes('?') || hasQuestionWord) && !units;
    let intent = 'report';
    if (isQuestion) intent = 'question';
    else if (isHarvestConfirm && !units) intent = 'harvest_confirm';

    // 5. Güven skoru
    let confidence = 0.35;
    if (village) confidence += 0.3;
    if (units) confidence += 0.25;
    if (roadBlocked || isHarvestConfirm) confidence += 0.1;

    return {
        engine: 'local-nlp',
        intent,
        village: village || (knownVillages[0] || 'Ünye Kırsalı'),
        villageMatched: Boolean(village),
        units: units || 30,
        unitsMatched: Boolean(units),
        unitLabel,
        tons: Math.round(((units || 30) * kgPerUnit / 1000) * 100) / 100,
        roadBlocked,
        confidence: Math.min(0.98, Math.round(confidence * 100) / 100)
    };
}

/**
 * İsteğe bağlı gerçek Gemini LLM çağrısı (kullanıcı kendi API anahtarını tarayıcıya girdiyse).
 * Anahtar yoksa veya ağ hatası olursa otomatik olarak parseFarmerMessageLocal'a düşer.
 */
export async function parseFarmerMessageSmart(message, knownVillages = [], profile = null, apiKey = null) {
    const key = apiKey || (typeof localStorage !== 'undefined' ? localStorage.getItem('gleanly_gemini_key') : null);
    if (!key) {
        return parseFarmerMessageLocal(message, knownVillages, profile);
    }

    const prompt = `You are Gleanly's agricultural biomass logistics assistant. Extract structured JSON from this farmer WhatsApp message.
Active waste profile: ${profile?.name || 'Hazelnut Husk'} (unit: ${profile?.unitLabel || 'çuval'}, ${profile?.kgPerUnit || 45} kg/unit).
Known villages: ${knownVillages.join(', ')}.
Message: "${message}"
Return ONLY valid JSON with keys: {"intent":"report"|"harvest_confirm"|"question","village":string,"units":number,"roadBlocked":boolean,"replyTr":string}.`;

    try {
        const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
                })
            }
        );

        if (res.ok) {
            const data = await res.json();
            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
                const parsed = JSON.parse(text);
                const kgPerUnit = profile?.kgPerUnit || 45;
                const units = Math.max(1, Number(parsed.units) || 30);
                return {
                    engine: 'gemini-llm',
                    intent: parsed.intent || 'report',
                    village: parsed.village || knownVillages[0] || 'Ünye Kırsalı',
                    villageMatched: true,
                    units,
                    unitsMatched: true,
                    unitLabel: profile?.unitLabel || 'çuval',
                    tons: Math.round((units * kgPerUnit / 1000) * 100) / 100,
                    roadBlocked: Boolean(parsed.roadBlocked),
                    replyTr: parsed.replyTr || null,
                    confidence: 0.95
                };
            }
        }
    } catch (err) {
        // Hata durumunda sessizce yerel ayrıştırıcıya düş
    }

    return parseFarmerMessageLocal(message, knownVillages, profile);
}
