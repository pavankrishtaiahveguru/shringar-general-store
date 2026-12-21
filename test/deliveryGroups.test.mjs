import test from "node:test";
import assert from "node:assert/strict";
import { groupDeliveryServices } from "../src/lib/deliveryGroups.js";

const svc = (service) => ({ service });

test("services are grouped as designed and empty groups are hidden", () => {
  const groups = groupDeliveryServices(
    ["DELHIVERY_SURFACE", "DTDC_SURFACE", "DTDC_AIR", "RAPIDO_LOCAL"].map(svc),
  );
  assert.deepEqual(groups.map((g) => g.id), ["air", "standard", "local"]);
  assert.deepEqual(groups[1].items.map((i) => i.service), ["DELHIVERY_SURFACE", "DTDC_SURFACE"]);
});

test("unknown services are not invented or shown", () => {
  assert.deepEqual(groupDeliveryServices([svc("MYSTERY")]), []);
  assert.deepEqual(groupDeliveryServices([]), []);
});
