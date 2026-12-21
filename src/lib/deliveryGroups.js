const GROUPS = [
  { id: "air", title: "Air Services", icon: "✈️", services: ["DELHIVERY_AIR"] },
  {
    id: "standard",
    title: "Standard & Surface Services",
    icon: "🚚",
    services: ["DELHIVERY_STANDARD", "DELHIVERY_SURFACE", "DTDC_STANDARD"],
  },
  { id: "local", title: "Local Delivery", icon: "🛵", services: ["RAPIDO_LOCAL"] },
];

export function groupDeliveryServices(services) {
  const byId = new Map(services.map((service) => [service.service, service]));
  return GROUPS.map((group) => ({
    ...group,
    items: group.services
      .map((id) => byId.get(id))
      .filter(Boolean),
  })).filter((group) => group.items.length > 0);
}
