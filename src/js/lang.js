/**
 * Gleanly - Çoklu Dil Motoru (TR / EN Language Engine)
 * COP31, Global Sustainability Challenge & Uluslararası Jüri Desteği
 */

export const TRANSLATIONS = {
    tr: {
        system_status: "SİSTEM AKTİF: Ordu / Ünye Pilot Sahası • Temiz Enerji & Biyo-Güvenlik Altyapısı",
        partner_bes: "Hedef: Oltan & Köleoğlu Çarşamba BES (27 MWe)",
        protocol: "Climathon 2026 · Siemens × YGA × UP School",
        brand_subtitle: "<span>Circular Resource Intelligence</span><span>•</span><span>Tarımsal Biyokütle Lojistiği · İlk pilot: Ordu / Ünye, fındık zürufu</span>",
        nav_home: "Ana Sayfa",
        nav_sim_ext: "Döngü Simülasyonu ↗",
        btn_faq: "Saha Rehberi & SSS (8 Soru)",
        role_operator: "Operatör Paneli",
        role_farmer: "Çiftçi Görünümü",
        tab_map: "Dinamik Rota & Lojistik",
        tab_farmer: "Çiftçi WhatsApp Bildirimi",
        tab_bio: "GleanlyBio & Trichoderma",
        kpi_sacks_title: "Toplam Toplanan Züruf",
        kpi_sacks_sub: "Kapasite Hedefi: 300 Çuval/Gün",
        kpi_sacks_footer: "Örnek bildirimler (demo verisi)",
        kpi_value_title: "Biyokütle Enerji Değeri",
        kpi_value_sub: "Çarşamba BES: 2.000 ₺/Ton (KDV hariç)",
        kpi_value_footer: "Yenilenebilir Biyo-Elektrik Satış Değeri",
        kpi_roads_title: "Tıkalı Köy Yolu",
        kpi_roads_sub: "Öncelikli Tahliye Sırasında",
        kpi_roads_footer: "Patoz Sonrası Daralan Asfalt & Köy Hatları",
        kpi_co2_title: "Karbon Yutak Kazancı",
        kpi_co2_sub: "Açıkta Yakma ve Çürüme Önleme",
        kpi_co2_footer: "IPCC 2006 · yalnızca CH₄ + N₂O",
        telemetry_cycle: "Döngü Süresi",
        telemetry_distance: "Toplam Mesafe",
        telemetry_diesel: "Dizel Sarfiyatı",
        telemetry_truck: "Tır Doluluk Oranı",
        recenter_btn: "Görünümü Ortala",
        sidebar_sequence_title: "OSRM Toplama & Müdahale Sırası",
        bes_dest_tag: "Hedef Santral Kantar Teslimi",
        bes_dest_desc: "Samsun / Çarşamba (OSRM ≈ 53 km) • Alım koşulları santral yazışmasına dayanır",
        btn_weighbridge: "Kantar Fişi Gönder (WhatsApp)",
        btn_reset_demo: "Sıfırla",
        lbl_waste_profile: "Atık Türü & Havza Profili",
        lbl_buyer_select: "Hedef Alıcı / Tesis Yönlendirmesi",
        card_route_compare: "Plansız vs. Optimize & Net CO₂e",
        card_forecast_14d: "14 Günlük Tonaj & Nem Tahmini",
        lbl_priority_blocked: "Önce kapalı yolları gez (acil öncelik modu)",
        btn_send_ai: "YZ ile Gönder"
    },
    en: {
        system_status: "SYSTEM ACTIVE: Ordu / Ünye Pilot Basin • Clean Energy & Biosecurity Infrastructure",
        partner_bes: "Target: Oltan & Köleoğlu Çarşamba Biomass Plant (27 MWe)",
        protocol: "Climathon 2026 · Siemens × YGA × UP School",
        brand_subtitle: "<span>Circular Resource Intelligence</span><span>•</span><span>Agricultural Biomass Logistics · First pilot: Ordu / Ünye, hazelnut husk</span>",
        nav_home: "Home",
        nav_sim_ext: "Cycle Simulation ↗",
        btn_faq: "Field Guide & FAQ (8 Qs)",
        role_operator: "Operator Console",
        role_farmer: "Farmer View",
        tab_map: "Dynamic Route & Logistics",
        tab_farmer: "Farmer WhatsApp Reporting",
        tab_bio: "GleanlyBio & Trichoderma",
        kpi_sacks_title: "Total Collected Husk",
        kpi_sacks_sub: "Capacity Target: 300 Sacks/Day",
        kpi_sacks_footer: "Sample reports (demo data)",
        kpi_value_title: "Biomass Energy Value",
        kpi_value_sub: "Çarşamba BES: 2,000 ₺/Ton (excl. VAT)",
        kpi_value_footer: "Renewable Bio-Electricity Market Value",
        kpi_roads_title: "Blocked Village Roads",
        kpi_roads_sub: "In Priority Evacuation Queue",
        kpi_roads_footer: "Post-Threshing Blocked Rural Corridors",
        kpi_co2_title: "Carbon Offset Gain",
        kpi_co2_sub: "Roadside Burning & Decay Prevention",
        kpi_co2_footer: "IPCC 2006 · CH₄ + N₂O only",
        telemetry_cycle: "Cycle Time",
        telemetry_distance: "Total Distance",
        telemetry_diesel: "Diesel Consumption",
        telemetry_truck: "Fleet Load Capacity",
        recenter_btn: "Recenter View",
        sidebar_sequence_title: "OSRM Collection & Dispatch Queue",
        bes_dest_tag: "Target Power Plant Weighbridge Delivery",
        bes_dest_desc: "Samsun / Çarşamba (OSRM ≈ 53 km) • Intake terms from plant correspondence",
        btn_weighbridge: "Send Weighbridge Slip (WhatsApp)",
        btn_reset_demo: "Reset",
        lbl_waste_profile: "Waste Stream & Basin Profile",
        lbl_buyer_select: "Target Buyer / Facility Routing",
        card_route_compare: "Unplanned vs. Optimized & Net CO₂e",
        card_forecast_14d: "14-Day Tonnage & Moisture Forecast",
        lbl_priority_blocked: "Prioritize blocked village roads first",
        btn_send_ai: "Send with AI"
    }
};

let currentLang = 'tr';

export function initLanguage() {
    const saved = localStorage.getItem('gleanly_lang') || 'tr';
    setLanguage(saved);

    window.switchLanguage = (lang) => {
        setLanguage(lang);
    };
}

export function setLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('gleanly_lang', lang);

    // Düğme aktifliğini güncelle
    const btnTr = document.getElementById('lang-btn-tr');
    const btnEn = document.getElementById('lang-btn-en');
    if (btnTr) btnTr.classList.toggle('active', lang === 'tr');
    if (btnEn) btnEn.classList.toggle('active', lang === 'en');

    // data-i18n etiketlerini güncelle
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.tr;
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (dict[key]) {
            if (dict[key].includes('<span')) {
                el.innerHTML = dict[key];
            } else {
                el.textContent = dict[key];
            }
        }
    });

    document.documentElement.lang = lang;
}
