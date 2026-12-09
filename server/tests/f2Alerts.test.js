// Tests de la configuration F2 (fiche F2, C. Bonzi, 13/11/2026) — lancer avec : npm run test:f2
const { test } = require("node:test");
const assert = require("node:assert/strict");
const config = require("../config/f2-alerts");

const RULES = ["salesDecline", "costsOutpaceSales", "overdueReceivables", "lowCash", "clientDependency", "stockouts"];

test("les 6 règles sont présentes et ordonnées", () => {
	assert.deepEqual([...config.ruleOrder].sort(), [...RULES].sort());
	for (const id of RULES) assert.ok(config.rules[id], id);
});

test("seuils de la fiche : modéré puis critique", () => {
	const r = config.rules;
	assert.deepEqual(r.salesDecline, { moderateDrop: 0.15, criticalDrop: 0.25 });
	assert.deepEqual(r.overdueReceivables, { moderateShare: 0.3, criticalShare: 0.5 });
	assert.deepEqual(r.lowCash, { moderateMonths: 1, criticalMonths: 0.5 });
	assert.deepEqual(r.clientDependency, { moderateShare: 40, criticalShare: 60 });
	assert.deepEqual(r.stockouts, { moderateCount: 3, criticalCount: 5 });
});

test("chaque règle a un titre, des causes et une action en FR et EN, sans texte provisoire", () => {
	for (const id of RULES) {
		const texts = config.texts[id];
		for (const lang of ["fr", "en"]) {
			assert.ok(texts.title[lang], `${id} title ${lang}`);
			assert.ok(Array.isArray(texts.causes[lang]) && texts.causes[lang].length >= 2, `${id} causes ${lang}`);
			assert.ok(texts.action[lang], `${id} action ${lang}`);
		}
		assert.ok(!JSON.stringify(texts).includes("VALIDER"), id);
	}
});

test("messages : aucune alerte, rappel agenda, consultant, en FR et EN ; fiche en attente de validation finale", () => {
	for (const key of ["noAlert", "reminderTitle", "reminderDescription", "consultant"]) {
		assert.ok(config.messages[key].fr && config.messages[key].en, key);
	}
	assert.equal(config.status, "pending-final");
});
