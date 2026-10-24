import { lineAmount } from "@/lib/calculations";
import { roundCurrency, roundQuantity } from "@/lib/utils";

export type OrderNoteProduct = {
  id: string;
  name: string;
  pricePerKg: number;
  active: boolean;
};

export type OrderNoteLineStatus =
  | "matched"
  | "unknown-product"
  | "inactive-product"
  | "missing-product"
  | "missing-quantity"
  | "invalid-quantity";

export type OrderNoteLine = {
  key: string;
  raw: string;
  noteName: string;
  productName: string | null;
  rawQuantity: string | null;
  quantityKg: number | null;
  amount: number | null;
  status: OrderNoteLineStatus;
  message: string | null;
};

export type OrderNoteItem = {
  product: OrderNoteProduct;
  quantityKg: number;
  amount: number;
};

export type OrderNoteAnalysis = {
  lines: OrderNoteLine[];
  items: OrderNoteItem[];
  problems: OrderNoteLine[];
  totalKg: number;
  subtotal: number;
};

const MAX_QUANTITY_KG = 10_000;

const UNICODE_FRACTIONS: Record<string, number> = {
  "¼": 1 / 4,
  "½": 1 / 2,
  "¾": 3 / 4,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "⅛": 1 / 8,
  "⅜": 3 / 8,
  "⅝": 5 / 8,
  "⅞": 7 / 8,
};

/**
 * Local spelling variants used in customer notes. These are keyed by the
 * normalised catalogue name, so renaming a product simply falls back to the
 * name itself and the fuzzy matcher below.
 */
const PRODUCT_ALIASES: Record<string, string[]> = {
  "besan laddu": ["besan ladu", "besan ladoo"],
  "poha chivda": ["poha chivada", "chivda", "chivada"],
  chakli: ["chakali", "chakri"],
  anarse: ["anarase", "anarsa"],
  karanji: [],
  shankarpali: ["shakarpali", "shankarpara"],
};

const QUANTITY_PATTERN = new RegExp(
  String.raw`(?:` +
    String.raw`(?<mixedWhole>\d+)\s*(?:-|\s)\s*(?<mixedNum>\d+)\s*\/\s*(?<mixedDen>\d+)` +
    String.raw`|(?<fractionNum>\d+)\s*\/\s*(?<fractionDen>\d+)` +
    String.raw`|(?<unicodeWhole>\d+)?\s*(?<unicode>[¼½¾⅓⅔⅛⅜⅝⅞])` +
    String.raw`|(?<decimal>\d+(?:[.,]\d+)?)` +
    String.raw`)` +
    String.raw`\s*(?<unit>kgs?|kilograms?|kilos?|gms?|grams?|g)?` +
    String.raw`(?![\w])`,
  "gi",
);

type ExtractedQuantity = {
  raw: string;
  matchedTexts: string[];
  quantityKg: number | null;
  invalid: boolean;
};

export function analyseOrderNote(
  text: string,
  products: OrderNoteProduct[],
): OrderNoteAnalysis {
  const sourceLines = text
    .split(/\r?\n|;/)
    .map(cleanNoteLine)
    .filter(Boolean);

  const lines: OrderNoteLine[] = [];
  const itemsByProduct = new Map<string, OrderNoteItem>();

  sourceLines.forEach((raw, index) => {
    const quantity = extractQuantity(raw);
    const noteName = tidyName(
      quantity
        ? quantity.matchedTexts.reduce(
            (name, matchedText) => name.replace(matchedText, " "),
            raw,
          )
        : raw,
    );

    let status: OrderNoteLineStatus;
    let message: string | null = null;
    let product: OrderNoteProduct | null = null;

    if (!quantity) {
      status = "missing-quantity";
      message = "No quantity found. Add kg or gm, e.g. 2kg.";
    } else if (quantity.invalid || quantity.quantityKg === null) {
      status = "invalid-quantity";
      message = "Use a quantity between 0.001 kg and 10,000 kg.";
    } else if (!noteName) {
      status = "missing-product";
      message = "Add a product name before the quantity.";
    } else {
      product = findProduct(noteName, products);
      if (!product) {
        status = "unknown-product";
        message = "Not in the catalogue. Add it in Products first.";
      } else if (!product.active) {
        status = "inactive-product";
        message = "Inactive in the catalogue. Activate it in Products.";
      } else {
        status = "matched";
      }
    }

    const quantityKg = quantity?.quantityKg ?? null;
    const amount =
      status === "matched" && product && quantityKg !== null
        ? lineAmount(quantityKg, product.pricePerKg)
        : null;

    lines.push({
      key: `note-line-${index}`,
      raw,
      noteName,
      productName: product?.name ?? null,
      rawQuantity: quantity?.raw ?? null,
      quantityKg,
      amount,
      status,
      message,
    });

    if (status === "matched" && product && quantityKg !== null) {
      const existing = itemsByProduct.get(product.id);
      if (existing) {
        existing.quantityKg = roundQuantity(
          existing.quantityKg + quantityKg,
        );
        existing.amount = lineAmount(
          existing.quantityKg,
          product.pricePerKg,
        );
      } else {
        itemsByProduct.set(product.id, {
          product,
          quantityKg,
          amount: lineAmount(quantityKg, product.pricePerKg),
        });
      }
    }
  });

  const items = [...itemsByProduct.values()];

  return {
    lines,
    items,
    problems: lines.filter((line) => line.status !== "matched"),
    totalKg: roundQuantity(
      items.reduce((sum, item) => sum + item.quantityKg, 0),
    ),
    subtotal: roundCurrency(
      items.reduce((sum, item) => sum + item.amount, 0),
    ),
  };
}

