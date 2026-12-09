import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../components/ui/ds";
import NumberField from "../shared/NumberField";
import { pick } from "./display";

const MAX_BY_TYPE = { percent: 100, percentMonth: 100, days: 366, months: 120, hours: 744 };
const DECIMAL_TYPES = ["percent", "percentMonth"];

/** Écran 2 : les chiffres de chaque catégorie. Les taux sont facultatifs : sans eux, montant exposé. */
const InputStep = ({ config, categoryIds, inputs, onChange, onBack, onSubmit, lang }) => {
	const { t } = useTranslation();
	const [errors, setErrors] = useState({});

	const setValue = (fieldId, value) => onChange({ ...inputs, values: { ...inputs.values, [fieldId]: value } });
	const setUnknown = (fieldId, unknown) => onChange({ ...inputs, unknown: { ...inputs.unknown, [fieldId]: unknown } });

	const validateField = (value, unknown, type) => {
		if (unknown) return null;
		if (value == null) return t("f1.input.required");
		const max = MAX_BY_TYPE[type];
		if (max != null && value > max) return t("f1.input.tooHigh", { max });
		return null;
	};

	const handleSubmit = (e) => {
		e.preventDefault();
		const next = {};
		for (const id of categoryIds) {
			for (const field of config.categories[id].fields) {
				const error = validateField(inputs.values[field.id], inputs.unknown[field.id], field.type);
				if (error) next[field.id] = error;
			}
		}
		setErrors(next);
		const firstError = Object.keys(next)[0];
		if (firstError) {
			document.getElementById(`f1-field-${firstError}`)?.focus();
			return;
		}
		onSubmit();
	};

	return (
		<form onSubmit={handleSubmit} noValidate>
			<p className="font-text text-ubb-body text-ubb-ink-muted">{t("f1.input.intro")}</p>

			<div className="mt-5 space-y-5">
				{categoryIds.map((id) => {
					const category = config.categories[id];
					return (
						<fieldset key={id} className="rounded-ubb-field border border-ubb-brand-900/10 bg-white p-4">
							<legend className="float-left mb-3 w-full font-heading text-base font-semibold text-ubb-ink">{pick(category.title, lang)}</legend>
							<div className="clear-left space-y-4">
								{category.fields.map((field) => (
									<NumberField
										key={field.id}
										id={`f1-field-${field.id}`}
										label={pick(field.label, lang)}
										unit={t(`f1.input.units.${field.type}`)}
										hint={field.optional ? t("f1.input.optional") : undefined}
										decimal={DECIMAL_TYPES.includes(field.type)}
										value={inputs.values[field.id]}
										unknown={!!inputs.unknown[field.id]}
										onValue={(v) => setValue(field.id, v)}
										onUnknown={(u) => setUnknown(field.id, u)}
										error={errors[field.id]}
									/>
								))}
							</div>
						</fieldset>
					);
				})}

			</div>

			<div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
				<Button variant="outline" onClick={onBack}>
					{t("f1.input.back")}
				</Button>
				<Button type="submit">{t("f1.input.submit")}</Button>
			</div>
		</form>
	);
};

export default InputStep;
