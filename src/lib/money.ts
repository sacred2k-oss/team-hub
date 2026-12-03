const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2, minimumFractionDigits: 0 })
/** 79 → "79 €" (German format, since customers are in Germany). */
export const formatEUR = (n: number) => eur.format(n)
