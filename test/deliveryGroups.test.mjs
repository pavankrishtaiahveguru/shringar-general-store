import test from "node:test";
import assert from "node:assert/strict";
import { groupDeliveryServices } from "../src/lib/deliveryGroups.js";

const svc = (service) => ({ service });

test("services are grouped as designed and empty groups are hidden", () => {
  const groups = groupDeliveryServices(
    ["DELHIVERY_SURFACE", "DTDC_STANDARD", "RAPIDO_LOCAL"].map(svc),
  );
  assert.deepEqual(groups.map((g) => g.id), ["standard", "local"]);
  assert.deepEqual(groups[0].items.map((i) => i.service), ["DELHIVERY_SURFACE", "DTDC_STANDARD"]);
  assert.deepEqual(groups[1].items.map((i) => i.service), ["RAPIDO_LOCAL"]);
});

test("no TSRTC, Bus Cargo or coming-soon row is ever produced", () => {
  for (const input of [[], [svc("MYSTERY")], [svc("TSRTC_CARGO")], ["DELHIVERY_SURFACE", "DTDC_STANDARD", "RAPIDO_LOCAL"].map(svc)]) {
    const groups = groupDeliveryServices(input);
    assert.ok(!groups.some((g) => g.id === "bus" || /bus/i.test(g.title)));
    assert.ok(!groups.some((g) => g.items.some((i) => i.comingSoon || /tsrtc/i.test(i.service))));
  }
  assert.deepEqual(groupDeliveryServices([]), []);
});

test("unknown services are not invented", () => {
  assert.deepEqual(groupDeliveryServices([svc("MYSTERY")]), []);
});

test("retired services are never grouped or shown", () => {
  const retired = ["DELHIVERY_AIR", "DELHIVERY_STANDARD", "DTDC_SURFACE", "DTDC_AIR", "TSRTC_CARGO"];
  assert.deepEqual(groupDeliveryServices(retired.map(svc)), []);
  const mixed = groupDeliveryServices(
    [...retired, "DELHIVERY_SURFACE", "DTDC_STANDARD", "RAPIDO_LOCAL"].map(svc),
  );
  assert.deepEqual(
    mixed.flatMap((g) => g.items.map((i) => i.service)),
    ["DELHIVERY_SURFACE", "DTDC_STANDARD", "RAPIDO_LOCAL"],
  );
  assert.ok(mixed.every((g) => g.items.length > 0));
  assert.ok(!mixed.some((g) => g.id === "air"));
});
