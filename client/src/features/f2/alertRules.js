/**
 * F2 « Auto-contrôle d'alerte » : les 6 règles, en module pur (aucun appel réseau, aucun stockage).
 * Seuils et gravités lus dans la configuration servie par le serveur.
 *
 * figures = {
 *   sales:    [M-3, M-2, M-1],   // null = « Je ne sais pas »
 *   expenses: [M-3, M-2, M-1],
 *   overdueReceivables, cash, fixedCosts, stockouts, topClientShare   // null = « Je ne sais pas »
 *   criticalStockout: boolean   // un produit critique a manqué dans le mois
 * }
 * Chaque règle renvoie { ruleId, severity, status: "triggered" | "clear" | "unverified", facts } ;
 * la gravité dépend de l'ampleur du signal (seuils de la fiche F2).
 */

const SEVERITY_RANK = { critical: 0, moderate: 1, low: 2 };

const known = (...values) => values.every((v) => typeof v === "number" && Number.isFinite(v));
const change = (from, to) => (to - from) / from;

// Chaque contrôle renvoie null (non vérifiable) ou { severity: null | "low" | "moderate" | "critical", facts }.
// severity null = pas d'alerte. Seuils de la fiche F2 (configuration serveur).
const CHECKS = {
	// Règle 1 : M-1 comparé à la moyenne de M-3 et M-2, ou baisse continue sur les 3 mois
	salesDecline: (f, rule) => {
		const [m3, m2, m1] = f.sales;
		if (!known(m3, m2, m1)) return null;
		const continuous = m3 > m2 && m2 > m1;
		const average = (m3 + m2) / 2;
		const drop = average > 0 ? (average - m1) / average : 0;
		let severity = null;
		if (continuous || drop > rule.criticalDrop) severity = "critical";
		else if (drop > rule.moderateDrop) severity = "moderate";
		else if (drop > 0) severity = "low";
		return { severity, facts: { sales: [m3, m2, m1], continuous, average, drop } };
	},

	// Règle 2 : variation des dépenses supérieure à celle des ventes (en %, signe compris)
	costsOutpaceSales: (f) => {
		const [s3, s2, s1] = f.sales;
		const [e3, e2, e1] = f.expenses;
		if (!known(s3, s2, s1, e3, e2, e1)) return null;
		if ([s3, s2, e3, e2].some((v) => v === 0)) return null; // division impossible : non vérifiée
		const transitions = [
			{ from: 0, to: 1, sales: change(s3, s2), expenses: change(e3, e2) },
			{ from: 1, to: 2, sales: change(s2, s1), expenses: change(e2, e1) },
		];
		const outpacing = transitions.filter((t) => t.expenses > t.sales);
		const last = transitions[1];
		let severity = null;
		if (last.expenses > 0 && last.sales < 0) severity = "critical";
		else if (outpacing.length === 2) severity = "moderate";
		else if (outpacing.length === 1) severity = "low";
		return { severity, facts: { transitions } };
	},

	// Règle 3 : créances échues rapportées aux ventes de M-1
	overdueReceivables: (f, rule) => {
		const lastSales = f.sales[2];
		if (!known(f.overdueReceivables, lastSales) || lastSales === 0) return null;
		const share = f.overdueReceivables / lastSales;
		const severity = share > rule.criticalShare ? "critical" : share > rule.moderateShare ? "moderate" : null;
		return { severity, facts: { receivables: f.overdueReceivables, lastSales, share } };
	},

	// Règle 4 : trésorerie en mois de charges fixes
	lowCash: (f, rule) => {
		if (!known(f.cash, f.fixedCosts) || f.fixedCosts === 0) return null;
		const months = f.cash / f.fixedCosts;
		const severity = months < rule.criticalMonths ? "critical" : months < rule.moderateMonths ? "moderate" : null;
		return { severity, facts: { cash: f.cash, fixedCosts: f.fixedCosts, months } };
	},

	// Règle 5 : part du premier client sur 12 mois
	clientDependency: (f, rule) => {
		if (!known(f.topClientShare)) return null;
		const share = f.topClientShare;
		const severity = share > rule.criticalShare ? "critical" : share > rule.moderateShare ? "moderate" : null;
		return { severity, facts: { share } };
	},

	// Règle 6 : ruptures significatives dans le mois, ou produit critique indisponible
	stockouts: (f, rule) => {
		if (!known(f.stockouts)) return null;
		const critical = f.stockouts >= rule.criticalCount || f.criticalStockout === true;
		const severity = critical ? "critical" : f.stockouts >= rule.moderateCount ? "moderate" : null;
		return { severity, facts: { count: f.stockouts, criticalItem: f.criticalStockout === true } };
	},
};

/** Évalue les 6 règles, dans l'ordre de la configuration. */
export const evaluateRules = (figures, config) =>
	config.ruleOrder.map((ruleId) => {
		const outcome = CHECKS[ruleId](figures, config.rules[ruleId]);
		if (!outcome) return { ruleId, severity: null, status: "unverified", facts: null };
		return { ruleId, severity: outcome.severity, status: outcome.severity ? "triggered" : "clear", facts: outcome.facts };
	});

/** Alertes déclenchées, de la plus grave à la moins grave (ordre de la configuration à gravité égale). */
export const triggeredAlerts = (results) =>
	results
		.filter((r) => r.status === "triggered")
		.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);

export const unverifiedRules = (results) => results.filter((r) => r.status === "unverified");

export const hasCritical = (results) => results.some((r) => r.status === "triggered" && r.severity === "critical");

/** Signe d'une variation pour choisir la phrase : -1 baisse, 0 stable, 1 hausse */
export const trend = (value) => (value > 0 ? 1 : value < 0 ? -1 : 0);

/**
 * Noms des 3 derniers mois complets [M-3, M-2, M-1] à partir d'une date,
 * avec une majuscule (« Août », « September »).
 */
export const lastThreeMonths = (date, lang) => {
	const format = new Intl.DateTimeFormat(lang === "en" ? "en-US" : "fr-FR", { month: "long" });
	return [3, 2, 1].map((back) => {
		const name = format.format(new Date(date.getFullYear(), date.getMonth() - back, 1));
		return name.charAt(0).toUpperCase() + name.slice(1);
	});
};
