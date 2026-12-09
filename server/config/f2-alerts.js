/**
 * vitalCHECK — F2 « Auto-contrôle d'alerte » : configuration métier.
 *
 * Source : fiche F2 remplie par Cédric BONZI (IT-Finance), 13/11/2026,
 * « version de référence opérationnelle – novembre 2026 ». Validation finale (M. Ambrose) en attente.
 * Remplacer une valeur ici ne demande aucune modification de code.
 *
 * La gravité dépend de l'ampleur du signal : "critical" (critique), "moderate" (modérée), "low" (faible).
 * Les ratios sont des fractions (0.15 = 15 %), la part du premier client est en %.
 */

// "draft" : valeurs non validées. "pending-final" : fiche remplie, validation finale attendue. "validated".
const status = "pending-final";

// Ordre d'affichage à gravité égale
const ruleOrder = ["lowCash", "overdueReceivables", "salesDecline", "costsOutpaceSales", "clientDependency", "stockouts"];

const rules = {
	// Règle 1. M-1 comparé à la moyenne de M-3 et M-2.
	// Faible : baisse ponctuelle < 15 %. Modérée : > 15 %. Critique : > 25 % ou baisse continue sur 3 mois.
	salesDecline: { moderateDrop: 0.15, criticalDrop: 0.25 },
	// Règle 2. Dépenses plus rapides que les ventes (variation en %) sur M-3→M-2 et M-2→M-1.
	// Faible : un seul passage. Modérée : les 2 passages. Critique : dépenses en hausse et ventes en baisse au dernier passage.
	costsOutpaceSales: {},
	// Règle 3. Créances échues / ventes de M-1. Modérée : > 30 %. Critique : > 50 %.
	overdueReceivables: { moderateShare: 0.3, criticalShare: 0.5 },
	// Règle 4. Trésorerie / charges fixes mensuelles. Modérée : < 1 mois. Critique : < 0,5 mois.
	lowCash: { moderateMonths: 1, criticalMonths: 0.5 },
	// Règle 5. Part du premier client sur 12 mois. Modérée : > 40 %. Critique : > 60 %.
	clientDependency: { moderateShare: 40, criticalShare: 60 },
	// Règle 6. Ruptures significatives dans le mois. Modérée : 3–4. Critique : 5 ou plus, ou produit critique indisponible.
	// Seulement pour les activités avec un stock physique.
	stockouts: { moderateCount: 3, criticalCount: 5 },
};

