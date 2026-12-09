/**
 * vitalCHECK — F1 « Calculateur de pertes cachées » : configuration métier.
 *
 * Source : fiche F1 remplie par Cédric BONZI (IT-Finance), 13/11/2026,
 * « version de référence opérationnelle – novembre 2026 ». Validation finale (M. Ambrose) en attente.
 *
 * Principes de la fiche :
 * - aucun taux sectoriel inventé : non-recouvrement, coût du financement, marge et annulation
 *   viennent des chiffres du dirigeant ; sans eux, aucun montant n'est fabriqué ;
 * - sans chiffres, l'écran montre l'indice de risque issu des réponses (Oui 0 %, Partiellement 50 %,
 *   Non 100 %), les réponses qui l'ont déclenché et l'action recommandée ;
 * - les repères ANSD servent seulement à situer un délai, jamais dans une formule ;
 * - les montants exposés sont distingués des pertes ; pas d'annualisation sauf donnée mensuelle explicite.
 */

// "draft" : valeurs non validées. "pending-final" : fiche remplie, validation finale attendue.
// "validated" : validation finale faite. Un bandeau est affiché hors production tant que ce n'est pas "validated".
const status = "pending-final";

// Version gratuite : les 3 catégories à l'indice de risque le plus élevé. Le reste est réservé au Premium.
const freeAccess = { rule: "preselected", count: 3 };
const selectionSize = 3;

// Ordre de départage à indice égal (ordre de la fiche)
const categoryOrder = [
	"unpaid",
	"stockouts",
	"waste",
	"unbilledTime",
	"lateDeliveries",
	"avoidableExpenses",
	"clientDependency",
];

// Indice de risque d'une réponse (barème 0 / 2 / 4)
const answerRisk = { 4: 0, 2: 0.5, 0: 1 };

// Questions à sens inversé (« Oui » = comportement défavorable). Aucune dans les questionnaires actuels :
// toutes sont formulées comme des bonnes pratiques.
const invertedQuestions = [];

/**
 * Questions qui ouvrent chaque catégorie, par questionnaire (thèmes de la fiche, partie B).
 * Une catégorie sans question pertinente dans le questionnaire est masquée et non notée.
 */
const questionMap = {
	universal: {
		unpaid: ["v2_finance_2"],
		waste: ["v2_operations_2", "v2_operations_1"],
		unbilledTime: ["v2_operations_5", "v2_operations_4"],
		lateDeliveries: ["v2_operations_2", "v2_operations_3"],
		avoidableExpenses: ["v2_leadership_3", "v2_finance_1"],
		clientDependency: ["v2_sales_2"],
	},
	retail: {
		unpaid: ["retail_digital_4", "retail_finance_4"],
		stockouts: ["retail_stocks_1", "retail_stocks_5", "retail_stocks_3"],
		waste: ["retail_stocks_4", "retail_stocks_2"],
		avoidableExpenses: ["retail_finance_4", "retail_client_3"],
	},
	distribution: {
		unpaid: ["distribution_credit_1", "distribution_credit_2"],
		stockouts: ["distribution_stock_1", "distribution_stock_3", "distribution_digital_3"],
		waste: ["distribution_stock_4", "distribution_stock_2"],
		lateDeliveries: ["distribution_stock_5"],
		avoidableExpenses: ["distribution_finance_4", "distribution_finance_2"],
		clientDependency: ["distribution_pilotage_1", "distribution_pilotage_2"],
	},
	restaurant: {
		unpaid: ["resto_finance_1"],
		stockouts: ["resto_foodcost_4", "resto_foodcost_5"],
		waste: ["resto_foodcost_3", "resto_foodcost_1", "resto_hygiene_2"],
		lateDeliveries: ["resto_personnel_4"],
		avoidableExpenses: ["resto_foodcost_2", "resto_finance_4", "resto_pilotage_2"],
	},
	construction: {
		unpaid: ["construction_tresorerie_2", "construction_tresorerie_1"],
		stockouts: ["construction_approvisionnement_1", "construction_approvisionnement_2"],
		waste: ["construction_approvisionnement_5", "construction_qualite_2"],
		unbilledTime: ["construction_chantier_1", "construction_chiffrage_5"],
		lateDeliveries: ["construction_chantier_3", "construction_chantier_4"],
		avoidableExpenses: ["construction_chantier_2", "construction_approvisionnement_4", "construction_chiffrage_3"],
	},
	manufacturing: {
		unpaid: ["manufacturing_finance_4"],
		stockouts: ["manufacturing_maintenance_1", "manufacturing_maintenance_3"],
		waste: ["manufacturing_production_3", "manufacturing_production_2"],
		unbilledTime: ["manufacturing_production_1", "manufacturing_maintenance_4"],
		lateDeliveries: ["manufacturing_pilotage_1", "manufacturing_production_1"],
		avoidableExpenses: ["manufacturing_production_4", "manufacturing_finance_1"],
	},
	export: {
		unpaid: ["export_finance_2"],
		waste: ["export_conformite_4"],
		lateDeliveries: ["export_organisation_2", "export_logistique_1"],
		avoidableExpenses: ["export_logistique_5", "export_finance_4"],
		clientDependency: ["export_marches_3", "export_marches_2"],
	},
	agriculture: {
		waste: ["agri_production_4"],
		avoidableExpenses: ["agri_finance_2", "agri_production_4"],
		clientDependency: ["agri_marche_1", "agri_marche_2"],
	},
};

