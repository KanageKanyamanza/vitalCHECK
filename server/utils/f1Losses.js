/**
 * F1 « Calculateur de pertes cachées » : logique serveur pure (sans base de données).
 * - indice de risque de chaque catégorie à partir des réponses au diagnostic (fiche F1, annexe 1)
 * - catégories disponibles pour le questionnaire, sélection des 3 prioritaires (annexe 2)
 * - configuration renvoyée au navigateur, filtrée selon l'abonnement
 */

const defaultConfig = require("../config/f1-losses");

const resolveSector = (questionnaireType, config = defaultConfig) =>
	Object.prototype.hasOwnProperty.call(config.questionMap, questionnaireType) ? questionnaireType : "universal";

/** Catégories qui ont au moins une question dans le questionnaire ; les autres sont masquées. */
const availableCategories = (sector, config = defaultConfig) => {
	const map = config.questionMap[sector] || {};
	return config.categoryOrder.filter((id) => (map[id] || []).length > 0);
};

/** Risque d'une réponse : Oui 0, Partiellement 0,5, Non 1 ; inversé pour une question à sens défavorable. */
const questionRisk = (questionId, answer, config = defaultConfig) => {
	const risk = config.answerRisk[answer];
	if (risk === undefined) return null;
	return config.invertedQuestions.includes(questionId) ? 1 - risk : risk;
};

/**
 * Indice de risque par catégorie (0 à 100) = moyenne des risques des questions répondues.
 * triggers = nombre de réponses « Partiellement » ou « Non » parmi elles.
 * null quand aucune question de la catégorie n'a été répondue.
 */
const riskIndexes = (sector, answers = [], config = defaultConfig) => {
	const map = config.questionMap[sector] || {};
	const values = new Map(answers.map((a) => [a.questionId, a.answer]));
	const indexes = {};
	for (const categoryId of availableCategories(sector, config)) {
		const risks = map[categoryId]
			.filter((id) => values.has(id))
			.map((id) => questionRisk(id, values.get(id), config))
			.filter((r) => r !== null);
		indexes[categoryId] = risks.length
			? {
					index: Math.round((risks.reduce((s, r) => s + r, 0) / risks.length) * 100),
					triggers: risks.filter((r) => r > 0).length,
					answered: risks.length,
				}
			: null;
	}
	return indexes;
};

/** Les catégories disponibles, de l'indice le plus élevé au plus faible (ordre de la fiche à égalité). */
const rankCategories = (sector, answers = [], config = defaultConfig) => {
	const indexes = riskIndexes(sector, answers, config);
	const order = (id) => config.categoryOrder.indexOf(id);
	const value = (id) => (indexes[id] ? indexes[id].index : -1);
	return availableCategories(sector, config).sort((a, b) => value(b) - value(a) || order(a) - order(b));
};

const preselectCategories = (questionnaireType, answers = [], config = defaultConfig) =>
	rankCategories(resolveSector(questionnaireType, config), answers, config).slice(0, config.selectionSize);

/**
 * Configuration envoyée au navigateur.
 * Public : champs et titres des catégories du questionnaire, indices de risque, pré-sélection.
 * Réservé : action recommandée au-delà des catégories gratuites, simulateur et total.
 */
const buildClientConfig = ({ questionnaireType, answers, isPaid }, config = defaultConfig) => {
	const sector = resolveSector(questionnaireType, config);
	const available = availableCategories(sector, config);
	const preselected = preselectCategories(sector, answers, config);
	const unlocked = isPaid ? [...available] : preselected.slice(0, config.freeAccess.count);

	const categories = {};
	for (const categoryId of available) {
		const { action, ...publicPart } = config.categories[categoryId];
		categories[categoryId] = unlocked.includes(categoryId) ? { ...publicPart, action } : publicPart;
	}

	const ansdKey = config.ansd.byQuestionnaire[sector];
	return {
		status: config.status,
		access: isPaid ? "paid" : "free",
		sector,
		selectionSize: config.selectionSize,
		categoryOrder: available,
		preselected,
		unlocked,
		risk: riskIndexes(sector, answers, config),
		ansd: ansdKey ? { ...config.ansd.sectors[ansdKey], source: config.ansd.source } : null,
		categories,
		simulator: !!isPaid,
		showTotal: !!isPaid,
	};
};

module.exports = { resolveSector, availableCategories, riskIndexes, rankCategories, preselectCategories, buildClientConfig };
