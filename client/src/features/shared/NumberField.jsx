import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { FormField } from "../../components/ui/ds";
import { formatNumber, parseDigits, parseDecimal, formatDecimalInput } from "./format";

/**
 * Champ numérique commun aux outils F1 et F2 : clavier numérique, séparateur de milliers,
 * police de 16 px (pas de zoom automatique sur iPhone), case « Je ne sais pas » facultative.
 * decimal : saisie d'un taux avec virgule (« 1,5 »), texte gardé tel que tapé pendant la saisie.
 */
const NumberField = ({ id, label, hint, unit, value, unknown = false, onValue, onUnknown, error, decimal = false }) => {
	const { t, i18n } = useTranslation();
	const lang = i18n.language?.substring(0, 2) === "en" ? "en" : "fr";
	const [text, setText] = useState(() => formatDecimalInput(value, lang));
	// Valeur changée de l'extérieur (retour sur l'écran) : resynchroniser le texte
	useEffect(() => {
		if (decimal && parseDecimal(text) !== value) setText(formatDecimalInput(value, lang));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [value, decimal]);

	const handleChange = (raw) => {
		if (!decimal) {
			onValue(parseDigits(raw));
			return;
		}
		const cleaned = raw.replace(/[^\d.,]/g, "").replace(".", ",");
		setText(lang === "en" ? cleaned.replace(",", ".") : cleaned);
		onValue(parseDecimal(cleaned));
	};
	return (
		<FormField id={id} label={label} error={error}>
			<div className="flex items-center gap-2">
				<input
					id={id}
					type="text"
					inputMode={decimal ? "decimal" : "numeric"}
					autoComplete="off"
					value={decimal ? text : value == null ? "" : formatNumber(value)}
					onChange={(e) => handleChange(e.target.value)}
					disabled={unknown}
					aria-invalid={error ? "true" : undefined}
					aria-describedby={[error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined}
					className="ubb-input min-w-0 flex-1 disabled:bg-ubb-paper-soft disabled:text-ubb-ink-muted"
				/>
				{unit && <span className="shrink-0 font-text text-sm font-semibold text-ubb-ink-muted">{unit}</span>}
			</div>
			{hint && (
				<p id={`${id}-hint`} className="mt-1 font-text text-ubb-small text-ubb-ink-muted">
					{hint}
				</p>
			)}
			{onUnknown && (
				<label className="mt-1 inline-flex min-h-[44px] cursor-pointer items-center gap-3 font-text text-ubb-small text-ubb-ink">
					<input
						type="checkbox"
						checked={unknown}
						onChange={(e) => onUnknown(e.target.checked)}
						className="ubb-focus h-5 w-5 shrink-0 accent-[rgb(var(--ubb-brand-900))]"
					/>
					{t("tools.dontKnow")}
				</label>
			)}
		</FormField>
	);
};

export default NumberField;
