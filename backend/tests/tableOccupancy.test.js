import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Table from '../models/TableModel.js';
import Kot from '../models/kotModal.js';
import Sale from '../models/salesModel.js';
import { updateTable, deleteTable } from '../controllers/restaurantController.js';

const id = new mongoose.Types.ObjectId();
const cmp_id = new mongoose.Types.ObjectId();
const response = () => ({ status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } });
const request = (seats) => ({ params: { id }, body: { tableNumber: '1', description: '', seats } });

test('generic occupancy schema validates and retains default zero with default seating capacity', () => {
  const table = new Table({ cmp_id });
  assert.equal(table.occupancy.occupiedSeats, 0);
  assert.equal(table.seats, 4);
  table.occupancy = { status: 'occupied', module: 'any-module', reference_id: id, occupiedSeats: 2, occupiedAt: new Date() };
  assert.equal(table.validateSync(), undefined);
  table.occupancy.status = 'invalid';
  assert.ok(table.validateSync()?.errors['occupancy.status']);
  for (const count of [-1, 1.5]) {
    table.occupancy.occupiedSeats = count;
    assert.ok(table.validateSync()?.errors['occupancy.occupiedSeats']);
  }
});

test('capacity edit rejects shrinking or clearing below occupied seats', async (t) => {
  t.mock.method(Table, 'findById', async () => new Table({ _id: id, cmp_id, seats: 6, occupancy: { occupiedSeats: 4 } }));
  const write = t.mock.method(Table, 'findOneAndUpdate', async () => { throw Error('must not write'); });
  for (const seats of [3, null]) {
    const res = response();
    await updateTable(request(seats), res);
    assert.equal(res.code, 409);
  }
  assert.equal(write.mock.callCount(), 0);
});

test('capacity edit uses an atomic occupancy predicate and reports concurrent occupancy changes', async (t) => {
  t.mock.method(Table, 'findById', async () => new Table({ _id: id, cmp_id, seats: 6 }));
  t.mock.method(Table, 'findOne', async (filter) => { assert.equal(filter.cmp_id, cmp_id); return null; });
  t.mock.method(Table, 'findOneAndUpdate', async (filter) => {
    assert.deepEqual(filter.$or, [{ 'occupancy.occupiedSeats': { $exists: false } }, { 'occupancy.occupiedSeats': { $lte: 4 } }]);
    return null;
  });
  const res = response();
  await updateTable(request(4), res);
  assert.equal(res.code, 409);
});

test('deletion atomically excludes both generic and legacy occupied tables', async (t) => {
  t.mock.method(Kot, 'exists', async () => null);
  t.mock.method(Sale, 'exists', async () => null);
  t.mock.method(Table, 'findById', async () => new Table({ _id: id, cmp_id }));
  let deleted = null;
  t.mock.method(Table, 'findOneAndDelete', async (filter) => {
    assert.deepEqual(filter, { _id: id, cmp_id, status: { $nin: ['occupied', 'reserved'] }, 'occupancy.reference_id': null, 'occupancy.status': { $ne: 'occupied' }, 'occupancy.occupiedSeats': { $not: { $gt: 0 } } });
    return deleted;
  });
  const blocked = response();
  await deleteTable(request(), blocked);
  assert.equal(blocked.code, 409);
  deleted = { _id: id };
  const allowed = response();
  await deleteTable(request(), allowed);
  assert.equal(allowed.code, 200);
});

test('occupancy-only query writes leave Hotel timestamps untouched; master and legacy writes retain timestamps', async (t) => {
  const updates = [];
  t.mock.method(Table.collection, 'findOneAndUpdate', async (_filter, update) => {
    updates.push(update);
    return { _id: id, cmp_id, status: 'occupied', updatedAt: new Date(0) };
  });
  await Table.findOneAndUpdate({ _id: id }, { $set: { 'occupancy.status': 'occupied', 'occupancy.occupiedSeats': 2 } });
  assert.equal(updates[0].$set.updatedAt, undefined);
  assert.equal(updates[0].$setOnInsert?.createdAt, undefined);
  await Table.findOneAndUpdate({ _id: id }, { seats: 8 });
  assert.ok(updates[1].$set.updatedAt instanceof Date);
  await Table.findOneAndUpdate({ _id: id }, { status: 'available' });
  assert.ok(updates[2].$set.updatedAt instanceof Date);
});

test('occupancy-only document saves preserve the Hotel clock and restore timestamps for later master edits', async (t) => {
  const oldDate = new Date(0);
  const table = Table.hydrate({ _id: id, cmp_id, status: 'occupied', updatedAt: oldDate, seats: 6 });
  const updates = [];
  t.mock.method(Table.collection, 'updateOne', async (_filter, update) => { updates.push(update); return { matchedCount: 1 }; });
  table.set('occupancy.status', 'occupied');
  table.set('occupancy.occupiedSeats', 2);
  await table.save();
  assert.equal(updates[0].$set.updatedAt, undefined);
  assert.equal(table.updatedAt.getTime(), oldDate.getTime());
  assert.equal(table.effectiveStatus, 'available');
  assert.equal(table.$timestamps(), true);
  table.seats = 8;
  await table.save();
  assert.ok(updates[1].$set.updatedAt instanceof Date);
});


test('table deletion and renumbering reject ticket or sale dependencies without writing', async (t) => {
  t.mock.method(Table, 'findById', async () => new Table({ _id: id, cmp_id, tableNumber: '1' }));
  t.mock.method(Table, 'findOne', async () => null);
  t.mock.method(Kot, 'exists', async (filter) => { assert.equal(filter.cmp_id, cmp_id); return { _id: id }; });
  t.mock.method(Sale, 'exists', async () => null);
  const remove = t.mock.method(Table, 'findOneAndDelete', async () => { throw Error('must not delete'); });
  const update = t.mock.method(Table, 'findOneAndUpdate', async () => { throw Error('must not rename'); });
  const deleted = response();
  await deleteTable(request(), deleted);
  assert.equal(deleted.code, 409);
  const renamed = response();
  await updateTable({ ...request(4), body: { tableNumber: 'new', description: '', seats: 4 } }, renamed);
  assert.equal(renamed.code, 409);
  assert.equal(remove.mock.callCount(), 0);
  assert.equal(update.mock.callCount(), 0);
});

test('update and delete reject another authenticated company before checking dependencies or writing', async (t) => {
  t.mock.method(Table, 'findById', async () => new Table({ _id: id, cmp_id, tableNumber: '1' }));
  const update = t.mock.method(Table, 'findOneAndUpdate', async () => { throw Error('must not update'); });
  const remove = t.mock.method(Table, 'findOneAndDelete', async () => { throw Error('must not delete'); });
  for (const handler of [updateTable, deleteTable]) {
    const res = response();
    await handler({ ...request(4), tableCompanyId: String(new mongoose.Types.ObjectId()) }, res);
    assert.equal(res.code, 404);
  }
  assert.equal(update.mock.callCount(), 0);
  assert.equal(remove.mock.callCount(), 0);
});