function cleanNoteLine(line: string): string {
  return line
    .replace(/^\s*(?:[-*•·]|\d+[.)](?=\s))\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function tidyName(value: string): string {
  return value
    .replace(/\(\s*\)/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s,;:.+\-–—/*_~]+|[\s,;:.+\-–—/*_~]+$/g, "")
    .trim();
}

function extractQuantity(line: string): ExtractedQuantity | null {
  const matches = [...line.matchAll(QUANTITY_PATTERN)].filter((match) => {
    const index = match.index ?? 0;
    const previous = index > 0 ? line[index - 1] : "";
    return !/[\w.]/.test(previous);
  });
  if (matches.length === 0) return null;

  const withUnit = matches.filter((match) => Boolean(match.groups?.unit));
  // "1 kg 500 gm" is one quantity, while a stray number in the product name
  // should not be added to a line that already has an explicit unit.
  const chosen = withUnit.length > 0 ? withUnit : matches.slice(-1);

  let total = 0;
  let invalid = false;

  for (const match of chosen) {
    const value = quantityFromMatch(match);
    if (value === null) {
      invalid = true;
      continue;
    }
    const unit = match.groups?.unit;
    total += isGramUnit(unit) ? value / 1000 : value;
  }

  const rounded = roundQuantity(total);
  if (
    invalid ||
    !Number.isFinite(rounded) ||
    rounded <= 0 ||
    rounded > MAX_QUANTITY_KG
  ) {
    return {
      raw: chosen.map((match) => match[0].trim()).join(" + "),
      matchedTexts: chosen.map((match) => match[0]),
      quantityKg: null,
      invalid: true,
    };
  }

  return {
    raw: chosen.map((match) => match[0].trim()).join(" + "),
    matchedTexts: chosen.map((match) => match[0]),
    quantityKg: rounded,
    invalid: false,
  };
}

function quantityFromMatch(match: RegExpExecArray): number | null {
  const groups = match.groups ?? {};

  if (groups.mixedWhole) {
    const denominator = Number(groups.mixedDen);
    if (!denominator) return null;
    return Number(groups.mixedWhole) + Number(groups.mixedNum) / denominator;
  }

  if (groups.fractionNum) {
    const denominator = Number(groups.fractionDen);
    if (!denominator) return null;
    const numerator = Number(groups.fractionNum);

    // Jagruti Foods' note shorthand: a bare "1/2" in kilograms means
    // one and a half kilograms (1 kg 500 gm), not half a kilogram.
    // Half a kilogram is written as "0.5kg" or "500 gm".
    if (
      numerator === 1 &&
      denominator === 2 &&
      isKilogramUnit(groups.unit)
    ) {
      return 1.5;
    }

    return numerator / denominator;
  }

  if (groups.unicode) {
    return (
      Number(groups.unicodeWhole ?? 0) +
      (UNICODE_FRACTIONS[groups.unicode] ?? 0)
    );
  }

  const decimal = Number((groups.decimal ?? "").replace(",", "."));
  return Number.isFinite(decimal) ? decimal : null;
}

function isKilogramUnit(unit: string | undefined): boolean {
  if (!unit) return true;
  return /^(?:kgs?|kilos?|kilograms?)$/i.test(unit);
}

function isGramUnit(unit: string | undefined): boolean {
  if (!unit) return false;
  return /^(?:g|gm|gms|gram|grams)$/i.test(unit);
}

function findProduct(
  noteName: string,
  products: OrderNoteProduct[],
): OrderNoteProduct | null {
  const normalized = normalizeName(noteName);
  if (!normalized) return null;

  const noteTokens = normalized.split(" ");
  let best: { product: OrderNoteProduct; score: number } | null = null;

  for (const product of products) {
    for (const alias of aliasesFor(product.name)) {
      if (normalized === alias) return product;

      const aliasTokens = alias.split(" ");
      let score = similarity(normalized, alias);

      // A note such as "homemade chakli" still points at Chakli.
      if (
        aliasTokens.every((token) => noteTokens.includes(token)) &&
        noteTokens.length <= aliasTokens.length + 2
      ) {
        score = Math.max(score, 0.92);
      }

      // A note such as "besan laddu special" still points at Besan Laddu.
      if (
        noteTokens.length >= 2 &&
        noteTokens.every((token) => aliasTokens.includes(token)) &&
        noteTokens.length <= aliasTokens.length + 2
      ) {
        score = Math.max(score, 0.88);
      }

      if (!best || score > best.score) {
        best = { product, score };
      }
    }
  }

  return best && best.score >= 0.8 ? best.product : null;
}

function aliasesFor(productName: string): string[] {
  const name = normalizeName(productName);
  const aliases = new Set<string>([name]);
  for (const alias of PRODUCT_ALIASES[name] ?? []) {
    const normalized = normalizeName(alias);
    if (normalized) aliases.add(normalized);
  }
  return [...aliases];
}

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function similarity(a: string, b: string): number {
  if (a === b) return 1;
  const longest = Math.max(a.length, b.length);
  if (longest === 0) return 1;
  return 1 - levenshteinDistance(a, b) / longest;
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);

  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const substitution = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + substitution,
      );
    }
    previous = current;
  }

  return previous[b.length];
}
