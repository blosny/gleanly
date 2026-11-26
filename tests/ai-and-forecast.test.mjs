import test from 'node:test';
import assert from 'node:assert/strict';
import { WASTE_PROFILES, recommendBuyer } from '../src/js/data.js';
import { parseFarmerMessageLocal } from '../src/js/ai-assistant.js';
import { estimateBiomassMoisturePct, compute14DayForecast } from '../src/js/forecast.js';

test('WASTE_PROFILES defines 3 distinct agricultural biomass profiles with buyers and reports', () => {
    const keys = Object.keys(WASTE_PROFILES);
    assert.deepEqual(keys, ['hazelnut_husk', 'olive_pomace', 'corn_stalk']);
    for (const k of keys) {
        const p = WASTE_PROFILES[k];
        assert.ok(p.buyers.length >= 2, `${k} should have at least 2 buyers`);
        assert.ok(p.reports.length >= 4, `${k} should have demo reports`);
        assert.ok(p.kgPerUnit > 0);
    }
});

test('recommendBuyer picks power plant when dry and compost line when wet', () => {
    const profile = WASTE_PROFILES.hazelnut_husk;
    const dryPick = recommendBuyer(profile, 28);
    assert.equal(dryPick.id, 'carsamba_bes');

    const wetPick = recommendBuyer(profile, 44);
    assert.equal(wetPick.id, 'unye_compost');
});

test('parseFarmerMessageLocal extracts village, sacks, and road blockage from Turkish text', () => {
    const profile = WASTE_PROFILES.hazelnut_husk;
    const villages = profile.reports.map(r => r.village);
    const parsed = parseFarmerMessageLocal(
        'Selam, Yazkonağı köyünde patoz bitti 45 çuval gapçuk var tek şerit yol kapandı acil',
        villages,
        profile
    );
    assert.equal(parsed.village, 'Yazkonağı Köyü');
    assert.equal(parsed.units, 45);
    assert.equal(parsed.roadBlocked, true);
    assert.equal(parsed.intent, 'report');
    assert.ok(parsed.confidence >= 0.9);
});

test('parseFarmerMessageLocal converts tons to sacks accurately', () => {
    const profile = WASTE_PROFILES.hazelnut_husk;
    const parsed = parseFarmerMessageLocal('Tekkiraz 2 ton var avlu önünde', ['Tekkiraz Mahallesi'], profile);
    assert.equal(parsed.village, 'Tekkiraz Mahallesi');
    assert.equal(parsed.units, Math.round(2000 / 45));
    assert.equal(parsed.roadBlocked, false);
});

test('parseFarmerMessageLocal classifies questions with village name as question, not report', () => {
    const profile = WASTE_PROFILES.hazelnut_husk;
    const parsed = parseFarmerMessageLocal("Yazkonağı'na kamyon ne zaman gelir?", ['Yazkonağı Köyü'], profile);
    assert.equal(parsed.intent, 'question');
    assert.equal(parsed.unitsMatched, false);
});

test('parseFarmerMessageLocal ignores HH:MM time strings when extracting unit count', () => {
    const profile = WASTE_PROFILES.hazelnut_husk;
    const parsed = parseFarmerMessageLocal('Saat 14:30 patoz bitti', ['Yazkonağı Köyü'], profile);
    assert.equal(parsed.intent, 'harvest_confirm');
    assert.equal(parsed.unitsMatched, false);
});

test('compute14DayForecast splits dry and wet days using maxMoisturePct threshold', () => {
    const daily = {
        time: ['2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'],
        temperature_2m_max: [22, 21, 16, 15],
        relative_humidity_2m_mean: [55, 60, 88, 92],
        precipitation_sum: [0, 0, 8, 12]
    };
    const res = compute14DayForecast(daily, 10, 35);
    assert.equal(res.horizonDays, 4);
    assert.equal(res.dryDays, 2);
    assert.equal(res.wetDays, 2);
    assert.ok(res.dryTons > 0 && res.wetTons > 0);
    assert.equal(res.bestDryStreakDays, 2);
    assert.ok(estimateBiomassMoisturePct(55, 0) <= 35);
    assert.ok(estimateBiomassMoisturePct(90, 10) > 35);
});
