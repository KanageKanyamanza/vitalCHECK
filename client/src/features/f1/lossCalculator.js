/**
 * F1 « Calculateur de pertes cachées » : module de calcul pur (aucun appel réseau, aucun stockage).
 * Formules de la fiche F1 (partie C). Aucun taux par défaut : un montant n'est produit qu'avec
 * les chiffres du dirigeant ; sans eux, la catégorie présente son indice de risque.
 *
 * inputs = {
 *   values:  { [fieldId]: number | null },   // chiffres saisis (taux en %, ex. 1.5)
 *   unknown: { [fieldId]: boolean },         // « Je ne sais pas »
 * }
 *
 * Résultat d'une catégorie :
 *   status  "amount" (montant calculé) | "risk" (indice de risque seulement)
 *   measure "loss" (perte ou manque à gagner) | "exposure" (montant exposé, pas une perte)
 *   period  "annual" | "observed" | "current" | "exposure" (repris de la configuration)
 *   confidence "high" (chiffres complets) | "medium" (un chiffre facultatif manque) | "indicative" (réponses seulement)
 */

import { formatNumber } from "../shared/format.js";

const MONTHS = 12;
const pct = (v) => v / 100;
const has = (v) => v != null;

/** Chaque formule reçoit les valeurs (null = inconnu pour un champ facultatif). */
const FORMULAS = {
	// Montant dû × taux de non-recouvrement + montant dû × coût du financement × mois de retard
	unpaid: ({ unpaidAmount: due, monthsLate, nonRecoveryRate, financingRate }) => {
		if (!has(nonRecoveryRate) && !has(financingRate)) return { measure: "exposure", amount: due, partial: true };
		let amount = 0;
		if (has(nonRecoveryRate)) amount += due * pct(nonRecoveryRate);
		if (has(financingRate)) amount += due * pct(financingRate) * monthsLate;
		return { measure: "loss", amount, partial: !has(nonRecoveryRate) || !has(financingRate) };
	},
	// Ventes moyennes/jour × jours de rupture × marge ; sans marge : exposition des ventes. Pas d'annualisation.
	stockouts: ({ dailySales, stockoutDays, marginRate }) => {
		const exposure = dailySales * stockoutDays;
		return has(marginRate)
			? { measure: "loss", amount: exposure * pct(marginRate), exposure, partial: false }
			: { measure: "exposure", amount: exposure, partial: true };
	},
	waste: ({ wasteValue }) => ({ measure: "loss", amount: wasteValue * MONTHS, partial: false }),
	unbilledTime: ({ unbilledHours, hourlyRate }) => ({ measure: "loss", amount: unbilledHours * hourlyRate * MONTHS, partial: false }),
	// Exposition = commandes en retard × valeur moyenne ; manque à gagner = exposition × taux d'annulation observé
	lateDeliveries: ({ lateOrders, orderValue, cancellationRate }) => {
		const exposure = lateOrders * orderValue;
		return has(cancellationRate)
			? { measure: "loss", amount: exposure * pct(cancellationRate), exposure, partial: false }
			: { measure: "exposure", amount: exposure, partial: true };
	},
	avoidableExpenses: ({ avoidableAmount }) => ({ measure: "loss", amount: avoidableAmount * MONTHS, partial: false }),
	// Montant exposé si ce client part, pas une perte
	clientDependency: ({ monthlyRevenue, topClientShare }) => ({
		measure: "exposure",
		amount: monthlyRevenue * pct(topClientShare) * MONTHS,
		partial: false,
	}),
};

const isNumber = (v) => typeof v === "number" && Number.isFinite(v);

/** Valeur saisie d'un champ, ou null (« Je ne sais pas » ou vide). */
export const fieldValue = (fieldId, inputs) => {
	if (inputs.unknown?.[fieldId]) return null;
	const value = inputs.values?.[fieldId];
	return isNumber(value) ? value : null;
};

/** Calcule une catégorie : montant si les chiffres indispensables sont connus, sinon indice de risque. */
export const computeCategory = (categoryId, inputs, config) => {
	const category = config.categories[categoryId];
	const fields = category.fields.map((f) => ({ id: f.id, type: f.type, optional: !!f.optional, value: fieldValue(f.id, inputs) }));
	const base = { categoryId, period: category.period, fields, risk: config.risk?.[categoryId] || null };

	if (fields.some((f) => !f.optional && f.value === null)) {
		return { ...base, status: "risk", measure: null, amount: null, confidence: "indicative" };
	}

	const values = Object.fromEntries(fields.map((f) => [f.id, f.value]));
	const { measure, amount, exposure, partial } = FORMULAS[categoryId](values);
	return { ...base, status: "amount", measure, amount, exposure: exposure ?? null, confidence: partial ? "medium" : "high" };
};

/** Total : seules les pertes annuelles (données mensuelles × 12). Impayés, jours observés et expositions restent à part. */
/** Vrai si au moins une perte annuelle est chiffrée : sinon le total (0 FCFA) n'a pas de sens et n'est pas affiché. */
export const hasAnnualLoss = (results) =>
	results.some((r) => r.status === "amount" && r.measure === "loss" && r.period === "annual");

export const totalAnnualLoss = (results) =>
	results
		.filter((r) => r.status === "amount" && r.measure === "loss" && r.period === "annual")
		.reduce((sum, r) => sum + r.amount, 0);

/** Montants d'abord (du plus élevé au plus faible), puis indices de risque (du plus élevé au plus faible). */
export const sortResults = (results) =>
	[...results].sort((a, b) => {
		if (a.status !== b.status) return a.status === "amount" ? -1 : 1;
		if (a.status === "amount") return b.amount - a.amount;
		return (b.risk?.index ?? -1) - (a.risk?.index ?? -1);
	});

/** Gain estimé pour une réduction de 0 à 100 %. Seulement pour une perte, jamais pour un montant exposé. */
export const simulatedGain = (result, reductionPercent) => {
	if (result.status !== "amount" || result.measure !== "loss") return null;
	return result.amount * (reductionPercent / 100);
};

export const totalSimulatedGain = (results, reductions) =>
	results
		.filter((r) => r.status === "amount" && r.measure === "loss" && r.period === "annual")
		.reduce((sum, r) => sum + simulatedGain(r, reductions[r.categoryId] || 0), 0);

/** Arrondi d'affichage au millier de FCFA (les calculs restent exacts). */
export const roundDisplay = (amount) => Math.round(amount / 1000) * 1000;

export { formatNumber };

/** 2 400 000 FCFA, arrondi au millier — espaces insécables entre les milliers. */
export const formatFcfa = (amount) => `${formatNumber(roundDisplay(amount))} FCFA`;
