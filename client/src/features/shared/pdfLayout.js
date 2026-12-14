// Mise en page commune des PDF F1 et F2, alignée sur les rapports vitalCHECK :
// bandeau dégradé jaune → vert, encadré d'informations, titres soulignés en jaune,
// cartes à liseré coloré, pastilles et pied de page centré. jsPDF est passé par l'appelant
// (chargé à la demande).

export const COLORS = {
	green: [0, 117, 27],
	yellow: [244, 197, 66],
	ink: [45, 55, 72],
	muted: [113, 128, 150],
	border: [226, 232, 240],
	bg: [248, 250, 252],
	softGrey: [237, 242, 247],
	softYellow: [255, 251, 235],
	red: [239, 68, 68],
	orange: [245, 158, 11],
	emerald: [16, 185, 129],
	grey: [160, 174, 192],
	white: [255, 255, 255],
};

// Les polices standard de jsPDF n'ont pas les espaces insécables (fines ou non)
const clean = (text) => String(text ?? "").replace(/[  ]/g, " ");

export const formatPdfDate = (lang) =>
	new Date().toLocaleDateString(lang === "en" ? "en-US" : "fr-FR", { day: "numeric", month: "long", year: "numeric" });

export const createPdf = (jsPDF) => {
	const doc = new jsPDF({ unit: "mm", format: "a4" });
	const pageW = doc.internal.pageSize.getWidth();
	const pageH = doc.internal.pageSize.getHeight();
	const M = 15;
	const W = pageW - M * 2;
	const TOP = 16;
	const BOTTOM = pageH - 18;
	const PAD = 5;
	let y = TOP;

	const lineH = (size) => size * 0.42;
	const font = (size, style = "normal") => {
		doc.setFont("helvetica", style);
		doc.setFontSize(size);
	};
	const styleOf = (item) => (item.bold ? "bold" : item.italic ? "italic" : "normal");
	const split = (text, size, style, width) => {
		font(size, style);
		return doc.splitTextToSize(clean(text), width);
	};
	const newPage = () => {
		doc.addPage();
		y = TOP;
	};
	const ensure = (height) => {
		if (y + height > BOTTOM) newPage();
	};
	const fill = (color) => doc.setFillColor(...color);
	const textAt = (lines, x, top, size, options) => {
		lines.forEach((line, i) => doc.text(line, x, top + lineH(size) * (i + 0.78), options));
	};

	/** Bandeau dégradé arrondi avec titre et sous-titre centrés, en blanc. */
	const header = (title, subtitle) => {
		const subLines = subtitle ? split(subtitle, 9.5, "normal", W - 24) : [];
		const height = 22 + subLines.length * lineH(9.5);
		const top = y;
		doc.saveGraphicsState();
		doc.roundedRect(M, top, W, height, 4, 4, null);
		doc.clip();
		doc.discardPath();
		const steps = 100;
		for (let i = 0; i < steps; i += 1) {
			const ratio = i / (steps - 1);
			fill(COLORS.yellow.map((v, k) => Math.round(v + (COLORS.green[k] - v) * ratio)));
			doc.rect(M + (W / steps) * i, top, W / steps + 0.3, height, "F");
		}
		doc.restoreGraphicsState();
		doc.setTextColor(...COLORS.white);
		font(17, "bold");
		doc.text(clean(title), pageW / 2, top + 12.5, { align: "center" });
		if (subLines.length) {
			font(9.5, "normal");
			textAt(subLines, pageW / 2, top + 16, 9.5, { align: "center" });
		}
		y = top + height + 6;
	};

	/** Encadré gris clair : libellés en petites capitales au-dessus des valeurs, en colonnes. */
	const infoBox = (fields) => {
		const colW = W / fields.length;
		const values = fields.map((f) => split(f.value, 10, "normal", colW - 9).slice(0, 2));
		const height = 13 + Math.max(...values.map((v) => v.length)) * lineH(10);
		ensure(height);
		fill(COLORS.bg);
		doc.setDrawColor(...COLORS.border);
		doc.setLineWidth(0.3);
		doc.roundedRect(M, y, W, height, 3, 3, "FD");
		fields.forEach((field, i) => {
			const x = M + 6 + i * colW;
			font(7, "bold");
			doc.setTextColor(...COLORS.muted);
			doc.text(clean(field.label).toUpperCase(), x, y + 6.5);
			font(10, "normal");
			doc.setTextColor(...COLORS.ink);
			textAt(values[i], x, y + 8.6, 10);
		});
		y += height + 7;
	};

	/** Titre de section souligné en jaune ; jamais seul en bas de page. */
	const section = (title) => {
		ensure(34);
		font(13, "bold");
		doc.setTextColor(...COLORS.ink);
		doc.text(clean(title), M, y + 4.5);
		y += 7.5;
		doc.setDrawColor(...COLORS.yellow);
		doc.setLineWidth(0.6);
		doc.line(M, y, M + W, y);
		y += 5;
	};

	const badgeWidth = (text) => {
		font(7.5, "bold");
		return doc.getTextWidth(clean(text)) + 6;
	};
	const drawBadge = (text, x, top, color) => {
		const width = badgeWidth(text);
		fill(color);
		doc.roundedRect(x, top, width, 5.6, 2.8, 2.8, "F");
		font(7.5, "bold");
		doc.setTextColor(...COLORS.white);
		doc.text(clean(text), x + width / 2, top + 3.9, { align: "center" });
	};

	// Éléments d'une carte : { text, size, bold, italic, color, bullet, gap } | { inset: { label, text } } | { space }
	const measure = (items, width) =>
		items.map((item) => {
			if (item.space) return { ...item, h: item.space };
			if (item.inset) {
				const innerW = width - 8;
				const label = split(item.inset.label, 8.5, "bold", innerW);
				const body = split(item.inset.text, 8.5, "normal", innerW);
				const box = 5 + (label.length + body.length) * lineH(8.5) + 0.8;
				return { ...item, label, body, box, h: box + (item.gap ?? 1.5) };
			}
			const size = item.size ?? 9;
			const indent = item.bullet ? 3.8 : 0;
			const lines = split(item.text, size, styleOf(item), width - indent);
			return { ...item, size, indent, lines, h: lines.length * lineH(size) + (item.gap ?? 1) };
		});

	const drawItems = (measured, x, width, flow) => {
		for (const item of measured) {
			if (flow) ensure(item.h);
			if (item.space) {
				y += item.space;
				continue;
			}
			if (item.inset) {
				fill(COLORS.softYellow);
				doc.roundedRect(x, y, width, item.box, 1.5, 1.5, "F");
				fill(COLORS.yellow);
				doc.rect(x, y, 1.2, item.box, "F");
				doc.setTextColor(...COLORS.ink);
				font(8.5, "bold");
				textAt(item.label, x + 4.5, y + 2.5, 8.5);
				font(8.5, "normal");
				textAt(item.body, x + 4.5, y + 2.5 + item.label.length * lineH(8.5) + 0.8, 8.5);
				y += item.h;
				continue;
			}
			if (item.bullet) {
				fill(item.bulletColor || COLORS.green);
				doc.circle(x + 1.2, y + lineH(item.size) * 0.5, 0.65, "F");
			}
			font(item.size, styleOf(item));
			doc.setTextColor(...(item.color || COLORS.ink));
			textAt(item.lines, x + item.indent, y, item.size);
			y += item.h;
		}
	};

	/** Carte fond gris clair, liseré gauche coloré, titre et pastille optionnelle à droite. */
	const card = ({ title, badge, accent = COLORS.yellow, bg = COLORS.bg, items }) => {
		const innerX = M + 1.6 + PAD;
		const innerW = W - 1.6 - PAD * 2;
		const reserve = badge ? badgeWidth(badge.text) + 4 : 0;
		const titleLines = title ? split(title, 11.5, "bold", innerW - reserve) : [];
		const titleH = titleLines.length ? titleLines.length * lineH(11.5) + 2.8 : 0;
		const measured = measure(items, innerW);
		const height = PAD + titleH + measured.reduce((sum, item) => sum + item.h, 0) + PAD - 1;
		const flow = height > BOTTOM - TOP; // carte plus haute qu'une page : texte sans fond, sur plusieurs pages
		if (!flow) ensure(height);
		const top = y;
		if (!flow) {
			fill(bg);
			doc.roundedRect(M, top, W, height, 2.5, 2.5, "F");
			fill(accent);
			doc.rect(M, top, 1.6, height, "F");
		}
		y = top + PAD;
		if (titleLines.length) {
			font(11.5, "bold");
			doc.setTextColor(...COLORS.ink);
			textAt(titleLines, innerX, y, 11.5);
			if (badge) drawBadge(badge.text, M + W - PAD - badgeWidth(badge.text), y - 0.4, badge.color);
			y += titleH;
		}
		drawItems(measured, innerX, innerW, flow);
		y = flow ? y + 4 : top + height + 4;
	};

	/** Encadré de synthèse centré (gros chiffre vert), comme le score des rapports. */
	const highlight = ({ label, value, valueColor = COLORS.green, note, extra }) => {
		const noteLines = note ? split(note, 8.5, "normal", W - 30) : [];
		const extraLines = extra ? split(extra, 9.5, "bold", W - 30) : [];
		const height = 26 + noteLines.length * lineH(8.5) + (extraLines.length ? extraLines.length * lineH(9.5) + 2 : 0);
		ensure(height);
		fill(COLORS.softGrey);
		doc.setDrawColor(...COLORS.border);
		doc.setLineWidth(0.3);
		doc.roundedRect(M, y, W, height, 3, 3, "FD");
		let cursor = y + 8;
		font(8, "bold");
		doc.setTextColor(...COLORS.muted);
		doc.text(clean(label).toUpperCase(), pageW / 2, cursor, { align: "center" });
		cursor += 9;
		font(20, "bold");
		doc.setTextColor(...valueColor);
		doc.text(clean(value), pageW / 2, cursor, { align: "center" });
		cursor += 3;
		if (noteLines.length) {
			font(8.5, "normal");
			doc.setTextColor(...COLORS.muted);
			textAt(noteLines, pageW / 2, cursor, 8.5, { align: "center" });
			cursor += noteLines.length * lineH(8.5) + 2;
		}
		if (extraLines.length) {
			font(9.5, "bold");
			doc.setTextColor(...COLORS.green);
			textAt(extraLines, pageW / 2, cursor, 9.5, { align: "center" });
		}
		y += height + 7;
	};

	/** Rangée de compteurs (ex. alertes par gravité). */
	const stats = (entries) => {
		const gapX = 4;
		const boxW = (W - gapX * (entries.length - 1)) / entries.length;
		const height = 20;
		ensure(height);
		entries.forEach((entry, i) => {
			const x = M + i * (boxW + gapX);
			fill(COLORS.bg);
			doc.setDrawColor(...COLORS.border);
			doc.setLineWidth(0.3);
			doc.roundedRect(x, y, boxW, height, 2.5, 2.5, "FD");
			fill(entry.color);
			doc.rect(x, y + 3, 1.4, height - 6, "F");
			font(18, "bold");
			doc.setTextColor(...entry.color);
			doc.text(String(entry.value), x + boxW / 2, y + 10.5, { align: "center" });
			font(8, "bold");
			doc.setTextColor(...COLORS.muted);
			doc.text(clean(entry.label).toUpperCase(), x + boxW / 2, y + 16, { align: "center" });
		});
		y += height + 7;
	};

	/** Paragraphe libre (mentions finales). */
	const paragraph = (text, { size = 8.5, bold = false, color = COLORS.muted, align = "center", gap = 3 } = {}) => {
		const lines = split(text, size, bold ? "bold" : "normal", W - (align === "center" ? 20 : 0));
		ensure(lines.length * lineH(size));
		font(size, bold ? "bold" : "normal");
		doc.setTextColor(...color);
		textAt(lines, align === "center" ? pageW / 2 : M, y, size, align === "center" ? { align: "center" } : undefined);
		y += lines.length * lineH(size) + gap;
	};

	/** Pied de page centré sur chaque page (avec numéro), puis téléchargement. */
	const finish = (footer, filename) => {
		const pages = doc.getNumberOfPages();
		for (let page = 1; page <= pages; page += 1) {
			doc.setPage(page);
			doc.setDrawColor(...COLORS.border);
			doc.setLineWidth(0.3);
			doc.line(M, pageH - 13, M + W, pageH - 13);
			font(7.5, "normal");
			doc.setTextColor(...COLORS.grey);
			doc.text(clean(`${footer} · ${page}/${pages}`), pageW / 2, pageH - 8.5, { align: "center" });
		}
		doc.save(filename);
	};

	return { doc, header, infoBox, section, card, highlight, stats, paragraph, finish };
};
