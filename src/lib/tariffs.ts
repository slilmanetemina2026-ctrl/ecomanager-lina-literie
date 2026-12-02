import type { Tariff } from "./types";

const PRICE: Record<string, [number, number, number]> = {};

function set(codes: string[], price: [number, number, number]) {
  for (const code of codes) PRICE[code] = price;
}

set(["16", "09", "10", "26", "35", "42"], [500, 350, 250]);
set(
  ["02", "06", "13", "15", "19", "22", "23", "25", "27", "31", "34", "43", "44", "46", "48"],
  [700, 500, 350]
);
set(
  ["04", "05", "12", "14", "17", "18", "20", "21", "24", "28", "29", "36", "38", "40", "41", "45"],
  [850, 600, 400]
);
set(
  ["01", "03", "07", "08", "11", "30", "32", "33", "37", "39", "47", "49", "50", "51", "52", "53", "54", "55", "56", "57", "58"],
  [1200, 850, 500]
);

export function shopTariff(code: string): Tariff {
  const price = PRICE[code] ?? [900, 650, 400];
  return { wilayaCode: code, domicile: price[0], stopDesk: price[1], returnFee: price[2] };
}

export function carrierTariff(code: string): Tariff {
  const base = shopTariff(code);
  return {
    wilayaCode: code,
    domicile: Math.max(250, base.domicile - 150),
    stopDesk: Math.max(200, base.stopDesk - 100),
    returnFee: base.returnFee
  };
}

export function allShopTariffs(codes: string[]) {
  return codes.map(shopTariff);
}

export function allCarrierTariffs(codes: string[]) {
  return codes.map(carrierTariff);
}
