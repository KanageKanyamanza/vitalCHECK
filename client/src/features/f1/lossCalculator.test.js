// Tests du module de calcul F1 (formules de la fiche F1, partie C) — lancer avec : npm run test:f1
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
	computeCategory,
	totalAnnualLoss,
	hasAnnualLoss,
	sortResults,
	simulatedGain,
	totalSimulatedGain,
	roundDisplay,
	formatFcfa,
} from "./lossCalculator.js";

const require = createRequire(import.meta.url);
const { buildClientConfig } = require("../../../../server/utils/f1Losses.js");

// Configuration réelle, avec toutes les catégories (questionnaire distribution, abonné)
const answers = [
	{ questionId: "distribution_credit_1", answer: 0 },
	{ questionId: "distribution_credit_2", answer: 2 },
];
const config = {
	...buildClientConfig({ questionnaireType: "distribution", answers, isPaid: true }),
	categories: buildClientConfig({ questionnaireType: "construction", answers: [], isPaid: true }).categories,
};
config.categories = { ...config.categories, ...buildClientConfig({ questionnaireType: "universal", answers: [], isPaid: true }).categories };
config.categories.clientDependency = buildClientConfig({ questionnaireType: "distribution", answers: [], isPaid: true }).categories.clientDependency;

const inputs = (values = {}, unknown = {}) => ({ values, unknown });

test("impayés : 2 400 000 × 15 % + 2 400 000 × 1,5 %/mois × 3 mois = 468 000 FCFA, coût des impayés actuels", () => {
	const r = computeCategory("unpaid", inputs({ unpaidAmount: 2_400_000, monthsLate: 3, nonRecoveryRate: 15, financingRate: 1.5 }), config);
	assert.equal(r.status, "amount");
	assert.equal(r.measure, "loss");
	assert.equal(r.period, "current");
	assert.equal(Math.round(r.amount), 468_000);
	assert.equal(r.confidence, "high");
});

test("impayés sans aucun taux connu : aucun taux inventé, montant exposé seulement", () => {
	const r = computeCategory(
		"unpaid",
		inputs({ unpaidAmount: 2_400_000, monthsLate: 3 }, { nonRecoveryRate: true, financingRate: true }),
		config,
	);
	assert.equal(r.measure, "exposure");
	assert.equal(r.amount, 2_400_000);
	assert.equal(r.confidence, "medium");
});

test("impayés avec un seul taux : seule la partie connue est calculée, confiance moyenne", () => {
	const r = computeCategory(
		"unpaid",
		inputs({ unpaidAmount: 1_000_000, monthsLate: 2, financingRate: 2 }, { nonRecoveryRate: true }),
		config,
	);
	assert.equal(r.measure, "loss");
	assert.equal(r.amount, 40_000);
	assert.equal(r.confidence, "medium");
});

test("ruptures : 100 000 FCFA/jour × 4 jours × 25 % = 100 000 FCFA, sans annualisation", () => {
	const r = computeCategory("stockouts", inputs({ stockoutDays: 4, dailySales: 100_000, marginRate: 25 }), config);
	assert.equal(r.amount, 100_000);
	assert.equal(r.exposure, 400_000);
	assert.equal(r.period, "observed");
});

test("ruptures sans marge connue : exposition des ventes seulement", () => {
	const r = computeCategory("stockouts", inputs({ stockoutDays: 4, dailySales: 100_000 }, { marginRate: true }), config);
	assert.equal(r.measure, "exposure");
	assert.equal(r.amount, 400_000);
});

test("gaspillage, temps non facturé, dépenses évitables : donnée mensuelle × 12", () => {
	assert.equal(computeCategory("waste", inputs({ wasteValue: 50_000 }), config).amount, 600_000);
	assert.equal(computeCategory("unbilledTime", inputs({ unbilledHours: 10, hourlyRate: 5_000 }), config).amount, 600_000);
	assert.equal(computeCategory("avoidableExpenses", inputs({ avoidableAmount: 30_000 }), config).amount, 360_000);
});

