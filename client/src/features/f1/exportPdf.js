// PDF du calculateur, généré dans le navigateur. Chargé à la demande (import dynamique) avec jsPDF,
// pour ne pas alourdir le rapport sur réseau mobile. Aucun envoi au serveur.
// Mise en page commune avec F2 et les rapports vitalCHECK (../shared/pdfLayout).
import { formatFcfa, hasAnnualLoss, simulatedGain, totalAnnualLoss, totalSimulatedGain } from "./lossCalculator";
import { pick, figureLines, amountLabel, ansdLine, disclosureLine, riskLines, colon, formatPercent } from "./display";
import { COLORS, createPdf, formatPdfDate } from "../shared/pdfLayout";

const CONFIDENCE_COLOR = { high: COLORS.green, medium: COLORS.orange, indicative: COLORS.grey };

// Liseré de la carte : perte chiffrée (rouge), montant exposé (jaune), indice de risque (orange)
const accentOf = (result) => {
	if (result.status === "risk") return COLORS.orange;
	return result.measure === "loss" ? COLORS.red : COLORS.yellow;
};

const resultItems = ({ result, category, config, reductions, lang, t }) => {
	const items = [];
	if (result.status === "risk") {
		const [first, ...rest] = riskLines(result, lang, t);
		items.push(result.risk ? { text: first, size: 15, bold: true, color: COLORS.orange, gap: 1.5 } : { text: first, size: 9.5, gap: 1.5 });
		rest.forEach((line) => items.push({ text: line, size: 8.5, color: COLORS.muted, gap: 0.8 }));
		items.push({ text: t("f1.results.risk.noAmount"), size: 8.5, color: COLORS.muted, gap: 2 });
	} else {
		const counted = result.measure === "loss" && result.period === "annual";
		items.push({ text: formatFcfa(result.amount), size: 16, bold: true, color: COLORS.green, gap: 1.5 });
		items.push({ text: amountLabel(result, category, lang) + (counted ? "" : ` · ${t("f1.results.separate")}`), size: 8.5, color: COLORS.muted, gap: 0.8 });
		if (result.measure === "exposure" && result.period !== "exposure") {
			items.push({ text: t("f1.results.exposureNote"), size: 8.5, italic: true, color: COLORS.muted, gap: 0.8 });
		}
		items.push({ space: 2 });
		items.push({ text: t("f1.results.figures"), size: 9.5, bold: true, gap: 1.2 });
		figureLines(result, category, lang, t).forEach((line) => items.push({ text: line, size: 8.5, bullet: true, gap: 0.7 }));
		items.push({ space: 1.8 });
		items.push({ text: t("f1.results.assumptions"), size: 9.5, bold: true, gap: 1.2 });
		items.push({ text: t(`f1.results.period.${result.period}`), size: 8.5, bullet: true, gap: 0.7 });
		if (result.risk) items.push({ text: riskLines(result, lang, t)[0], size: 8.5, bullet: true, gap: 0.7 });
		items.push({ space: 1.8 });
	}

	[ansdLine(result, config, lang, t), disclosureLine(result, category, t)]
		.filter(Boolean)
		.forEach((note) => items.push({ text: note, size: 8, italic: true, color: COLORS.muted, gap: 1.2 }));

	const reduction = reductions[result.categoryId] || 0;
	const gain = simulatedGain(result, reduction);
	if (config.simulator && gain !== null && reduction > 0) {
		const key = result.measure === "loss" && result.period === "annual" ? "gain" : "avoided";
		items.push({
			text: `${t("f1.results.simulator.label")} ${formatPercent(reduction, lang)}${colon(lang)}${t(`f1.results.simulator.${key}`, { amount: formatFcfa(gain) })}`,
			size: 9,
			bold: true,
			color: COLORS.green,
			gap: 1.5,
		});
	}

	if (category.action) items.push({ space: 1 }, { inset: { label: t("f1.results.action"), text: pick(category.action, lang) }, gap: 0 });
	return items;
};

export const exportF1Pdf = async ({ config, results, lockedIds, reductions, lang, t, companyName }) => {
	const { default: jsPDF } = await import("jspdf");
	const pdf = createPdf(jsPDF);
	const date = formatPdfDate(lang);

	pdf.header(t("f1.pdf.title"), t("f1.pdf.subtitle"));
	pdf.infoBox([
		{ label: t("f1.pdf.company"), value: companyName || "-" },
		{ label: t("f1.pdf.date"), value: date },
		{ label: t("f1.pdf.topics"), value: String(results.length) },
	]);

	if (config.showTotal && hasAnnualLoss(results)) {
		const totalGain = totalSimulatedGain(results, reductions);
		pdf.highlight({
			label: t("f1.results.totalLabel"),
			value: `${formatFcfa(totalAnnualLoss(results))} ${t("f1.results.perYear")}`,
			note: t("f1.results.totalNote"),
			extra: config.simulator && totalGain > 0 ? t("f1.results.simulator.total", { amount: formatFcfa(totalGain) }) : null,
		});
	}

	pdf.section(t("f1.pdf.resultsTitle"));
	for (const result of results) {
		const category = config.categories[result.categoryId];
		pdf.card({
			title: pick(category.title, lang),
			badge: {
				text: `${t("f1.results.confidence.label")}${colon(lang)}${t(`f1.results.confidence.${result.confidence}`)}`,
				color: CONFIDENCE_COLOR[result.confidence] || COLORS.grey,
			},
			accent: accentOf(result),
			items: resultItems({ result, category, config, reductions, lang, t }),
		});
	}

	if (lockedIds.length > 0) {
		pdf.section(t("f1.pdf.lockedTitle"));
		pdf.card({
			accent: COLORS.grey,
			items: lockedIds.map((id) => ({
				text: `${pick(config.categories[id].title, lang)} · ${t("f1.pdf.lockedLine")}`,
				size: 9,
				color: COLORS.muted,
				bullet: true,
				bulletColor: COLORS.grey,
				gap: 1.2,
			})),
		});
	}

	pdf.paragraph(t("f1.results.disclaimer"), { bold: true, color: COLORS.ink });
	const slug = (companyName || "entreprise").replace(/[^\w-]+/g, "-").slice(0, 40);
	pdf.finish(`${t("f1.pdf.generated", { date })} · ${t("f1.pdf.footer")}`, `vitalCHECK-pertes-cachees-${slug}.pdf`);
};
