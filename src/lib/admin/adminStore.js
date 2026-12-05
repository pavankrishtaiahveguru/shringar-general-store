const seeds = {
  coupons: [
    {
      id: "cpn-1",
      code: "SHRINGAR10",
      description: "Storewide welcome offer",
      discountType: "Percentage",
      discountValue: 10,
      minimumAmount: 999,
      maximumDiscount: 500,
      usageLimit: 100,
      perCustomerLimit: 1,
      startDate: "2026-11-01",
      endDate: "2026-12-31",
      active: true,
      categories: [],
      products: [],
    },
  ],
};

function getSeed(key) {
  return structuredClone(seeds[key] ?? []);
}

export function readAdminData(key) {
  if (typeof window === "undefined") return getSeed(key);
  try {
    const saved = window.localStorage.getItem(`sgs-admin-${key}`);
    return saved ? JSON.parse(saved) : getSeed(key);
  } catch {
    return getSeed(key);
  }
}

export function writeAdminData(key, value) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(`sgs-admin-${key}`, JSON.stringify(value));
}

export function resetAdminData(key) {
  const seed = getSeed(key);
  writeAdminData(key, seed);
  return seed;
}
