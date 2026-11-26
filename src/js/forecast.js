/**
 * Gleanly - 14 Günlük Tonaj & Nem Tahmin Motoru
 * Open-Meteo 14 günlük hava tahminini kullanarak önümüzdeki 2 haftada
 * kuru yük (santral) ve ıslak yük (kompost/kurutma) ayrımını öngörür.
 * Not: Nem eşleştirme formülü saha pilotunda kalibre edilecek bir tahmin modelidir.
 */

/**
 * Günlük ortam nemi ve yağıştan tahmini yığın nem oranı (%) üretir (sezgisel model).
 */
export function estimateBiomassMoisturePct(ambientHumidityPct, precipMm) {
    // Temel varsayım: açıkta bekleyen biyokütle nemi ortam nemi + yağışa duyarlıdır
    let est = 14 + (ambientHumidityPct - 40) * 0.42;
    if (precipMm >= 5) est += 14;
    else if (precipMm >= 1) est += 7;
    else if (precipMm > 0) est += 3;
    return Math.round(Math.max(12, Math.min(65, est)));
}

/**
 * 14 günlük Open-Meteo günlük verisinden kuru/ıslak tonaj öngörüsü hesaplar.
 */
export function compute14DayForecast(dailyData, currentDailyTons = 9.9, maxMoisturePct = 35) {
    const dates = dailyData?.time || [];
    const hums = dailyData?.relative_humidity_2m_mean || [];
    const precips = dailyData?.precipitation_sum || [];
    const temps = dailyData?.temperature_2m_max || [];

    const days = [];
    let dryDays = 0;
    let wetDays = 0;
    let dryTons = 0;
    let wetTons = 0;
    let bestWindowCount = 0;
    let curStreak = 0;

    // 14 günlük hasat temposu varsayımı: mevcut günlük bildirimin %75'i günlük ortalama akış
    const projectedPerDayTons = Math.max(2, currentDailyTons * 0.75);

    for (let i = 0; i < dates.length; i++) {
        const hum = hums[i] ?? 72;
        const precip = precips[i] ?? 0;
        const tempMax = temps[i] ?? 20;
        const estMoisture = estimateBiomassMoisturePct(hum, precip);
        const routeTo = estMoisture <= maxMoisturePct ? 'energy' : 'compost';

        if (routeTo === 'energy') {
            dryDays++;
            dryTons += projectedPerDayTons;
            curStreak++;
            if (curStreak > bestWindowCount) bestWindowCount = curStreak;
        } else {
            wetDays++;
            wetTons += projectedPerDayTons;
            curStreak = 0;
        }

        days.push({
            date: dates[i],
            tempMax: Math.round(tempMax * 10) / 10,
            humidity: Math.round(hum),
            precipMm: Math.round(precip * 10) / 10,
            estMoisturePct: estMoisture,
            routeTo
        });
    }

    const totalTons = dryTons + wetTons;
    const avgMoisturePct = days.length > 0
        ? Math.round(days.reduce((a, d) => a + d.estMoisturePct, 0) / days.length)
        : maxMoisturePct;

    return {
        horizonDays: days.length,
        maxMoisturePct,
        totalProjectedTons: Math.round(totalTons * 10) / 10,
        dryTons: Math.round(dryTons * 10) / 10,
        wetTons: Math.round(wetTons * 10) / 10,
        dryDays,
        wetDays,
        avgMoisturePct,
        bestDryStreakDays: bestWindowCount,
        days
    };
}

/**
 * Open-Meteo 14 günlük tahminini canlı çeker; ağ hatasında mevsimsel yedek veri üretir.
 */
export async function fetch14DayForecast(lat, lon, currentDailyTons = 9.9, maxMoisturePct = 35, fetchImpl = globalThis.fetch) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,relative_humidity_2m_mean,precipitation_sum&forecast_days=14&timezone=Europe%2FIstanbul`;

    try {
        const res = await fetchImpl(url);
        if (res && res.ok) {
            const json = await res.json();
            if (json.daily && Array.isArray(json.daily.time) && json.daily.time.length > 0) {
                return {
                    ...compute14DayForecast(json.daily, currentDailyTons, maxMoisturePct),
                    isLive: true
                };
            }
        }
    } catch (err) {
        // Yedek veriye düş
    }

    // Yedek 14 günlük örnek veri
    const fallbackDaily = {
        time: Array.from({ length: 14 }, (_, i) => `Gün +${i + 1}`),
        temperature_2m_max: [21, 20, 19, 18, 17, 19, 22, 23, 21, 18, 17, 20, 21, 22],
        relative_humidity_2m_mean: [68, 72, 82, 86, 78, 65, 62, 64, 70, 84, 80, 69, 66, 65],
        precipitation_sum: [0, 0.4, 4.2, 8.5, 1.2, 0, 0, 0, 0.2, 6.0, 2.0, 0, 0, 0]
    };
    return {
        ...compute14DayForecast(fallbackDaily, currentDailyTons, maxMoisturePct),
        isLive: false
    };
}
