"use client";

import React, { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { Button } from "@/components/ui/Button";
import type { TaxonomyItem, TaxonomyLanguage, TaxonomyCategoryKey } from "@/lib/types";

const taxonomyItemSchema = z.object({
  key: z
    .string()
    .min(2, "Key must be at least 2 characters")
    .max(50, "Key must be at most 50 characters")
    .regex(/^[a-z0-9_]+$/, "Key must be lowercase snake_case (e.g. non_binary)"),
  default_label: z
    .string()
    .min(1, "Default label is required")
    .max(100, "Label cannot exceed 100 characters"),
  description: z.string().max(250, "Description cannot exceed 250 characters").optional(),
  is_active: z.boolean(),
  localized_labels: z.record(z.string()),
});

type TaxonomyItemFormData = z.infer<typeof taxonomyItemSchema>;

interface TaxonomyDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  category: TaxonomyCategoryKey;
  item: TaxonomyItem | null; // null = create mode
  languages: TaxonomyLanguage[];
  onSave: (item: TaxonomyItem) => Promise<void>;
  isLoading?: boolean;
}

const CATEGORY_NAMES: Record<TaxonomyCategoryKey, string> = {
  gender_identities: "Gender Identity",
  pronouns: "Pronoun Tag",
  sexual_orientations: "Sexual Orientation",
  interest_tags: "Interest Tag",
};

export const TaxonomyDrawer: React.FC<TaxonomyDrawerProps> = ({
  isOpen,
  onClose,
  category,
  item,
  languages,
  onSave,
  isLoading = false,
}) => {
  const isEditMode = item !== null;
  const nonDefaultLanguages = languages.filter((l) => !l.is_default);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaxonomyItemFormData>({
    resolver: zodResolver(taxonomyItemSchema),
    defaultValues: {
      key: "",
      default_label: "",
      description: "",
      is_active: true,
      localized_labels: {},
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (item) {
        reset({
          key: item.key,
          default_label: item.default_label,
          description: item.description || "",
          is_active: item.is_active,
          localized_labels: item.localized_labels || {},
        });
      } else {
        reset({
          key: "",
          default_label: "",
          description: "",
          is_active: true,
          localized_labels: {},
        });
      }
    }
  }, [isOpen, item, reset]);

  const onSubmit = async (data: TaxonomyItemFormData) => {
    const updatedItem: TaxonomyItem = {
      key: data.key,
      default_label: data.default_label.trim(),
      description: data.description?.trim() || undefined,
      is_active: data.is_active,
      localized_labels: data.localized_labels,
      sort_order: item ? item.sort_order : 999, // Assigned at end if new
      last_edited_by: "Current Operator",
      last_edited_at: new Date().toISOString(),
    };

    await onSave(updatedItem);
    onClose();
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? `Edit ${CATEGORY_NAMES[category]}` : `Add New ${CATEGORY_NAMES[category]}`}
      description={
        isEditMode
          ? "Update localized display labels, descriptions, and active mobile status."
          : "Define a new dynamic taxonomy entry. The machine key will be permanently immutable after creation."
      }
      size="lg"
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting || isLoading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSubmit(onSubmit)}
            isLoading={isSubmitting || isLoading}
          >
            {isEditMode ? "Save to Draft" : "Add to Draft"}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 text-sm">
        {/* Machine Key */}
        <div>
          <Input
            label="Internal Key (Machine Name)"
            placeholder="e.g. non_binary, they_them, specialty_coffee"
            disabled={isEditMode}
            error={errors.key?.message}
            hint={
              isEditMode
                ? "Key is immutable after creation to protect existing mobile discovery payloads and user profiles."
                : "Lowercase snake_case only. Used by mobile clients and database schemas."
            }
            {...register("key")}
          />
        </div>

        {/* Default Label (English) */}
        <div>
          <Input
            label="Default Label (English / Primary Display)"
            placeholder="e.g. Non-binary, She / Her"
            error={errors.default_label?.message}
            hint="Primary English label displayed across the discovery feed and companion onboarding."
            {...register("default_label")}
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
            Internal Description &amp; Sensitivity Notes (Optional)
          </label>
          <textarea
            rows={2}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            placeholder="Describe identity nuance, safety guidelines, or community context..."
            {...register("description")}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-500">{errors.description.message}</p>
          )}
        </div>

        {/* Active Status Switch */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <Controller
            name="is_active"
            control={control}
            render={({ field }) => (
              <Switch
                checked={field.value}
                onChange={field.onChange}
                label="Active in Mobile Discovery"
                description="When enabled, mobile app users can see and select this tag during profile creation and matching filters."
              />
            )}
          />
        </div>

        {/* Localized Labels Section */}
        <div className="space-y-3 pt-2">
          <div className="border-b border-slate-200 pb-2 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Multi-Language Localizations (Indian Locales)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Provide translated strings in regional scripts for inclusive mobile onboarding across Indian languages.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {nonDefaultLanguages.map((lang) => (
              <div key={lang.code}>
                <Input
                  label={lang.name}
                  placeholder={`Localized in ${lang.name.split(" ")[0]}`}
                  {...register(`localized_labels.${lang.code}`)}
                />
              </div>
            ))}
          </div>
        </div>
      </form>
    </Drawer>
  );
};
