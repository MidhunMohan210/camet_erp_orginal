import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { authTableMaster } from '../middlewares/authTableMaster.js';
import User from '../models/secondaryUserModel.js';
import Organization from '../models/OragnizationModel.js';
const claims = { userId: String(new mongoose.Types.ObjectId()), ownerId: String(new mongoose.Types.ObjectId()), companyId: String(new mongoose.Types.ObjectId()) };
const response = () => ({ status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } });

test('Bar authorization validates live membership and scopes existing ERP endpoints to signed company', async (t) => {
  const oldSecret = process.env.JWT_SECRET_KEY_BAR;
  process.env.JWT_SECRET_KEY_BAR = 'erp-bar-table-test';
  t.after(() => { if (oldSecret === undefined) delete process.env.JWT_SECRET_KEY_BAR; else process.env.JWT_SECRET_KEY_BAR = oldSecret; });
  t.mock.method(User, 'findOne', (filter) => {
    assert.equal(filter.organization, claims.companyId);
    assert.equal(filter.primaryUser, claims.ownerId);
    return { lean: async () => ({ _id: claims.userId, primaryUser: claims.ownerId }) };
  });
  t.mock.method(Organization, 'findOne', (filter) => {
    assert.equal(filter.owner, claims.ownerId);
    assert.equal(filter.isApproved, true);
    return { lean: async () => ({ _id: claims.companyId }) };
  });
  const req = { headers: { authorization: `Bearer ${jwt.sign(claims, process.env.JWT_SECRET_KEY_BAR)}` }, params: { cmp_id: claims.companyId }, body: {}, query: {} };
  let called = false;
  await authTableMaster(req, response(), () => { called = true; });
  assert.equal(called, true);
  assert.equal(req.tableCompanyId, claims.companyId);
  assert.equal(req.owner, claims.ownerId);
  req.body.companyId = String(new mongoose.Types.ObjectId());
  const res = response();
  await authTableMaster(req, res, () => assert.fail('must not authorize mismatched company'));
  assert.equal(res.code, 403);
});

test('invalid tokens and revoked company access cannot reach the ERP handlers', async (t) => {
  const oldSecret = process.env.JWT_SECRET_KEY_BAR;
  process.env.JWT_SECRET_KEY_BAR = 'erp-bar-table-test';
  t.after(() => { if (oldSecret === undefined) delete process.env.JWT_SECRET_KEY_BAR; else process.env.JWT_SECRET_KEY_BAR = oldSecret; });
  const lookup = t.mock.method(User, 'findOne', () => ({ lean: async () => null }));
  const req = { headers: { authorization: 'Bearer invalid' }, params: {}, body: {} };
  let res = response();
  await authTableMaster(req, res, () => assert.fail('invalid token'));
  assert.equal(res.code, 401);
  assert.equal(lookup.mock.callCount(), 0);
  req.headers.authorization = `Bearer ${jwt.sign(claims, process.env.JWT_SECRET_KEY_BAR)}`;
  res = response();
  await authTableMaster(req, res, () => assert.fail('revoked membership'));
  assert.equal(res.code, 403);
});
