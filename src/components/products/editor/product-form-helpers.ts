import {
  SUPPORTED_COUNTRIES,
  SUPPORTED_MARKETS,
  type ProductFormValues,
} from "@/lib/products/schemas";
import type {
  CreateProductPayload,
  ProductDetail,
  ProductStatus,
  ProductTaxesMap,
  ProductVariantInput,
  VariantPricesInputMap,
  VariantPricesMap,
} from "@/types/product";

function toNumericString(val: string | number | null | undefined): string {
  if (val === null || val === undefined || val === "") {
    return "";
  }
  const num = Number(val);
  if (!Number.isFinite(num)) {
    return "";
  }
  return String(num);
}

function toNullableTrimmed(val: string): string | null {
  const trimmed = val.trim();
  return trimmed === "" ? null : trimmed;
}

function toNullableNumber(val: string): number | null {
  const trimmed = val.trim();
  if (trimmed === "") return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

function createDefaultTaxesForm(): ProductFormValues["taxes"] {
  return {
    IN: { label: SUPPORTED_MARKETS.IN.defaultTaxLabel, rate: "0" },
    US: { label: SUPPORTED_MARKETS.US.defaultTaxLabel, rate: "0" },
  };
}

function mapProductTaxesToForm(
  taxes?: Partial<ProductTaxesMap> | null
): ProductFormValues["taxes"] {
  return {
    IN: {
      label:
        taxes?.IN?.label?.trim() || SUPPORTED_MARKETS.IN.defaultTaxLabel,
      rate: toNumericString(taxes?.IN?.rate) || "0",
    },
    US: {
      label:
        taxes?.US?.label?.trim() || SUPPORTED_MARKETS.US.defaultTaxLabel,
      rate: toNumericString(taxes?.US?.rate) || "0",
    },
  };
}

function buildProductTaxesPayload(
  formTaxes: ProductFormValues["taxes"]
): ProductTaxesMap {
  const result = {} as ProductTaxesMap;

  for (const country of SUPPORTED_COUNTRIES) {
    const entry = formTaxes[country];
    const parsedRate = Number(entry.rate.trim() || 0);
    result[country] = {
      label: entry.label.trim() || SUPPORTED_MARKETS[country].defaultTaxLabel,
      rate: Number.isFinite(parsedRate)
        ? Math.round(parsedRate * 100) / 100
        : 0,
    };
  }

  return result;
}

function createEmptyPricesForm(): ProductFormValues["variants"][number]["prices"] {
  return {
    IN: { price: "", salePrice: "" },
    US: { price: "", salePrice: "" },
  };
}

function mapVariantPricesToForm(
  prices?: VariantPricesMap | null
): ProductFormValues["variants"][number]["prices"] {
  return {
    IN: {
      price: toNumericString(prices?.IN?.price),
      salePrice: toNumericString(prices?.IN?.salePrice),
    },
    US: {
      price: toNumericString(prices?.US?.price),
      salePrice: toNumericString(prices?.US?.salePrice),
    },
  };
}

function buildVariantPricesPayload(
  formPrices?: ProductFormValues["variants"][number]["prices"]
): VariantPricesInputMap {
  const result: VariantPricesInputMap = {};

  for (const country of SUPPORTED_COUNTRIES) {
    const entry = formPrices?.[country];
    if (!entry || entry.price.trim() === "") {
      continue;
    }

    const regular = Number(entry.price.trim());
    if (!Number.isFinite(regular)) {
      continue;
    }

    result[country] = {
      currency: SUPPORTED_MARKETS[country].currency,
      price: regular,
      salePrice: toNullableNumber(entry.salePrice),
    };
  }

  return result;
}

export function createEmptyVariantRow(
  optionValues: Record<string, string> = {},
  isDefault = false
): ProductFormValues["variants"][number] {
  return {
    sku: "",
    title: "",
    optionValues,
    prices: createEmptyPricesForm(),
    stockQuantity: "0",
    lowStockThreshold: "5",
    isActive: true,
    isDefault,
  };
}

export function getProductFormDefaultValues(
  product?: ProductDetail | null
): ProductFormValues {
  if (!product) {
    return {
      name: "",
      slug: "",
      categoryId: "",
      productType: "simple",
      status: "draft",
      shortDescription: "",
      description: "",
      traditionalSignificance: "",
      wearingInstructions: "",
      careInstructions: "",
      specifications: [],
      variantOptions: [],
      taxes: createDefaultTaxesForm(),
      hsnCode: "",
      certificateLabel: "",
      weightGrams: "",
      lengthCm: "",
      widthCm: "",
      heightCm: "",
      shippingNotes: "",
      isFeatured: false,
      isBestSeller: false,
      seoTitle: "",
      seoDescription: "",
      variants: [
        {
          sku: "",
          title: "Default",
          optionValues: {},
          prices: createEmptyPricesForm(),
          stockQuantity: "0",
          lowStockThreshold: "5",
          isActive: true,
          isDefault: true,
        },
      ],
    };
  }

  const mappedVariants: ProductFormValues["variants"] =
    product.variants.length > 0
      ? product.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          title: v.title ?? "",
          optionValues: v.optionValues ? { ...v.optionValues } : {},
          prices: mapVariantPricesToForm(v.prices),
          stockQuantity: String(v.stockQuantity),
          lowStockThreshold: String(v.lowStockThreshold),
          isActive: v.isActive,
          isDefault: v.isDefault,
        }))
      : [createEmptyVariantRow({}, true)];

  return {
    name: product.name,
    slug: product.slug,
    categoryId: product.categoryId ?? "",
    productType: product.productType,
    status: product.status,
    shortDescription: product.shortDescription ?? "",
    description: product.description ?? "",
    traditionalSignificance: product.traditionalSignificance ?? "",
    wearingInstructions: product.wearingInstructions ?? "",
    careInstructions: product.careInstructions ?? "",
    specifications: Array.isArray(product.specifications)
      ? product.specifications.map((s) => ({ key: s.key, value: s.value }))
      : [],
    variantOptions: Array.isArray(product.variantOptions)
      ? product.variantOptions.map((o) => ({
          name: o.name,
          values: [...o.values],
        }))
      : [],
    taxes: mapProductTaxesToForm(product.taxes),
    hsnCode: product.hsnCode ?? "",
    certificateLabel: product.certificate?.label ?? "",
    weightGrams:
      product.shipping.weightGrams !== null &&
      product.shipping.weightGrams !== undefined
        ? String(product.shipping.weightGrams)
        : "",
    lengthCm: toNumericString(product.shipping.lengthCm),
    widthCm: toNumericString(product.shipping.widthCm),
    heightCm: toNumericString(product.shipping.heightCm),
    shippingNotes: product.shipping.shippingNotes ?? "",
    isFeatured: product.isFeatured,
    isBestSeller: product.isBestSeller,
    seoTitle: product.seoTitle ?? "",
    seoDescription: product.seoDescription ?? "",
    variants: mappedVariants,
  };
}

