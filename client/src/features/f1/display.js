// Aides d'affichage communes à l'écran de résultats et au PDF
import { formatNumber } from "./lossCalculator.js";
import { formatPercent } from "../shared/format.js";

/** Texte FR/EN de la configuration, avec repli sur le français */
export const pick = (texts, lang) => texts?.[lang] || texts?.fr || "";

export { formatPercent };

/** Deux-points : espace insécable avant en français, aucune en anglais */
export const colon = (lang) => (lang === "en" ? ": " : " : ");

/** Valeur d'un champ avec son unité : « 2 400 000 FCFA », « 3 mois », « 30 % », « 1,5 % par mois » */
export const formatFieldValue = (field, lang, t) => {
	if (field.value === null) return t("f1.results.notProvided");
	if (field.type === "money") return `${formatNumber(field.value)} FCFA`;
	if (field.type === "percent") return formatPercent(field.value, lang);
	if (field.type === "percentMonth") return `${formatPercent(field.value, lang)} ${t("f1.input.units.percentMonth").replace("%", "").trim()}`;
	return `${formatNumber(field.value)} ${t(`f1.input.units.${field.type}`)}`;
};

/** Lignes « Vos chiffres » : libellé et valeur (« non renseigné » pour « Je ne sais pas ») */
export const figureLines = (result, category, lang, t) =>
	result.fields.map((field) => {
		const definition = category.fields.find((f) => f.id === field.id);
		return `${pick(definition.label, lang)}${colon(lang)}${formatFieldValue(field, lang, t)}`;
	});

/** Libellé du montant : perte, ou montant exposé quand un taux facultatif manque */
export const amountLabel = (result, category, lang) =>
	pick(result.measure === "exposure" && category.exposureLabel ? category.exposureLabel : category.resultLabel, lang);

/** Ligne « Repère ANSD » pour les impayés, seulement dans les secteurs couverts */
export const ansdLine = (result, config, lang, t) => {
	if (result.categoryId !== "unpaid" || !config.ansd) return null;
	return t("f1.results.ansd", { source: pick(config.ansd.source, lang), sector: pick(config.ansd.label, lang), days: config.ansd.dso });
};

/** Repère IFRS 8 : client au-delà de 10 % du chiffre d'affaires */
export const disclosureLine = (result, category, t) => {
	const share = result.fields.find((f) => f.id === "topClientShare")?.value;
	if (!category.disclosureThreshold || share == null || share <= category.disclosureThreshold) return null;
	return t("f1.results.disclosure");
};

/** Indice de risque et réponses déclenchantes */
export const riskLines = (result, lang, t) => {
	if (!result.risk) return [t("f1.results.risk.noAnswers")];
	return [
		`${t("f1.results.risk.title")}${colon(lang)}${formatPercent(result.risk.index, lang)}`,
		t("f1.results.risk.triggers", result.risk),
	];
};
