// Tests de la logique serveur F1 — lancer avec : npm run test:f1
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { preselectCategories, buildClientConfig, resolveSector, riskIndexes, availableCategories } = require("../utils/f1Losses");
const { hasActivePaidPlan } = require("../routes/f1");

const answer = (questionId, value) => ({ questionId, answer: value });

test("indice de risque : Oui 0 %, Partiellement 50 %, Non 100 %, moyenne des questions de la catégorie", () => {
	const answers = [answer("distribution_credit_1", 0), answer("distribution_credit_2", 2), answer("distribution_stock_4", 4)];
	const risk = riskIndexes("distribution", answers);
	assert.deepEqual(risk.unpaid, { index: 75, triggers: 2, answered: 2 });
	assert.deepEqual(risk.waste, { index: 0, triggers: 0, answered: 1 });
	assert.equal(risk.stockouts, null); // aucune question répondue
});

test("pré-sélection : les 3 catégories à l'indice de risque le plus élevé", () => {
	const answers = [
		answer("distribution_credit_1", 0),
		answer("distribution_credit_2", 0), // impayés : 100
		answer("distribution_stock_1", 4),
		answer("distribution_stock_3", 4),
		answer("distribution_digital_3", 4), // ruptures : 0
		answer("distribution_stock_4", 2),
		answer("distribution_stock_2", 2), // gaspillage : 50
		answer("distribution_stock_5", 4), // retards : 0
		answer("distribution_finance_4", 0),
		answer("distribution_finance_2", 2), // dépenses : 75
		answer("distribution_pilotage_1", 4),
		answer("distribution_pilotage_2", 4), // dépendance : 0
	];
	assert.deepEqual(preselectCategories("distribution", answers), ["unpaid", "avoidableExpenses", "waste"]);
});

test("catégorie sans question dans le questionnaire : masquée et non notée", () => {
	assert.deepEqual(availableCategories("agriculture"), ["waste", "avoidableExpenses", "clientDependency"]);
	assert.ok(!availableCategories("universal").includes("stockouts"));
	assert.ok(!availableCategories("export").includes("stockouts"));
	// sans réponses : ordre de la fiche, parmi les catégories disponibles
	assert.deepEqual(preselectCategories("universal", []), ["unpaid", "waste", "unbilledTime"]);
	const config = buildClientConfig({ questionnaireType: "agriculture", answers: [], isPaid: true });
	assert.deepEqual(Object.keys(config.categories), ["waste", "avoidableExpenses", "clientDependency"]);
});

test("secteur inconnu : questionnaire universel", () => {
	assert.equal(resolveSector("inconnu"), "universal");
	assert.equal(resolveSector("retail"), "retail");
});

test("repères ANSD : seulement pour les secteurs couverts", () => {
	assert.equal(buildClientConfig({ questionnaireType: "construction", answers: [], isPaid: false }).ansd.dso, 240);
	assert.equal(buildClientConfig({ questionnaireType: "retail", answers: [], isPaid: false }).ansd.dso, 45);
	assert.equal(buildClientConfig({ questionnaireType: "restaurant", answers: [], isPaid: false }).ansd, null);
	assert.equal(buildClientConfig({ questionnaireType: "universal", answers: [], isPaid: false }).ansd, null);
});

test("gratuit : les 3 catégories prioritaires sont offertes, les autres sans action, sans simulateur ni total", () => {
	const answers = [answer("v2_sales_2", 0)]; // dépendance : 100, puis ordre de la fiche
	const config = buildClientConfig({ questionnaireType: "universal", answers, isPaid: false });
	const offered = ["clientDependency", "unpaid", "waste"];
	assert.equal(config.access, "free");
	assert.deepEqual(config.preselected, offered);
	assert.deepEqual(config.unlocked, offered);
	for (const [id, category] of Object.entries(config.categories)) {
		assert.equal("action" in category, offered.includes(id), id);
	}
	assert.equal(config.simulator, false);
	assert.equal(config.showTotal, false);
});

test("abonné : toutes les catégories du questionnaire, actions de la fiche et simulateur", () => {
	const config = buildClientConfig({ questionnaireType: "retail", answers: [], isPaid: true });
	assert.deepEqual(config.unlocked, ["unpaid", "stockouts", "waste", "avoidableExpenses"]);
	assert.ok(Object.values(config.categories).every((c) => typeof c.action.fr === "string" && !c.action.fr.includes("VALIDER")));
	assert.equal(config.simulator, true);
	assert.equal(config.showTotal, true);
});

test("aucun taux inventé dans la configuration", () => {
	const raw = require("../config/f1-losses");
	assert.equal(raw.defaultRates, undefined);
	assert.equal(raw.defaultRevenueDerivations, undefined);
	assert.equal(raw.defaultFieldDefaults, undefined);
});

test("contrôle d'abonnement : même règle que checkSubscription('paid')", () => {
	const future = new Date(Date.now() + 86_400_000);
	const past = new Date(Date.now() - 86_400_000);
	assert.equal(hasActivePaidPlan(null), false);
	assert.equal(hasActivePaidPlan({ subscription: { status: "active", plan: "free" } }), false);
	assert.equal(hasActivePaidPlan({ subscription: { status: "active", plan: "premium", endDate: future } }), true);
	assert.equal(hasActivePaidPlan({ subscription: { status: "active", plan: "premium", endDate: past } }), false);
	assert.equal(hasActivePaidPlan({ subscription: { status: "expired", plan: "premium" } }), false);
	assert.equal(hasActivePaidPlan({ subscription: { status: "active", plan: "diagnostic", endDate: null } }), true);
	// l'abonnement de l'équipe prime sur celui de l'utilisateur
	assert.equal(
		hasActivePaidPlan({ team: { subscription: { status: "expired", plan: "premium" } }, subscription: { status: "active", plan: "premium" } }),
		false,
	);
});
