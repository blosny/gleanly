/**
 * Gleanly - Çoklu Atık Türü, Çoklu Alıcı ve Pilot Veri Katmanı
 * İlk pilot: Ordu / Ünye (Fındık Zürufu). Faz 2 örnek profilleri: Ege (Zeytin Pirinası) & Çukurova (Mısır Sapı).
 */

export const WASTE_PROFILES = {
    hazelnut_husk: {
        id: "hazelnut_husk",
        name: "Fındık Zürufu (Gapçuk)",
        nameEn: "Hazelnut Husk (Gapçuk)",
        region: "Ordu / Ünye",
        status: "Aktif Pilot",
        statusEn: "Active Pilot",
        unitLabel: "çuval",
        unitLabelEn: "sacks",
        kgPerUnit: 45,
        maxMoisturePct: 35,
        co2OffsetPerTon: 0.075, // IPCC 2006 Vol.4 Tablo 2.5-2.6, AR5 GWP100
        depot: {
            name: "Ünye Ziraat Odası (Filo Çıkış)",
            coords: [41.1328, 37.2844],
            zoom: 11
        },
        buyers: [
            {
                id: "carsamba_bes",
                name: "Oltan & Köleoğlu Çarşamba BES",
                location: "Samsun / Çarşamba",
                capacity: "27 MWe",
                pricePerTonTL: 2000, // E-posta yazışması (22 Ekim 2026): 2.000 TL/ton + KDV
                maxMoisturePct: 35,
                coords: [41.1980, 36.7260],
                type: "energy",
                note: "2.000 TL/ton + KDV, azami %35 nem (santral yazışması)"
            },
            {
                id: "unye_compost",
                name: "Ünye Trichoderma Kompost Hattı",
                location: "Ordu / Ünye",
                capacity: "Pilot Kompost",
                pricePerTonTL: 0,
                maxMoisturePct: 100,
                coords: [41.1190, 37.2620],
                type: "compost",
                note: "Nem > %35 ıslak yükler için biyo-kompost • Çiftçiye ücretsiz dönüş"
            }
        ],
        reports: [
            { id: 1, village: "Yazkonağı Köyü", farmer: "Mustafa Yılmaz", phone: "+90 532 *** ** 14", lat: 41.0920, lon: 37.2650, sacks: 35, status: "Yol Kenarında Yığın", urgency: "critical", time: "10:30 (Bugün)", roadBlocked: true },
            { id: 2, village: "Tekkiraz Mahallesi", farmer: "Ali Çiçek", phone: "+90 542 *** ** 28", lat: 41.0425, lon: 37.2410, sacks: 50, status: "Harman Çıkışı (Tek Şerit Yol)", urgency: "critical", time: "09:15 (Bugün)", roadBlocked: true },
            { id: 3, village: "Yeşilkent Köyü", farmer: "Hasan Kaya", phone: "+90 535 *** ** 91", lat: 40.9850, lon: 37.2150, sacks: 28, status: "Yol Kenarı", urgency: "medium", time: "Dün 17:00", roadBlocked: false },
            { id: 4, village: "Pelitliyatak Köyü", farmer: "Osman Şahin", phone: "+90 533 *** ** 44", lat: 41.0210, lon: 37.3300, sacks: 42, status: "Dar Yol Ağzı", urgency: "high", time: "08:45 (Bugün)", roadBlocked: true },
            { id: 5, village: "İnkur Mahallesi", farmer: "Mehmet Demir", phone: "+90 544 *** ** 73", lat: 41.1150, lon: 37.3620, sacks: 20, status: "Avlu Önü", urgency: "low", time: "Dün 14:20", roadBlocked: false },
            { id: 6, village: "Erenyurt Köyü", farmer: "Ahmet Aydın", phone: "+90 536 *** ** 55", lat: 41.0650, lon: 37.1950, sacks: 45, status: "Köy Yolu Kenarı", urgency: "critical", time: "11:00 (Bugün)", roadBlocked: true }
        ]
    },

    olive_pomace: {
        id: "olive_pomace",
        name: "Zeytin Pirinası (Faz 2 Demo)",
        nameEn: "Olive Pomace (Phase 2 Demo)",
        region: "Manisa / Akhisar",
        status: "Faz 2 Demo",
        statusEn: "Phase 2 Demo",
        unitLabel: "big bag",
        unitLabelEn: "big bags",
        kgPerUnit: 500,
        maxMoisturePct: 25,
        co2OffsetPerTon: 0.075,
        depot: {
            name: "Akhisar Toplama Merkezi (Demo)",
            coords: [38.9185, 27.8400],
            zoom: 10
        },
        buyers: [
            {
                id: "ersis_ahmetli",
                name: "Ersis Enerji — Ahmetli Tesisi (Örnek)",
                location: "Manisa / Ahmetli",
                capacity: "Biyokütle Hazırlama",
                pricePerTonTL: 2400,
                maxMoisturePct: 25,
                coords: [38.5160, 27.9380],
                type: "energy",
                note: "Örnek Faz 2 alıcısı (fiyat ve nem şartları görüşme ile doğrulanacak)"
            },
            {
                id: "hrc_denizli",
                name: "HRC Biyokütle — Denizli OSB (Örnek)",
                location: "Denizli / Honaz",
                capacity: "Katı Biyokütle",
                pricePerTonTL: 2550,
                maxMoisturePct: 20,
                coords: [37.7830, 29.1900],
                type: "energy",
                note: "Örnek Faz 2 alıcısı (uzak mesafe, yüksek kalori hedefi)"
            }
        ],
        reports: [
            { id: 101, village: "Zeytinliova Mah.", farmer: "İbrahim Ege", phone: "+90 532 *** ** 11", lat: 38.9520, lon: 27.7150, sacks: 6, status: "Sıkımhane Avlusu", urgency: "high", time: "09:40 (Bugün)", roadBlocked: true },
            { id: 102, village: "Gölmarmara Yolu", farmer: "Hüseyin Kara", phone: "+90 533 *** ** 22", lat: 38.7950, lon: 27.9120, sacks: 8, status: "Yol Kenarı Big Bag", urgency: "critical", time: "10:15 (Bugün)", roadBlocked: true },
            { id: 103, village: "Mecidiye Mah.", farmer: "Mustafa Ak", phone: "+90 542 *** ** 33", lat: 39.0050, lon: 27.8650, sacks: 5, status: "Depo Önü", urgency: "medium", time: "Dün 16:00", roadBlocked: false },
            { id: 104, village: "Süleymanlı Mah.", farmer: "Kadir Yavuz", phone: "+90 535 *** ** 44", lat: 38.8620, lon: 27.7680, sacks: 7, status: "Bahçe Çıkışı", urgency: "medium", time: "11:10 (Bugün)", roadBlocked: false }
        ]
    },

    corn_stalk: {
        id: "corn_stalk",
        name: "Mısır Sapı (Faz 2 Demo)",
        nameEn: "Corn Stalk (Phase 2 Demo)",
        region: "Adana / Çukurova",
        status: "Faz 2 Demo",
        statusEn: "Phase 2 Demo",
        unitLabel: "balya",
        unitLabelEn: "bales",
        kgPerUnit: 350,
        maxMoisturePct: 22,
        co2OffsetPerTon: 0.075,
        depot: {
            name: "Yüreğir Toplama Merkezi (Demo)",
            coords: [36.9914, 35.3308],
            zoom: 10
        },
        buyers: [
            {
                id: "komoliva_imamoglu",
                name: "Komoliva Biyokütle — İmamoğlu (Örnek)",
                location: "Adana / İmamoğlu",
                capacity: "Biyokütle Tedariği",
                pricePerTonTL: 1850,
                maxMoisturePct: 22,
                coords: [37.2610, 35.6620],
                type: "energy",
                note: "Örnek Faz 2 alıcısı (balya/kırılmış mısır sapı; fiyat doğrulanacak)"
            },
            {
                id: "oltan_karaman",
                name: "Oltan & Köleoğlu Karaman BES (Örnek)",
                location: "Karaman",
                capacity: "40 MWe",
                pricePerTonTL: 2100,
                maxMoisturePct: 30,
                coords: [37.1810, 33.2150],
                type: "energy",
                note: "Örnek Faz 2 alıcısı (40 MWe biyokütle santrali)"
            }
        ],
        reports: [
            { id: 201, village: "Doğankent Mah.", farmer: "Süleyman Çelik", phone: "+90 532 *** ** 61", lat: 36.8650, lon: 35.2980, sacks: 12, status: "Tarla Kenarı Balya", urgency: "high", time: "08:30 (Bugün)", roadBlocked: true },
            { id: 202, village: "Havutlu Mah.", farmer: "Ramazan Öz", phone: "+90 543 *** ** 62", lat: 36.9120, lon: 35.4250, sacks: 10, status: "Sulama Kanalı Yolu", urgency: "critical", time: "09:50 (Bugün)", roadBlocked: true },
            { id: 203, village: "Solaklı Mah.", farmer: "Veli Arslan", phone: "+90 536 *** ** 63", lat: 36.8240, lon: 35.3890, sacks: 8, status: "Harman Alanı", urgency: "medium", time: "Dün 15:40", roadBlocked: false },
            { id: 204, village: "Misis Yakapınar", farmer: "Ömer Kurt", phone: "+90 535 *** ** 64", lat: 36.9610, lon: 35.6120, sacks: 14, status: "D400 Bağlantı Yolu", urgency: "medium", time: "10:45 (Bugün)", roadBlocked: false }
        ]
    }
};