export function buildProductPayload(
  values: ProductFormValues,
  overrideStatus?: ProductStatus
): CreateProductPayload {
  const status = overrideStatus ?? values.status;

  const cleanedSpecs = values.specifications
    .map((s) => ({ key: s.key.trim(), value: s.value.trim() }))
    .filter((s) => s.key.length > 0 && s.value.length > 0);

  const cleanedVariantOptions =
    values.productType === "variant"
      ? values.variantOptions
          .map((opt) => ({
            name: opt.name.trim(),
            values: Array.from(
              new Set(opt.values.map((v) => v.trim()).filter(Boolean))
            ),
          }))
          .filter((opt) => opt.name.length > 0 && opt.values.length > 0)
      : null;

  let variants: ProductVariantInput[];

  if (values.productType === "simple") {
    const first = values.variants[0];
    variants = [
      {
        ...(first?.id ? { id: first.id } : {}),
        ...(first?.sku.trim() ? { sku: first.sku.trim().toUpperCase() } : {}),
        title: first?.title.trim() || "Default",
        optionValues: null,
        prices: buildVariantPricesPayload(first?.prices),
        stockQuantity: Number(first?.stockQuantity || 0),
        lowStockThreshold: Number(first?.lowStockThreshold || 5),
        isActive: first?.isActive ?? true,
        isDefault: true,
        sortOrder: 0,
      },
    ];
  } else {
    const validOptionNames = new Set(
      (cleanedVariantOptions ?? []).map((o) => o.name)
    );

    variants = values.variants.map((row, index) => {
      const filteredOptionValues: Record<string, string> = {};
      for (const [k, v] of Object.entries(row.optionValues ?? {})) {
        const cleanKey = k.trim();
        const cleanVal = v.trim();
        if (
          cleanKey &&
          cleanVal &&
          (validOptionNames.size === 0 || validOptionNames.has(cleanKey))
        ) {
          filteredOptionValues[cleanKey] = cleanVal;
        }
      }

      const fallbackTitle = Object.values(filteredOptionValues).join(" / ");

      return {
        ...(row.id ? { id: row.id } : {}),
        ...(row.sku.trim() ? { sku: row.sku.trim().toUpperCase() } : {}),
        title: row.title.trim() || fallbackTitle || `Variant ${index + 1}`,
        optionValues: filteredOptionValues,
        prices: buildVariantPricesPayload(row.prices),
        stockQuantity: Number(row.stockQuantity || 0),
        lowStockThreshold: Number(row.lowStockThreshold || 5),
        isActive: row.isActive,
        isDefault: row.isDefault,
        sortOrder: index,
      };
    });
  }

  const payload: CreateProductPayload = {
    name: values.name.trim(),
    categoryId: toNullableTrimmed(values.categoryId),
    productType: values.productType,
    status,
    shortDescription: toNullableTrimmed(values.shortDescription),
    description: toNullableTrimmed(values.description),
    traditionalSignificance: toNullableTrimmed(values.traditionalSignificance),
    wearingInstructions: toNullableTrimmed(values.wearingInstructions),
    careInstructions: toNullableTrimmed(values.careInstructions),
    specifications: cleanedSpecs,
    variantOptions: cleanedVariantOptions,
    taxes: buildProductTaxesPayload(values.taxes),
    hsnCode: toNullableTrimmed(values.hsnCode),
    certificateLabel: toNullableTrimmed(values.certificateLabel),
    weightGrams: toNullableNumber(values.weightGrams),
    lengthCm: toNullableNumber(values.lengthCm),
    widthCm: toNullableNumber(values.widthCm),
    heightCm: toNullableNumber(values.heightCm),
    shippingNotes: toNullableTrimmed(values.shippingNotes),
    isFeatured: values.isFeatured,
    isBestSeller: values.isBestSeller,
    seoTitle: toNullableTrimmed(values.seoTitle),
    seoDescription: toNullableTrimmed(values.seoDescription),
    variants,
  };

  if (values.slug.trim() !== "") {
    payload.slug = values.slug.trim().toLowerCase();
  }

  return payload;
}
