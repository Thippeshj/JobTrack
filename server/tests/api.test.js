import {test} from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import User from '../models/User.js';
import Application from '../models/Application.js';
import {payload} from '../routes/applications.js';

process.env.JWT_SECRET='test-only-secret-not-for-production-123456';

function bearer(userId='507f1f77bcf86cd799439011'){
  return jwt.sign({sub:userId},process.env.JWT_SECRET,{expiresIn:'8h',algorithm:'HS256'});
}

test('health and protected endpoints reject unauthenticated access',async()=>{
  assert.equal((await request(app).get('/api/health')).status,200);
  assert.equal((await request(app).get('/api/applications')).status,401);
  assert.equal((await request(app).get('/api/stats')).status,401);
  assert.equal((await request(app).post('/api/applications').send({company:'Acme',position:'Engineer',appliedDate:'2026-12-15'})).status,401);
});

test('registration validation rejects malformed input',async()=>{
  const cases=[
    {},
    {name:'',email:'user@example.com',password:'password123'},
    {name:'Test User',email:'not-an-email',password:'password123'},
    {name:'Test User',email:'user@example.com',password:'short'},
    {name:'x'.repeat(101),email:'user@example.com',password:'password123'},
  ];
  for(const body of cases){
    const response=await request(app).post('/api/auth/register').send(body);
    assert.equal(response.status,400);
    assert.match(response.body.message,/valid name, email and password/i);
  }
});

test('invalid login input and credentials are rejected',async()=>{
  const invalidType=await request(app).post('/api/auth/login').send({email:'user@example.com',password:123});
  assert.equal(invalidType.status,400);

  const oversized=await request(app).post('/api/auth/login').send({email:'user@example.com',password:'x'.repeat(73)});
  assert.equal(oversized.status,400);
  assert.equal(invalidType.body.message,'Invalid credentials');
});

test('malformed, invalid-secret, and expired JWT tokens are rejected',async()=>{
  const expired=bearer();
  const decoded=jwt.decode(expired);
  const expiredToken=jwt.sign({sub:decoded.sub},process.env.JWT_SECRET,{expiresIn:-1,algorithm:'HS256'});
  const wrongSecret=jwt.sign({sub:'507f1f77bcf86cd799439011'},'different-secret-that-is-at-least-32-chars',{expiresIn:'8h',algorithm:'HS256'});

  for(const token of ['not-a-jwt',expiredToken,wrongSecret]){
    const response=await request(app).get('/api/applications').set('Authorization',`Bearer ${token}`);
    assert.equal(response.status,401);
    assert.equal(response.body.message,'Please sign in again');
  }

  const missingBearer=await request(app).get('/api/applications').set('Authorization',bearer());
  assert.equal(missingBearer.status,401);
});

test('application payload validation allows only known fields and valid types',()=>{
  assert.deepEqual(payload({company:'Acme',userId:'other'}),{company:'Acme'});
  assert.deepEqual(payload({interviewDate:null,followUpDate:null}),{interviewDate:null,followUpDate:null});
  assert.throws(()=>payload({company:{$ne:null}}));
  assert.throws(()=>payload({notes:42}));

  const missingAppliedDate=new Application({company:'Acme',position:'Engineer'});
  assert.ok(missingAppliedDate.validateSync().errors.appliedDate);
  assert.ok(new Application({status:'invalid'}).validateSync().errors.status);
  assert.ok(new Application({company:'Acme',position:'Engineer',appliedDate:'2026-12-15',jobUrl:'ftp://example.com'}).validateSync().errors.jobUrl);
});

test('invalid application IDs are rejected before database lookup',async()=>{
  const token=bearer();
  for(const method of ['get','put','delete']){
    const response=await request(app)[method]('/api/applications/not-an-object-id').set('Authorization',`Bearer ${token}`).send({status:'Interview'});
    assert.equal(response.status,400);
    assert.equal(response.body.message,'Invalid application ID');
  }
});

test('database integration: auth, CRUD, isolation and stats',{
  skip:!process.env.TEST_MONGO_URI,
},async()=>{
  const dbName='jobtrack_test_'+Date.now();
  await mongoose.connect(process.env.TEST_MONGO_URI,{dbName});

  try{
    await User.init();
    const register=async(email)=>request(app).post('/api/auth/register').send({
      name:'Test User',
      email,
      password:'test-password-123',
    });
    const a=await register('a@example.com');
    const b=await register('b@example.com');
    assert.equal(a.status,201);
    assert.equal(b.status,201);

    const token=a.body.token;
    const other=b.body.token;
    const call=(method,path,t=token)=>request(app)[method](path).set('Authorization','Bearer '+t);

    assert.equal((await register('a@example.com')).status,409);
    assert.equal((await request(app).post('/api/auth/login').send({email:'a@example.com',password:'test-password-123'})).status,200);
    assert.equal((await request(app).post('/api/auth/login').send({email:'a@example.com',password:'wrong-password'})).status,401);
    assert.equal((await call('post','/api/applications').send({company:'Acme'})).status,400);

    const created=await call('post','/api/applications').send({
      company:'Acme',
      position:'Intern',
      appliedDate:'2026-12-15',
    });
    assert.equal(created.status,201);
    assert.equal(created.body.company,'Acme');
    assert.equal(mongoose.isValidObjectId(created.body.userId),true);

    const path='/api/applications/'+created.body._id;
    assert.equal((await call('get',path)).status,200);
    assert.equal((await call('get',path,other)).status,404);
    assert.equal((await call('put',path,other).send({status:'Offered'})).status,404);
    assert.equal((await call('delete',path,other)).status,404);
    assert.equal((await call('get','/api/applications',other)).body.length,0);

    assert.deepEqual((await call('get','/api/stats',other)).body,{
      total:0,Applied:0,Shortlisted:0,Interview:0,Offered:0,Rejected:0,Withdrawn:0,
    });
    assert.deepEqual((await call('get','/api/stats')).body,{
      total:1,Applied:1,Shortlisted:0,Interview:0,Offered:0,Rejected:0,Withdrawn:0,
    });

    assert.equal((await call('put',path).send({status:'Interview'})).body.status,'Interview');
    assert.deepEqual((await call('get','/api/stats')).body,{
      total:1,Applied:0,Shortlisted:0,Interview:1,Offered:0,Rejected:0,Withdrawn:0,
    });

    assert.equal((await call('delete',path)).status,204);
    assert.equal((await call('get',path)).status,404);
    assert.deepEqual((await call('get','/api/stats')).body,{
      total:0,Applied:0,Shortlisted:0,Interview:0,Offered:0,Rejected:0,Withdrawn:0,
    });
  }finally{
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