test("retards : exposition = commandes × valeur ; manque à gagner = exposition × taux d'annulation observé", () => {
	const withRate = computeCategory("lateDeliveries", inputs({ lateOrders: 5, orderValue: 200_000, cancellationRate: 20 }), config);
	assert.equal(withRate.measure, "loss");
	assert.equal(withRate.amount, 200_000);
	const withoutRate = computeCategory("lateDeliveries", inputs({ lateOrders: 5, orderValue: 200_000 }, { cancellationRate: true }), config);
	assert.equal(withoutRate.measure, "exposure");
	assert.equal(withoutRate.amount, 1_000_000);
});

test("dépendance : CA × part × 12, montant exposé et non une perte", () => {
	const r = computeCategory("clientDependency", inputs({ monthlyRevenue: 1_000_000, topClientShare: 40 }), config);
	assert.equal(Math.round(r.amount), 4_800_000);
	assert.equal(r.measure, "exposure");
	assert.equal(simulatedGain(r, 50), null);
});

test("chiffre indispensable inconnu : aucun montant fictif, indice de risque issu des réponses", () => {
	const r = computeCategory("unpaid", inputs({ monthsLate: 3 }, { unpaidAmount: true }), config);
	assert.equal(r.status, "risk");
	assert.equal(r.amount, null);
	assert.equal(r.confidence, "indicative");
	assert.deepEqual(r.risk, { index: 75, triggers: 2, answered: 2 });
});

test("le total n'additionne que les pertes annuelles", () => {
	const results = [
		computeCategory("unpaid", inputs({ unpaidAmount: 2_400_000, monthsLate: 3, nonRecoveryRate: 15, financingRate: 1.5 }), config),
		computeCategory("waste", inputs({ wasteValue: 50_000 }), config),
		computeCategory("avoidableExpenses", inputs({ avoidableAmount: 30_000 }), config),
		computeCategory("stockouts", inputs({ stockoutDays: 4, dailySales: 100_000, marginRate: 25 }), config),
		computeCategory("clientDependency", inputs({ monthlyRevenue: 1_000_000, topClientShare: 40 }), config),
	];
	assert.equal(totalAnnualLoss(results), 960_000);
});

test("sans perte annuelle chiffrée, pas de total affiché (pas de « 0 FCFA par an »)", () => {
	const results = [
		computeCategory("unpaid", inputs({ unpaidAmount: 2_400_000, monthsLate: 3, nonRecoveryRate: 15, financingRate: 1.5 }), config),
		computeCategory("clientDependency", inputs({ monthlyRevenue: 1_000_000, topClientShare: 40 }), config),
	];
	assert.equal(hasAnnualLoss(results), false);
	assert.equal(hasAnnualLoss([...results, computeCategory("waste", inputs({ wasteValue: 50_000 }), config)]), true);
});

test("tri : montants du plus élevé au plus faible, puis indices de risque", () => {
	const sorted = sortResults([
		{ categoryId: "a", status: "amount", amount: 100 },
		{ categoryId: "b", status: "risk", risk: { index: 50 } },
		{ categoryId: "c", status: "amount", amount: 900 },
		{ categoryId: "d", status: "risk", risk: { index: 100 } },
	]);
	assert.deepEqual(sorted.map((r) => r.categoryId), ["c", "a", "d", "b"]);
});

test("simulateur : gain proportionnel sur les pertes, total sur les pertes annuelles seulement", () => {
	const waste = computeCategory("waste", inputs({ wasteValue: 50_000 }), config);
	const unpaid = computeCategory("unpaid", inputs({ unpaidAmount: 2_400_000, monthsLate: 3, nonRecoveryRate: 15, financingRate: 1.5 }), config);
	assert.equal(simulatedGain(waste, 50), 300_000);
	assert.equal(totalSimulatedGain([waste, unpaid], { waste: 50, unpaid: 100 }), 300_000);
});

test("affichage arrondi au millier, séparateur de milliers", () => {
	assert.equal(roundDisplay(467_600), 468_000);
	assert.equal(formatFcfa(2_400_000), "2 400 000 FCFA");
});
