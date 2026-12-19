import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { Category, Subcategory, Brand } from '../models/subDetails.js';
import Product from '../models/productModel.js';
import { deleteProductSubDetails, editProductSubDetails, addProductSubDetails } from '../controllers/productController.js';
import Organization from '../models/OragnizationModel.js';

const orgId = String(new mongoose.Types.ObjectId());
const id = String(new mongoose.Types.ObjectId());
const response = () => ({ status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } });

test('Category schema retains legacy contracts and defaults images to null', () => {
  for (const under of [undefined, 'hotel', 'restaurant', 'bar']) {
    const row = new Category({ category: 'Legacy', under, category_id: 'tally-external-id', cmp_id: orgId, Primary_user_id: id });
    assert.equal(row.validateSync(), undefined);
    assert.equal(row.image_key, null);
  }
  assert.equal(Category.collection.collectionName, 'categories');
  const row = new Category({ category: 'Gin', under: 'bar', category_id: id, cmp_id: orgId, Primary_user_id: id, image_key: 'gin' });
  assert.equal(row.image_key, 'gin');
});

test('ERP category endpoint blocks referenced Bar and Food categories', async (t) => {
  t.mock.method(Category, 'findOne', async () => ({ under: 'bar' }));
  const remove = t.mock.method(Category, 'findOneAndDelete', async () => ({ _id: id }));
  const products = t.mock.method(Product, 'exists', async () => ({ _id: id }));
  const children = t.mock.method(Subcategory, 'exists', async () => null);
  const req = { params: { orgId, id }, query: { type: 'category' } };
  let res = response();
  await deleteProductSubDetails(req, res);
  assert.equal(res.code, 409);
  assert.equal(remove.mock.callCount(), 0);
  assert.deepEqual(products.mock.calls[0].arguments[0], { cmp_id: orgId, category: id });
  assert.deepEqual(children.mock.calls[0].arguments[0], { cmp_id: orgId, category_id: id });
  products.mock.mockImplementation(async () => null);
  children.mock.mockImplementation(async () => ({ _id: id }));
  Category.findOne.mock.mockImplementation(async () => ({ under: 'restaurant' }));
  res = response();
  await deleteProductSubDetails(req, res);
  assert.equal(res.code, 409);
  assert.equal(remove.mock.callCount(), 0);
  children.mock.mockImplementation(async () => null);
  res = response();
  await deleteProductSubDetails(req, res);
  assert.equal(res.code, 200);
  assert.deepEqual(remove.mock.calls[0].arguments[0], { _id: id, cmp_id: orgId });
});

test('Hotel and other ERP master deletion behavior remains unchanged', async (t) => {
  t.mock.method(Category, 'findOne', async () => ({ under: 'hotel' }));
  t.mock.method(Category, 'findOneAndDelete', async () => ({ _id: id }));
  const products = t.mock.method(Product, 'exists', async () => { throw Error('Not a Bar/Food category'); });
  const res = response();
  await deleteProductSubDetails({ params: { orgId, id }, query: { type: 'bedType' } }, res);
  assert.equal(res.code, 200);
  assert.equal(products.mock.callCount(), 0);
  t.mock.method(Brand, 'findOneAndDelete', async () => ({ _id: id }));
  const brandRes = response();
  await deleteProductSubDetails({ params: { orgId, id }, query: { type: 'brand' } }, brandRes);
  assert.equal(brandRes.code, 200);
});

test('legacy ERP creation and rename retain their payloads and preserve a stored image', async (t) => {
  t.mock.method(Organization, 'findOne', async () => ({}));
  t.mock.method(Category, 'findOne', async () => null);
  const save = t.mock.method(Category.prototype, 'save', async function () {
    assert.equal(this.category, 'Starters');
    assert.equal(this.under, 'restaurant');
    assert.equal(this.image_key, null);
    assert.equal(this.Primary_user_id.toString(), id);
    return this;
  });
  const created = response();
  await addProductSubDetails({ params: { orgId }, pUserId: id, body: { 'Regional Food Category': 'Starters' } }, created);
  assert.equal(created.code, 201);
  assert.equal(save.mock.callCount(), 1);
  Category.findOne.mock.mockImplementation(async () => ({ category: 'Whisky', under: 'bar', image_key: 'gin' }));
  const update = t.mock.method(Category, 'updateOne', async () => ({ matchedCount: 1, modifiedCount: 1 }));
  const edited = response();
  await editProductSubDetails({ params: { orgId, id }, query: { type: 'category' }, body: { category: 'Gin' } }, edited);
  assert.equal(edited.code, 200);
  assert.deepEqual(update.mock.calls[0].arguments[1], { category: 'Gin' });
  assert.equal(edited.data.data.image_key, 'gin');
});
