// PDF de l'auto-contrôle, généré dans le navigateur. jsPDF est chargé à la demande.
// Mise en page commune avec F1 et les rapports vitalCHECK (../shared/pdfLayout).
import { triggeredAlerts, unverifiedRules } from "./alertRules";
import { factLines, pick } from "./facts";
import { COLORS, createPdf, formatPdfDate } from "../shared/pdfLayout";

const SEVERITY_COLOR = { critical: COLORS.red, moderate: COLORS.orange, low: COLORS.emerald };

const alertItems = ({ result, texts, months, lang, t }) => {
	const items = [{ text: t("f2.results.facts"), size: 9.5, bold: true, gap: 1.2 }];
	factLines(result, months, lang, t).forEach((line) => items.push({ text: line, size: 8.5, bullet: true, bulletColor: SEVERITY_COLOR[result.severity], gap: 0.7 }));
	items.push({ space: 1.8 });
	items.push({ text: t("f2.results.causes"), size: 9.5, bold: true, gap: 0.6 });
	items.push({ text: t("f2.results.causesNote"), size: 8, italic: true, color: COLORS.muted, gap: 1 });
	(texts.causes[lang] || texts.causes.fr).forEach((cause) => items.push({ text: cause, size: 8.5, color: COLORS.muted, bullet: true, bulletColor: COLORS.grey, gap: 0.6 }));
	items.push({ space: 2 });
	items.push({ inset: { label: t("f2.results.action"), text: pick(texts.action, lang) }, gap: texts.reference ? 1.5 : 0 });
	if (texts.reference) items.push({ text: pick(texts.reference, lang), size: 7.5, italic: true, color: COLORS.muted, gap: 0 });
	return items;
};

export const exportF2Pdf = async ({ config, results, months, lang, t }) => {
	const { default: jsPDF } = await import("jspdf");
	const pdf = createPdf(jsPDF);
	const date = formatPdfDate(lang);
	const alerts = triggeredAlerts(results);

	pdf.header(t("f2.pdf.title"), t("f2.pdf.subtitle"));
	pdf.infoBox([
		{ label: t("f2.pdf.date"), value: date },
		{ label: t("f2.pdf.period"), value: `${months[0]} - ${months[months.length - 1]}` },
		{ label: t("f2.pdf.signals"), value: String(alerts.length) },
	]);

	if (alerts.length === 0) {
		pdf.highlight({ label: t("f2.pdf.signals"), value: t("f2.results.noAlertTitle"), note: pick(config.messages.noAlert, lang) });
	} else {
		pdf.stats(
			["critical", "moderate", "low"].map((severity) => ({
				label: t(`f2.results.severity.${severity}`),
				value: alerts.filter((a) => a.severity === severity).length,
				color: SEVERITY_COLOR[severity],
			})),
		);
		pdf.section(t("f2.results.count", { count: alerts.length }));
		for (const result of alerts) {
			const texts = config.texts[result.ruleId];
			pdf.card({
				title: pick(texts.title, lang),
				badge: { text: t(`f2.results.severity.${result.severity}`).toUpperCase(), color: SEVERITY_COLOR[result.severity] },
				accent: SEVERITY_COLOR[result.severity],
				items: alertItems({ result, texts, months, lang, t }),
			});
		}
	}

	const unverified = unverifiedRules(results);
	if (unverified.length > 0) {
		pdf.card({
			title: t("f2.results.unverifiedTitle"),
			accent: COLORS.grey,
			items: unverified.map((r) => ({ text: pick(config.texts[r.ruleId].title, lang), size: 8.5, color: COLORS.muted, bullet: true, bulletColor: COLORS.grey, gap: 0.7 })),
		});
	}

	pdf.paragraph(t("f2.results.disclaimer"), { bold: true, color: COLORS.ink });
	pdf.finish(`${t("f2.pdf.generated", { date })} · ${t("f2.pdf.footer")}`, "vitalCHECK-auto-controle.pdf");
};
