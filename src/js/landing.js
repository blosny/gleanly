/**
 * Gleanly - Landing Page Controller (TR/EN i18n, Waste Catalog Filter, Mobile Nav)
 */

const LANDING_I18N = {
    tr: {
        page_title: "Gleanly | Circular Resource Intelligence — Tarımsal Biyokütle Lojistiği",
        aria_brand: "Gleanly Ana Sayfa",
        aria_nav: "Ana Menü",
        aria_lang: "Dil Seçimi",
        aria_menu_open: "Menüyü Aç",
        aria_menu_close: "Menüyü Kapat",
        aria_filter: "Atık Filtresi",
        hero_photo_alt: "Fındık harmanı ve patoz sonrası züruf",
        nav_how: "Nasıl Çalışır",
        nav_wastes: "Atık Türleri",
        nav_solutions: "Çözümlerimiz",
        nav_sim: "Simülasyon",
        nav_sources: "Kaynakça",
        nav_panel: "Operatör Paneli",
        nav_report: "Atık Bildir",
        hero_eyebrow: "İlk Kilometre Tarımsal Biyokütle Lojistiği • GSC 2026–27",
        hero_title: 'Tarladaki Atıktan <span class="hero-highlight">Temiz Enerjiye</span> ve Verimli Toprağa.',
        hero_desc: "Çiftçi uygulama indirmeden WhatsApp'tan bildirir; Gleanly gerçek köy yollarında rota çıkarır ve nem oranına göre biyokütleyi enerji santraline ya da komposta yönlendirir. İlk pilot: Ordu / Ünye, fındık zürufu.",
        hero_cta_panel: "Operatör Panelini Aç",
        hero_cta_farmer: "Çiftçi Bildirimi Yap",
        hero_cta_sim: "Döngü Simülasyonu →",
        hero_trust_1: "Uygulamasız WhatsApp kanalı",
        hero_trust_2: "OSRM gerçek köy yolu rotası",
        hero_trust_3: "Şeffaf IPCC 2006 etki hesabı",
        hero_photo_tag: "İlk Pilot: Ordu / Ünye — Fındık Zürufu (Gapçuk)",
        hero_routing_title: "Nem Kuralıyla İkili Yönlendirme",
        route_energy_rule: "Nem ≤ %35",
        route_energy_title: "Biyokütle Santrali",
        route_energy_desc: "Çarşamba BES (27 MWe) kantar teslimi • 2.000 ₺/ton + KDV",
        route_compost_rule: "Nem > %35",
        route_compost_title: "Trichoderma Kompost",
        route_compost_desc: "Biyo-fermantasyon hattı • Dönüş seferinde çiftçiye ücretsiz",
        hero_card_note: "Tüm sayıların kaynağı açıkça belgelenmiştir.",
        hero_card_link: "Kaynakça ve Doğrulama ↗",

        wastes_kicker: "Kapsanan Biyokütle Kaynakları",
        wastes_title: "İlk Pilot Fındık Zürufu, Aynı Altyapıyla Tüm Tarımsal Atıklar",
        wastes_sub: "Tek atıkla başlayıp biyokütle tesislerinin talep ettiği tarımsal artıkları aynı ilk-kilometre lojistik motoruna bağlıyoruz.",
        filter_all: "Tümü (6)",
        filter_pilot: "Aktif Pilot (1)",
        filter_planned: "Faz 2 Planlı (5)",
        badge_pilot: "Aktif Pilot",
        badge_planned: "Faz 2 Planlı",

        kpi_title: "Doğrulanmış Veriler & Pilot Hedefleri",
        kpi_honest: "Pilot Öncesi Şeffaf Raporlama",
        kpi_1_num: "2.000 ₺/t",
        kpi_1_label: "Santral Alım Fiyatı (+ KDV)",
        kpi_1_sub: "Azami %35 nem, kantar teslim • Çarşamba BES yazışması (22 Ekim 2026)",
        kpi_2_num: "0,075 t CO₂e/t",
        kpi_2_label: "Önlenen Açık Yakma Emisyonu",
        kpi_2_sub: "IPCC 2006 / AR5 · yalnızca CH₄ + N₂O (biyojenik CO₂ hariç)",
        kpi_3_num: "%7,7 Daha Az km",
        kpi_3_label: "OSRM Gerçek Yol Sıralaması",
        kpi_3_sub: "6 demo köyde 157,0 km → 144,9 km (gerçek yakıt 2027 pilotunda ölçülecek)",
        kpi_footnote: "Üstteki değerler mevcut kaynaklara ve demo rotasına dayanır; saha pilotu (Ağustos 2027) tamamlanana kadar tüm tahminler açıkça etiketlenir.",
        kpi_footnote_link: "Doğrulama Tablosunu İncele ↗",

        pillars_kicker: "Neden Gleanly?",
        pillars_title: "Büyük Tesislerle Küçük Üretici Arasındaki Eksik Halka",
        pillars_sub: "Mevcut platformlar tam tır ve sanayi ölçeğinde çalışır; Gleanly tek şeritli köy yollarındaki ilk kilometre sorununu çözer.",
        p1_title: "Çiftçiye Sıfır Maliyet, Sıfır Uygulama",
        p1_desc: "Üretici yeni bir uygulama indirmez; patoz bittiğinde WhatsApp'tan konum ve çuval bildirir. Kapalı köy yolları rotada öne alınır.",
        p2_title: "Nem Bazlı Yönlendirme & Kompost Dönüşü",
        p2_desc: "Alıcı şartnamesine göre kuru yük santrale, ıslak yük kompost hattına gider. Araç köye kompostla döner, boş sefer azalır.",
        p3_title: "Sanayi Alıcılarına Düzenli & Şeffaf Tedarik",
        p3_desc: "Biyokütle santralleri ve sanayi tesisleri için nemi bilinen, izlenebilir ve hava durumuna göre öngörülebilen tarımsal hammadde akışı.",

        steps_kicker: "Nasıl Çalışır?",
        steps_title: "Harmandan Temiz Enerjiye 6 Adımlı Döngü",
        steps_sub: "Çiftçi bildirimi, hava durumu verisi ve gerçek yol rotalaması tek sistemde birleşir.",
        s1_t: "WhatsApp Bildirimi",
        s1_d: "Çiftçi patoz sonrası konum, çuval sayısı ve yol durumunu tek mesajla iletir.",
        s2_t: "Mikroklima & Risk Analizi",
        s2_d: "Open-Meteo verisiyle anlık sıcaklık/nem çekilir; çiftçiye külleme ve örtme uyarısı gider.",
        s3_t: "OSRM Rota Optimizasyonu",
        s3_d: "Kapalı köy yolları önceliklendirilerek gerçek asfalt/köy yolu geometrisiyle toplama sırası çıkarılır.",
        s4_t: "Toplama & Nem Ayrımı",
        s4_d: "Yük alıcının nem eşiğine göre (%35) santral kantarına veya kompost hattına yönlendirilir.",
        s5_t: "Kompost & Geri Dönüş",
        s5_d: "Islak züruf Trichoderma aktivatörüyle kompostlanır ve dönüş seferinde çiftçiye ulaştırılır.",
        s6_t: "Şeffaf Etki Raporu",
        s6_d: "Tonaj, mesafe ve IPCC 2006 tabanlı emisyon önleme verileri alıcı ve kurumlar için kayıt altına alınır.",

        cta_title: "Canlı Haritayı ve Çiftçi Akışını Şimdi Test Edin",
        cta_desc: "Ordu / Ünye demo verileriyle OSRM gerçek yol rotasını, WhatsApp bildirim simülatörünü ve döngü animasyonunu doğrudan tarayıcınızda deneyebilirsiniz.",
        cta_btn_1: "Operatör Panelini Aç",
        cta_btn_2: "Çiftçi Bildirimi Yap",

        footer_desc: "Tarımsal biyokütleyi açıkta yakılan bir atıktan temiz enerjiye ve komposta dönüştüren ilk-kilometre lojistik platformu.",
        footer_col_1: "Platform",
        footer_col_2: "Program & Pilot",
        footer_pilot_1: "İlk Pilot: Ordu / Ünye (Ağustos 2027)",
        footer_pilot_2: "Climathon 2026 • Siemens · YGA · UP School",
        footer_pilot_3: "Global Sustainability Challenge 2026–27",
        fab_label: "WhatsApp Bildirim Simülatörü"
    },
    en: {
        page_title: "Gleanly | Circular Resource Intelligence — Agricultural Biomass Logistics",
        aria_brand: "Gleanly Home",
        aria_nav: "Main Navigation",
        aria_lang: "Language Selection",
        aria_menu_open: "Open Menu",
        aria_menu_close: "Close Menu",
        aria_filter: "Waste Stream Filter",
        hero_photo_alt: "Hazelnut threshing floor and post-harvest husk",
        nav_how: "How It Works",
        nav_wastes: "Waste Streams",
        nav_solutions: "Solutions",
        nav_sim: "Simulation",
        nav_sources: "Sources",
        nav_panel: "Operator Console",
        nav_report: "Report Waste",
        hero_eyebrow: "First-Mile Agricultural Biomass Logistics • GSC 2026–27",
        hero_title: 'Turning Farm Waste into <span class="hero-highlight">Clean Energy</span> and Living Soil.',
        hero_desc: "Farmers report harvest residue on WhatsApp with zero app downloads; Gleanly routes trucks on real rural roads and splits loads by moisture between biomass power plants and composting. First pilot: hazelnut husk in Ordu / Ünye, Türkiye.",
        hero_cta_panel: "Open Operator Console",
        hero_cta_farmer: "Submit Farmer Report",
        hero_cta_sim: "Cycle Simulation →",
        hero_trust_1: "App-free WhatsApp channel",
        hero_trust_2: "OSRM real rural road routing",
        hero_trust_3: "Transparent IPCC 2006 accounting",
        hero_photo_tag: "First Pilot: Ordu / Ünye — Hazelnut Husk",
        hero_routing_title: "Moisture-Based Dual Routing",
        route_energy_rule: "Moisture ≤ 35%",
        route_energy_title: "Biomass Power Plant",
        route_energy_desc: "Çarşamba Biomass Plant (27 MWe) weighbridge • 2,000 ₺/t + VAT",
        route_compost_rule: "Moisture > 35%",
        route_compost_title: "Trichoderma Compost",
        route_compost_desc: "Bio-fermentation line • Returned free to farmers on backhaul",
        hero_card_note: "Every figure is backed by open verification.",
        hero_card_link: "Sources & Verification ↗",

        wastes_kicker: "Supported Biomass Streams",
        wastes_title: "Starting with Hazelnut Husk, Built for All Agricultural Residues",
        wastes_sub: "We start focused on one high-impact basin and scale the same first-mile logistics engine to the exact feedstocks industrial buyers demand.",
        filter_all: "All (6)",
        filter_pilot: "Active Pilot (1)",
        filter_planned: "Phase 2 Planned (5)",
        badge_pilot: "Active Pilot",
        badge_planned: "Phase 2 Planned",

        kpi_title: "Verified Figures & Pilot Targets",
        kpi_honest: "Transparent Pre-Pilot Reporting",
        kpi_1_num: "2,000 ₺/t",
        kpi_1_label: "Plant Intake Price (+ VAT)",
        kpi_1_sub: "Max 35% moisture, weighbridge delivery • Plant correspondence (Oct 22, 2026)",
        kpi_2_num: "0.075 t CO₂e/t",
        kpi_2_label: "Avoided Open-Burning Emissions",
        kpi_2_sub: "IPCC 2006 / AR5 · CH₄ + N₂O only (biogenic CO₂ excluded)",
        kpi_3_num: "7.7% Shorter",
        kpi_3_label: "OSRM Real-Road Sequencing",
        kpi_3_sub: "157.0 km → 144.9 km across 6 demo villages (real fuel measured in 2027 pilot)",
        kpi_footnote: "Figures above reflect documented correspondence and demo-route modeling; every assumption is explicitly labeled until measured in the Aug 2027 field pilot.",
        kpi_footnote_link: "View Verification Table ↗",

        pillars_kicker: "Why Gleanly?",
        pillars_title: "The Missing First-Mile Link Between Smallholders and Industry",
        pillars_sub: "Existing biomass traders operate at full-truckload industrial scale; Gleanly aggregates fragmented residue directly from single-lane village roads.",
        p1_title: "Zero Cost & Zero Apps for Farmers",
        p1_desc: "No new app to install—farmers send one WhatsApp message after threshing. Blocked single-lane village roads are prioritized automatically.",
        p2_title: "Moisture-Rule Routing & Compost Backhaul",
        p2_desc: "Dry loads go to the power plant; wet loads go to Trichoderma composting. Trucks return with compost, reducing empty backhauls.",
        p3_title: "Reliable, Traceable Feedstock for Buyers",
        p3_desc: "Moisture-screened, traceable agricultural biomass with weather-informed volume visibility for power plants and industrial boilers.",

        steps_kicker: "How It Works",
        steps_title: "6-Step Circular Loop from Threshing Floor to Clean Energy",
        steps_sub: "Farmer messaging, live weather data, and real-road dispatch unified in one workflow.",
        s1_t: "WhatsApp Reporting",
        s1_d: "Farmers share location, sack count, and road blockage status in a single message.",
        s2_t: "Microclimate & Risk Check",
        s2_d: "Live Open-Meteo temperature and humidity trigger powdery mildew and covering guidance.",
        s3_t: "OSRM Route Optimization",
        s3_d: "Blocked village roads are prioritized along real asphalt and rural road geometry.",
        s4_t: "Collection & Moisture Split",
        s4_d: "Loads are routed to the plant weighbridge (≤35% moisture) or composting (>35%).",
        s5_t: "Compost & Backhaul Return",
        s5_d: "Wet husks are composted with Trichoderma and delivered back to farmers on return trips.",
        s6_t: "Transparent Impact Ledger",
        s6_d: "Tonnage, distance, and IPCC 2006 emission reductions are logged for buyers and partners.",

        cta_title: "Explore the Live Map & Farmer Workflow Now",
        cta_desc: "Test the OSRM real-road routing console, WhatsApp reporting simulator, and interactive circular simulation with Ordu / Ünye demo data.",
        cta_btn_1: "Open Operator Console",
        cta_btn_2: "Submit Farmer Report",

        footer_desc: "First-mile circular logistics platform turning open-burned agricultural residue into clean energy and compost.",
        footer_col_1: "Platform",
        footer_col_2: "Program & Pilot",
        footer_pilot_1: "First Pilot: Ordu / Ünye (August 2027)",
        footer_pilot_2: "Climathon 2026 • Siemens · YGA · UP School",
        footer_pilot_3: "Global Sustainability Challenge 2026–27",
        fab_label: "WhatsApp Report Simulator"
    }
};