const texts = {
	salesDecline: {
		title: { fr: "Ventes en baisse", en: "Falling sales" },
		causes: {
			fr: [
				"Baisse de fréquentation ou de commandes.",
				"Perte d'un client.",
				"Rupture de stock ou offre moins compétitive.",
				"Saisonnalité.",
			],
			en: ["Fewer visits or orders.", "Loss of a customer.", "Stock-outs or a less competitive offer.", "Seasonality."],
		},
		action: {
			fr: "Comparez vos ventes par produit, client et canal. Vérifiez les ruptures et les clients perdus, puis adaptez vos actions commerciales en tenant compte de la saisonnalité.",
			en: "Review sales by product, customer and channel, check stock-outs and lost customers, then adjust your sales actions while accounting for seasonality.",
		},
	},
	costsOutpaceSales: {
		title: { fr: "Dépenses plus rapides que les ventes", en: "Costs growing faster than sales" },
		causes: {
			fr: [
				"Hausse des prix d'achat, de l'énergie ou du transport.",
				"Achats urgents.",
				"Charges fixes non ajustées à la baisse d'activité.",
			],
			en: ["Higher purchase, energy or transport prices.", "Urgent purchases.", "Fixed costs not adjusted to lower activity."],
		},
		action: {
			fr: "Comparez les dépenses par catégorie et par unité d'activité. Identifiez les hausses récurrentes et contrôlez les achats et coûts qui n'apportent pas de valeur.",
			en: "Review costs by category and activity unit. Identify recurring increases and control purchases and costs that add no value.",
		},
	},
	overdueReceivables: {
		title: { fr: "Créances en retard élevées", en: "High overdue receivables" },
		causes: {
			fr: [
				"Relances tardives.",
				"Conditions de paiement trop longues.",
				"Factures contestées ou incomplètes.",
				"Forte concentration des débiteurs.",
			],
			en: ["Late follow-ups.", "Payment terms that are too long.", "Disputed or incomplete invoices.", "Debts concentrated on a few customers."],
		},
		action: {
			fr: "Établissez une balance âgée, relancez d'abord les créances anciennes et résolvez les litiges. Pour les nouveaux clients, définissez des acomptes et des limites d'encours.",
			en: "Prepare an ageing list, follow up the oldest receivables first and resolve disputes. For new customers, set deposits and credit limits.",
		},
		reference: {
			fr: "Repères ANSD 2024, délai moyen d'encaissement des clients : commerce 45 jours, industrie 70, services 120, BTP 240.",
			en: "ANSD 2024 benchmarks, average customer collection period: trade 45 days, industry 70, services 120, construction 240.",
		},
	},
	lowCash: {
		title: { fr: "Trésorerie trop basse", en: "Cash too low" },
		causes: {
			fr: [
				"Retards d'encaissement.",
				"Charges fixes élevées.",
				"Stocks immobilisés.",
				"Échéances concentrées ou investissements importants.",
			],
			en: ["Late customer payments.", "High fixed costs.", "Cash tied up in stock.", "Payments falling due together or large investments."],
		},
		action: {
			fr: "Préparez un plan de trésorerie à 8–13 semaines. Accélérez les encaissements, priorisez les paiements essentiels et négociez les échéances avant tout incident.",
			en: "Prepare an 8–13 week cash plan. Speed up collections, prioritize essential payments and negotiate due dates before any incident.",
		},
	},
	clientDependency: {
		title: { fr: "Client trop dominant", en: "One customer too dominant" },
		causes: {
			fr: [
				"Clientèle peu diversifiée.",
				"Dépendance à un contrat.",
				"Prospection irrégulière.",
				"Offre concentrée sur un donneur d'ordre.",
			],
			en: ["Few different customers.", "Dependence on one contract.", "Irregular prospecting.", "Offer focused on a single buyer."],
		},
		action: {
			fr: "Mesurez la part de vos cinq premiers clients et sécurisez les contrats existants. Développez de nouveaux comptes pour réduire progressivement cette dépendance.",
			en: "Measure the share of your five largest customers and secure current contracts. Develop new accounts to gradually reduce this dependence.",
		},
	},
	stockouts: {
		title: { fr: "Ruptures de stock répétées", en: "Repeated stock-outs" },
		causes: {
			fr: [
				"Seuils de réapprovisionnement absents.",
				"Retards fournisseurs.",
				"Dépendance à un fournisseur.",
				"Prévisions ou inventaires insuffisants.",
			],
			en: ["No reorder levels.", "Supplier delays.", "Dependence on one supplier.", "Insufficient forecasts or stock counts."],
		},
		action: {
			fr: "Identifiez les références et les causes des ruptures. Définissez des stocks minimums et sécurisez une solution alternative pour les produits critiques.",
			en: "Identify the items and causes of stock-outs. Set minimum stock levels and secure an alternative source for critical products.",
		},
	},
};

const messages = {
	noAlert: {
		fr: "Aucun signal d'alerte prioritaire n'a été détecté à partir des informations renseignées. Refaites le contrôle le mois prochain et mettez vos données à jour.",
		en: "No priority warning signal was detected from the information provided. Run the check again next month and update your data.",
	},
	reminderTitle: {
		fr: "vitalCHECK : prenez 2 minutes pour vérifier vos principaux signaux d'alerte.",
		en: "vitalCHECK: take 2 minutes to review your main warning signals.",
	},
	reminderDescription: {
		fr: "Ventes, dépenses, créances, trésorerie, premier client et ruptures de stock.",
		en: "Sales, expenses, receivables, cash, largest customer and stock-outs.",
	},
	consultant: {
		fr: "Cette alerte mérite une attention rapide. Échangez avec un consultant UBB pour analyser la situation et définir les prochaines actions.",
		en: "This warning requires prompt attention. Speak with a UBB consultant to review the situation and define next steps.",
	},
};

module.exports = { status, ruleOrder, rules, texts, messages };