/**
 * Repères ANSD — BDEF 2024 (publication décembre 2025). Contexte uniquement, jamais dans un calcul :
 * le DSO n'est pas un taux de non-recouvrement, le DPO n'est pas une norme, la valeur ajoutée n'est pas une marge.
 * Restauration, export, agriculture et questionnaire général : pas de repère (proxy trop large selon la fiche).
 */
const ansd = {
	source: { fr: "ANSD, BDEF 2024 (publication décembre 2025)", en: "ANSD, BDEF 2024 (published December 2025)" },
	sectors: {
		trade: { label: { fr: "commerce", en: "trade" }, dso: 45, dpo: 93, obsolescence: 37.0, valueAdded: 32.3 },
		industry: { label: { fr: "industrie", en: "industry" }, dso: 70, dpo: 212, obsolescence: 38.2, valueAdded: 20.3 },
		services: { label: { fr: "services", en: "services" }, dso: 120, dpo: 374, obsolescence: 38.0, valueAdded: 38.4 },
		construction: { label: { fr: "BTP", en: "construction" }, dso: 240, dpo: 228, obsolescence: 42.7, valueAdded: 17.0 },
	},
	byQuestionnaire: { retail: "trade", distribution: "trade", manufacturing: "industry", construction: "construction" },
};

/**
 * Catégories.
 * field.optional : le dirigeant peut répondre « Je ne sais pas » sans bloquer le calcul (montant partiel).
 * Un champ non optionnel laissé en « Je ne sais pas » => pas de montant, indice de risque seulement.
 * period : "annual" (donnée mensuelle × 12, comptée dans le total), "observed" (jours ou commandes
 * observés, non annualisés), "current" (créances actuelles), "exposure" (montant exposé, pas une perte).
 */