const WASTE_ITEMS = [
    {
        id: "hazelnut-husk",
        status: "pilot",
        form: "sack",
        maxMoisture: 35,
        panelLink: "panel.html",
        img: "assets/faq/faq1_patoz.jpg",
        tr: {
            cat: "Tarımsal Atık • Karadeniz",
            name: "Fındık Zürufu (Gapçuk)",
            specs: ["Azami Nem ≤ %35", "Çuval / Dökme", "Çarşamba BES (27 MWe)", "2.000 ₺/t + KDV"]
        },
        en: {
            cat: "Agricultural Residue • Black Sea",
            name: "Hazelnut Husk (Gapçuk)",
            specs: ["Max Moisture ≤ 35%", "Sack / Bulk", "Çarşamba Plant (27 MWe)", "2,000 ₺/t + VAT"]
        }
    },
    {
        id: "olive-pomace",
        status: "planned",
        form: "bigbag",
        maxMoisture: 25,
        panelLink: "panel.html",
        img: "assets/biomass/olive-pomace.jpg",
        tr: {
            cat: "Tarımsal Atık • Ege & Akdeniz",
            name: "Zeytin Pirinası & Çekirdeği",
            specs: ["4.000–4.500 kcal/kg", "Azami Nem ≤ %25", "Big Bag / Dökme", "Ersis · Komoliva · HRC"]
        },
        en: {
            cat: "Agricultural Residue • Aegean & Med.",
            name: "Olive Pomace & Pit",
            specs: ["4,000–4,500 kcal/kg", "Max Moisture ≤ 25%", "Big Bag / Bulk", "Ersis · Komoliva · HRC"]
        }
    },
    {
        id: "corn-stalk",
        status: "planned",
        form: "bale",
        maxMoisture: 22,
        panelLink: "panel.html",
        img: "assets/biomass/corn-stalk.jpg",
        tr: {
            cat: "Tarla Artığı • Çukurova & İç Anadolu",
            name: "Mısır Sapı & Saman",
            specs: ["Büyük Balya", "Azami Nem ≤ %22", "Yüksek Hacim", "BES & Çimento Tesisleri"]
        },
        en: {
            cat: "Field Residue • Çukurova & Central",
            name: "Corn Stalk & Straw",
            specs: ["Big Bale", "Max Moisture ≤ 22%", "High Volume", "Biomass & Cement Plants"]
        }
    },
    {
        id: "nut-shells",
        status: "planned",
        form: "sack",
        maxMoisture: 18,
        panelLink: "panel.html",
        icon: "layers",
        tr: {
            cat: "Kabuklu Ürünler • Türkiye Geneli",
            name: "Fındık, Ceviz & Badem Kabuğu",
            specs: ["> 4.000 kcal/kg", "Azami Nem ≤ %18", "Düşük Kül", "Sanayi & Sera Yakıtı"]
        },
        en: {
            cat: "Nut Shells • Nationwide",
            name: "Hazelnut, Walnut & Almond Shell",
            specs: ["> 4,000 kcal/kg", "Max Moisture ≤ 18%", "Low Ash", "Industrial & Greenhouse Fuel"]
        }
    },
    {
        id: "pruning",
        status: "planned",
        form: "chips",
        maxMoisture: 30,
        panelLink: "panel.html",
        img: "assets/faq/faq5_kompost.jpg",
        tr: {
            cat: "Bahçe Artığı • 4 Mevsim",
            name: "Meyve Bahçesi Budama Artığı",
            specs: ["Mobil Kırma / Cips", "Azami Nem ≤ %30", "Kış Dönemi", "Mevsimsellik Dengeleyici"]
        },
        en: {
            cat: "Orchard Residue • Off-Season",
            name: "Orchard Pruning Wood",
            specs: ["Mobile Chipping", "Max Moisture ≤ 30%", "Winter Season", "Seasonality Balancer"]
        }
    },
    {
        id: "sunflower-cotton",
        status: "planned",
        form: "bale",
        maxMoisture: 25,
        panelLink: "panel.html",
        icon: "sun",
        tr: {
            cat: "Tarla Artığı • Trakya & Ege",
            name: "Ayçiçek & Pamuk Sapı",
            specs: ["Büyük Balya / Kırılmış", "Azami Nem ≤ %25", "Sonbahar Hasadı", "Bölgesel Biyokütle Alıcıları"]
        },
        en: {
            cat: "Field Residue • Thrace & Aegean",
            name: "Sunflower & Cotton Stalk",
            specs: ["Big Bale / Shredded", "Max Moisture ≤ 25%", "Autumn Harvest", "Regional Biomass Buyers"]
        }
    }
];