export function recommendBuyer(profile, estimatedMoisturePct) {
    if (!profile || !profile.buyers || profile.buyers.length === 0) return null;
    const eligible = profile.buyers.filter(b => estimatedMoisturePct <= b.maxMoisturePct);
    if (eligible.length > 0) {
        // Önce en yüksek fiyatlı uygun alıcıyı seç
        return [...eligible].sort((a, b) => b.pricePerTonTL - a.pricePerTonTL)[0];
    }
    // Hiçbiri nemi karşılamıyorsa kompost veya en yüksek nem toleranslı alıcı
    return [...profile.buyers].sort((a, b) => b.maxMoisturePct - a.maxMoisturePct)[0];
}

// Geriye dönük uyumluluk için varsayılan (Aktif Pilot: Fındık Zürufu)
const defaultProfile = WASTE_PROFILES.hazelnut_husk;
export const CONFIG = {
    unyeCenter: defaultProfile.depot.coords,
    defaultZoom: defaultProfile.depot.zoom,
    kgPerSack: defaultProfile.kgPerUnit,
    pricePerTonTL: defaultProfile.buyers[0].pricePerTonTL,
    co2OffsetPerTon: defaultProfile.co2OffsetPerTon,
    buyerFacility: {
        ...defaultProfile.buyers[0],
        distanceKm: 53
    }
};

export const INITIAL_REPORTS = defaultProfile.reports;