const categories = {
	unpaid: {
		period: "current",
		fields: [
			{ id: "unpaidAmount", type: "money", label: { fr: "Montant des factures en retard de paiement", en: "Amount of overdue invoices" } },
			{ id: "monthsLate", type: "months", label: { fr: "Retard moyen de paiement", en: "Average payment delay" } },
			{
				id: "nonRecoveryRate",
				type: "percent",
				optional: true,
				label: { fr: "Part que vous pensez ne jamais récupérer", en: "Share you expect never to recover" },
			},
			{
				id: "financingRate",
				type: "percentMonth",
				optional: true,
				label: { fr: "Coût réel de votre financement (découvert, crédit), par mois", en: "Actual cost of your financing (overdraft, loan), per month" },
			},
		],
		title: { fr: "Impayés", en: "Unpaid invoices" },
		description: { fr: "L'argent que vos clients vous doivent et qui tarde à rentrer.", en: "Money your customers owe you that is slow to come in." },
		resultLabel: { fr: "Coût de vos impayés actuels", en: "Cost of your current unpaid invoices" },
		exposureLabel: { fr: "Montant de vos impayés exposé", en: "Unpaid amount at risk" },
		action: {
			fr: "Formalisez les échéances, suivez les factures échues et relancez les clients selon leur ancienneté. Vérifiez les acomptes et limites d'encours.",
			en: "Set clear payment terms, track overdue invoices and follow up according to ageing. Review deposits and customer credit limits.",
		},
	},
	stockouts: {
		period: "observed",
		fields: [
			{ id: "stockoutDays", type: "days", label: { fr: "Jours de rupture de stock observés", en: "Out-of-stock days observed" } },
			{ id: "dailySales", type: "money", label: { fr: "Ventes moyennes par jour des produits manquants", en: "Average daily sales of the missing products" } },
			{ id: "marginRate", type: "percent", optional: true, label: { fr: "Votre marge réelle sur ces produits", en: "Your actual margin on these products" } },
		],
		title: { fr: "Ruptures de stock", en: "Stock-outs" },
		description: { fr: "Les ventes perdues quand un produit manque.", en: "Sales lost when a product is missing." },
		resultLabel: { fr: "Manque à gagner estimé sur les jours observés", en: "Estimated lost profit over the days observed" },
		exposureLabel: { fr: "Ventes exposées sur les jours observés", en: "Sales at risk over the days observed" },
		action: {
			fr: "Définissez des seuils minimums, suivez la rotation des stocks et sécurisez les approvisionnements des références critiques.",
			en: "Set minimum stock levels, monitor inventory turnover and secure supplies for critical items.",
		},
	},
	waste: {
		period: "annual",
		fields: [
			{
				id: "wasteValue",
				type: "money",
				label: { fr: "Valeur perdue par mois, au prix d'achat (casse, périmés, rebuts)", en: "Value lost per month, at purchase price (breakage, expired goods, scrap)" },
			},
		],
		title: { fr: "Gaspillage", en: "Waste" },
		description: { fr: "Ce qui se perd, se casse ou se périme.", en: "What gets lost, broken or expires." },
		resultLabel: { fr: "Perte annuelle estimée", en: "Estimated annual loss" },
		action: {
			fr: "Identifiez les principales sources de pertes et suivez chaque semaine les quantités perdues et leur coût.",
			en: "Identify the main sources of waste and track lost quantities and their cost every week.",
		},
	},
	unbilledTime: {
		period: "annual",
		fields: [
			{ id: "unbilledHours", type: "hours", label: { fr: "Heures travaillées non facturées par mois", en: "Hours worked but not billed per month" } },
			{ id: "hourlyRate", type: "money", label: { fr: "Prix auquel vous facturez l'heure", en: "Price you bill per hour" } },
		],
		title: { fr: "Temps non facturé", en: "Unbilled time" },
		description: { fr: "Le travail fait pour vos clients mais jamais payé.", en: "Work done for customers but never paid for." },
		resultLabel: { fr: "Perte annuelle estimée", en: "Estimated annual loss" },
		action: {
			fr: "Comparez les heures prévues, réalisées et facturées. Traitez les temps d'arrêt et les tâches non valorisées.",
			en: "Compare planned, actual and billable hours. Address downtime and work that is not properly billed.",
		},
	},
	lateDeliveries: {
		period: "observed",
		fields: [
			{ id: "lateOrders", type: "count", label: { fr: "Commandes livrées en retard (sur la période observée)", en: "Orders delivered late (over the period observed)" } },
			{ id: "orderValue", type: "money", label: { fr: "Valeur moyenne d'une commande", en: "Average value of an order" } },
			{
				id: "cancellationRate",
				type: "percent",
				optional: true,
				label: { fr: "Part de ces commandes annulées par le client", en: "Share of these orders cancelled by the customer" },
			},
		],
		title: { fr: "Retards de livraison", en: "Late deliveries" },
		description: { fr: "Les commandes perdues parce qu'elles arrivent trop tard.", en: "Orders lost because they arrive too late." },
		resultLabel: { fr: "Manque à gagner estimé", en: "Estimated lost revenue" },
		exposureLabel: { fr: "Valeur des commandes en retard (exposition)", en: "Value of late orders (exposure)" },
		action: {
			fr: "Suivez les dates prévues et réelles, identifiez les causes des retards et sécurisez les étapes critiques.",
			en: "Track planned and actual dates, identify delay causes and secure critical project or delivery steps.",
		},
	},
	avoidableExpenses: {
		period: "annual",
		fields: [
			{
				id: "avoidableAmount",
				type: "money",
				label: { fr: "Dépenses évitables par mois (hors pertes de produits)", en: "Avoidable expenses per month (excluding product losses)" },
			},
		],
		title: { fr: "Dépenses évitables", en: "Avoidable expenses" },
		description: { fr: "Les achats d'urgence, abonnements oubliés et frais inutiles.", en: "Rush purchases, forgotten subscriptions and needless fees." },
		resultLabel: { fr: "Perte annuelle estimée", en: "Estimated annual loss" },
		action: {
			fr: "Comparez les dépenses aux ventes et au budget. Corrigez en priorité les coûts récurrents qui augmentent sans gain d'activité.",
			en: "Compare expenses with sales and budget. Prioritize recurring costs that rise without increasing activity.",
		},
	},
	clientDependency: {
		period: "exposure",
		fields: [
			{ id: "monthlyRevenue", type: "money", label: { fr: "Chiffre d'affaires mensuel", en: "Monthly revenue" } },
			{ id: "topClientShare", type: "percent", label: { fr: "Part de votre plus gros client dans vos ventes (12 mois)", en: "Share of your largest customer in your sales (12 months)" } },
		],
		title: { fr: "Dépendance à un client", en: "Dependence on one customer" },
		description: { fr: "Ce que vous risquez si votre plus gros client s'en va.", en: "What you risk if your biggest customer leaves." },
		resultLabel: { fr: "Montant exposé si ce client part", en: "Amount at risk if this customer leaves" },
		// Repère IFRS 8 : information obligatoire dès qu'un client dépasse 10 % du chiffre d'affaires
		disclosureThreshold: 10,
		action: {
			fr: "Suivez la part de vos principaux clients sur 12 mois et développez progressivement de nouveaux comptes.",
			en: "Track the share of your largest customers over 12 months and gradually develop new accounts.",
		},
	},
};

module.exports = {
	status,
	freeAccess,
	selectionSize,
	categoryOrder,
	answerRisk,
	invertedQuestions,
	questionMap,
	ansd,
	categories,
};