let currentLang = localStorage.getItem('gleanly_lang') || 'tr';
let currentFilter = 'all';
let selectedWasteId = null;
let searchQuery = '';
let selectedForm = 'all';
let maxMoistureFilter = 100;

function getIconSvg(name) {
    const map = {
        droplet: '<svg class="ico ico-lg" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path></svg>',
        wheat: '<svg class="ico ico-lg" aria-hidden="true" viewBox="0 0 24 24"><path d="M2 22 16 8"></path><path d="M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"></path><path d="M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"></path><path d="M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"></path></svg>',
        layers: '<svg class="ico ico-lg" aria-hidden="true" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>',
        scissors: '<svg class="ico ico-lg" aria-hidden="true" viewBox="0 0 24 24"><circle cx="6" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><line x1="20" y1="4" x2="8.12" y2="15.88"></line><line x1="14.47" y1="14.48" x2="20" y2="20"></line><line x1="8.12" y1="8.12" x2="12" y2="12"></line></svg>',
        sun: '<svg class="ico ico-lg" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line></svg>'
    };
    return map[name] || map.layers;
}

function renderWasteStripAndCatalog() {
    const strip = document.getElementById('waste-strip');
    const list = document.getElementById('catalog-list');
    const dict = LANDING_I18N[currentLang] || LANDING_I18N.tr;

    if (strip) {
        strip.innerHTML = WASTE_ITEMS.map(item => {
            const loc = item[currentLang] || item.tr;
            const thumb = item.img
                ? `<img src="${item.img}" alt="" loading="lazy">`
                : getIconSvg(item.icon);
            const badgeText = item.status === 'pilot' ? dict.badge_pilot : dict.badge_planned;
            const isSelected = selectedWasteId === item.id;
            return `
                <button type="button" class="waste-circle-item ${item.status} ${isSelected ? 'active' : ''}" data-waste-id="${item.id}" aria-pressed="${isSelected}">
                    <div class="waste-thumb">${thumb}</div>
                    <div class="waste-circle-name">${loc.name}</div>
                    <span class="status-tag ${item.status}">${badgeText}</span>
                </button>
            `;
        }).join('');

        strip.querySelectorAll('.waste-circle-item').forEach(btn => {
            btn.addEventListener('click', () => {
                const clickedId = btn.getAttribute('data-waste-id');
                if (selectedWasteId === clickedId) {
                    selectedWasteId = null;
                    setFilter('all');
                } else {
                    selectedWasteId = clickedId;
                    currentFilter = 'all';
                    syncFilterPills();
                    renderWasteStripAndCatalog();
                }
                document.getElementById('catalog-list')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
        });
    }

    if (list) {
        const q = searchQuery.trim().toLowerCase();
        const filtered = WASTE_ITEMS.filter(i => {
            if (selectedWasteId && i.id !== selectedWasteId) return false;
            if (!selectedWasteId && currentFilter !== 'all' && i.status !== currentFilter) return false;
            if (selectedForm !== 'all' && i.form !== selectedForm) return false;
            if (i.maxMoisture > maxMoistureFilter) return false;
            if (q) {
                const loc = i[currentLang] || i.tr;
                const hay = `${loc.name} ${loc.cat} ${loc.specs.join(' ')}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        const countEl = document.getElementById('catalog-count');
        if (countEl) {
            countEl.textContent = currentLang === 'en'
                ? `${filtered.length} waste stream${filtered.length === 1 ? '' : 's'} shown`
                : `${filtered.length} atık akışı listeleniyor`;
        }

        const ctaLabel = currentLang === 'en' ? 'Inspect in Operator Console →' : 'Operatör Panelinde İncele →';
        list.innerHTML = filtered.length === 0
            ? `<p style="grid-column:1/-1; color:var(--g-muted); text-align:center; padding:24px;">${currentLang === 'en' ? 'No matching biomass stream found for these filters.' : 'Seçili filtrelere uygun biyokütle akışı bulunamadı.'}</p>`
            : filtered.map(item => {
                const loc = item[currentLang] || item.tr;
                const thumb = item.img
                    ? `<img src="${item.img}" alt="${loc.name}" loading="lazy">`
                    : getIconSvg(item.icon);
                const badgeText = item.status === 'pilot' ? dict.badge_pilot : dict.badge_planned;
                return `
                    <article class="catalog-card">
                        <div class="waste-thumb" style="width:68px; height:68px;">${thumb}</div>
                        <div class="catalog-card-body">
                            <div class="catalog-card-top">
                                <span class="catalog-cat">${loc.cat}</span>
                                <span class="status-tag ${item.status}">${badgeText}</span>
                            </div>
                            <h3>${loc.name}</h3>
                            <div class="catalog-specs">
                                ${loc.specs.map(s => `<span>${s}</span>`).join('')}
                            </div>
                            <a href="${item.panelLink || 'panel.html'}" class="catalog-card-action">${ctaLabel}</a>
                        </div>
                    </article>
                `;
            }).join('');
    }
}

function syncFilterPills() {
    document.querySelectorAll('.filter-pill').forEach(btn => {
        const isActive = !selectedWasteId && btn.getAttribute('data-filter') === currentFilter;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
    });
}

function setFilter(filter) {
    selectedWasteId = null;
    currentFilter = filter;
    syncFilterPills();
    renderWasteStripAndCatalog();
}

function setMobileMenuOpen(open) {
    const burger = document.getElementById('nav-hamburger');
    const mobileMenu = document.getElementById('mobile-menu');
    const dict = LANDING_I18N[currentLang] || LANDING_I18N.tr;
    if (!burger || !mobileMenu) return;

    mobileMenu.hidden = !open;
    mobileMenu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? dict.aria_menu_close : dict.aria_menu_open);
}

function applyLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'tr';
    localStorage.setItem('gleanly_lang', currentLang);
    document.documentElement.lang = currentLang;

    document.querySelectorAll('[data-lang-btn]').forEach(btn => {
        const isActive = btn.getAttribute('data-lang-btn') === currentLang;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
    });

    const dict = LANDING_I18N[currentLang] || LANDING_I18N.tr;
    document.title = dict.page_title;

    const attrUpdates = [
        ['nav-brand-link', 'aria-label', dict.aria_brand],
        ['main-nav', 'aria-label', dict.aria_nav],
        ['lang-pill', 'aria-label', dict.aria_lang],
        ['filter-pills', 'aria-label', dict.aria_filter],
        ['fab-whatsapp', 'aria-label', dict.fab_label],
        ['hero-photo-img', 'alt', dict.hero_photo_alt]
    ];
    attrUpdates.forEach(([id, attr, val]) => {
        const el = document.getElementById(id);
        if (el && val) el.setAttribute(attr, val);
    });

    const burger = document.getElementById('nav-hamburger');
    if (burger) {
        const isOpen = burger.getAttribute('aria-expanded') === 'true';
        burger.setAttribute('aria-label', isOpen ? dict.aria_menu_close : dict.aria_menu_open);
    }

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

    renderWasteStripAndCatalog();
}

function initLanding() {
    // Language switcher
    document.querySelectorAll('[data-lang-btn]').forEach(btn => {
        btn.addEventListener('click', () => applyLanguage(btn.getAttribute('data-lang-btn')));
    });

    // Catalog filter pills
    document.querySelectorAll('.filter-pill').forEach(btn => {
        btn.addEventListener('click', () => setFilter(btn.getAttribute('data-filter')));
    });

    // B2B technical filters (search, delivery form, max moisture)
    const searchInput = document.getElementById('catalog-search');
    const formSel = document.getElementById('catalog-form-filter');
    const moistSel = document.getElementById('catalog-moisture-filter');
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            searchQuery = searchInput.value;
            selectedWasteId = null;
            syncFilterPills();
            renderWasteStripAndCatalog();
        });
    }
    if (formSel) {
        formSel.addEventListener('change', () => {
            selectedForm = formSel.value;
            selectedWasteId = null;
            syncFilterPills();
            renderWasteStripAndCatalog();
        });
    }
    if (moistSel) {
        moistSel.addEventListener('change', () => {
            maxMoistureFilter = parseInt(moistSel.value, 10) || 100;
            selectedWasteId = null;
            syncFilterPills();
            renderWasteStripAndCatalog();
        });
    }

    // Mobile nav toggle
    const burger = document.getElementById('nav-hamburger');
    const mobileMenu = document.getElementById('mobile-menu');
    if (burger && mobileMenu) {
        burger.addEventListener('click', () => {
            const isOpen = mobileMenu.classList.contains('open');
            setMobileMenuOpen(!isOpen);
        });
        mobileMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => setMobileMenuOpen(false));
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
                setMobileMenuOpen(false);
                burger.focus();
            }
        });
        window.addEventListener('resize', () => {
            if (window.innerWidth > 1024 && mobileMenu.classList.contains('open')) {
                setMobileMenuOpen(false);
            }
        });
    }

    applyLanguage(currentLang);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLanding);
} else {
    initLanding();
}
