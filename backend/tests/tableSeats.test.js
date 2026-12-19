import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Table from "../models/TableModel.js";
import { saveTableNumber, updateTable, getTables } from "../controllers/restaurantController.js";

const cmp_id = new mongoose.Types.ObjectId();
const id = String(new mongoose.Types.ObjectId());
const response = () => ({
  status(code) { this.code = code; return this; },
  json(data) { this.data = data; return this; },
});
const request = (body) => ({ params: { cmp_id, id }, body });

test("schema defaults seats and preserves timestamps and status virtual", () => {
  const updatedAt = new Date(Date.now() - 25 * 60 * 60 * 1000);
  const table = new Table({ cmp_id, tableNumber: "1", status: "occupied", updatedAt });
  assert.equal(table.validateSync(), undefined);
  assert.equal(table.seats, 4);
  assert.equal(table.toJSON().seats, 4);
  assert.equal(Table.schema.options.timestamps, true);
  assert.equal(table.status, "occupied");
  assert.equal(table.toJSON().effectiveStatus, "available");
  table.seats = 4;
  assert.equal(table.validateSync(), undefined);
  assert.equal(table.toJSON().effectiveStatus, "available");
  for (const seats of [1, 12]) {
    table.seats = seats;
    assert.equal(table.validateSync(), undefined);
  }
  for (const seats of [0, -1, 1.5, 13, NaN, Infinity, null]) {
    table.seats = seats;
    assert.ok(table.validateSync()?.errors.seats, String(seats));
  }
});

test("create and edit reject invalid capacity before accessing the database", async () => {
  for (const controller of [saveTableNumber, updateTable]) {
    for (const seats of [0, -2, 2.5, 13, "4", "", true, [], {}, Infinity]) {
      const res = response();
      await controller(request({ tableNumber: "1", description: "", seats }), res);
      assert.equal(res.code, 400);
      assert.equal(res.data.message, "Seats must be a whole number between 1 and 12");
    }
  }
});

test("create preserves configured seats and defaults omitted or blank capacities", async (t) => {
  t.mock.method(Table, "findOne", async () => null);
  t.mock.method(Table.prototype, "save", async function () {
    assert.equal(this.validateSync(), undefined);
    return this;
  });
  for (const body of [{ seats: 1 }, { seats: 6 }, { seats: 12 }, {}, { seats: null }]) {
    const res = response();
    await saveTableNumber(request({ tableNumber: "1", description: "Patio", ...body }), res);
    assert.equal(res.code, 201);
    assert.equal(res.data.table.seats, body.seats ?? 4);
    assert.equal(res.data.table.status, "available");
  }
});

test("edit sets, preserves or clears seats without changing status", async (t) => {
  const stored = new Table({ _id: id, cmp_id, tableNumber: "1", seats: 4, status: "occupied" });
  t.mock.method(Table, "findById", async () => stored);
  t.mock.method(Table, "findOne", async () => null);
  const updates = [];
  t.mock.method(Table, "findOneAndUpdate", async (filter, update, options) => {
    assert.equal(filter._id, id);
    assert.equal(options.runValidators, true);
    assert.equal(Object.hasOwn(update, "status"), false);
    updates.push(update);
    if (update.$unset?.seats) stored.seats = undefined;
    else if (Object.hasOwn(update, "seats")) stored.seats = update.seats;
    return stored;
  });
  for (const [body, expected] of [[{ seats: 12 }, 12], [{}, 12], [{ seats: null }, undefined]]) {
    const res = response();
    await updateTable(request({ tableNumber: "1", description: "Patio", ...body }), res);
    assert.equal(res.code, 200);
    assert.equal(res.data.table.seats, expected);
    assert.equal(res.data.table.status, "occupied");
  }
  assert.equal(Object.hasOwn(updates[1], "seats"), false);
  assert.equal(Object.hasOwn(updates[1], "$unset"), false);
  assert.deepEqual(updates[2].$unset, { seats: 1 });
});

test("fetch returns seating capacity alongside legacy records and existing virtuals", async (t) => {
  t.mock.method(Table, "find", async (filter) => {
    assert.deepEqual(filter, { cmp_id });
    return [
      Table.hydrate({ cmp_id, tableNumber: "1", seats: 6, status: "available" }),
      Table.hydrate({ cmp_id, tableNumber: "2", status: "available" }),
      Table.hydrate({ cmp_id, tableNumber: "3", seats: null, status: "occupied",
        updatedAt: new Date(Date.now() - 25 * 60 * 60 * 1000),
        occupancy: { occupiedSeats: 2 } }),
      Table.hydrate({ cmp_id, tableNumber: "4", seats: 2, status: "available" }),
    ];
  });
  const res = response();
  await getTables(request({}), res);
  assert.equal(res.code, 200);
  const tables = JSON.parse(JSON.stringify(res.data.tables));
  assert.deepEqual(tables.map((table) => table.seats), [6, 4, 4, 2]);
  assert.equal(tables[2].status, "occupied");
  assert.equal(tables[2].effectiveStatus, "available");
  assert.equal(tables[2].occupancy.occupiedSeats, 2);
  assert.equal(tables[0].effectiveStatus, "available");
});
