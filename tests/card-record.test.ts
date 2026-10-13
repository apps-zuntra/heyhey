import test from 'node:test';
import assert from 'node:assert/strict';
import { employeeFromRecord, employeeToRecord } from '../src/lib/card-record';
import { csvDocument } from '../src/utils/csv';
import { publicPageUrl } from '../src/utils/presentation';

test('custom RPC storage round-trips card identity, template, contacts and specialist details', () => {
  const data = {full_name:'Alex', job_title:'Designer', card_template:'linen' as const, department_id:'design', email:'private@example.test', channel_visibility:{email:false}, artwork_settings:{focal_x:72,overlay_strength:24}, event_details:{event_name:'Summit'}, slug:'alex'};
  const encoded=employeeToRecord(data);
  // Emulate the fields persisted by the checked-in custom-auth SQL.
  const decoded=employeeFromRecord({id:'card',name:encoded.name,title:encoded.title,template_id:encoded.template_id,channels:encoded.channels,meta:encoded.meta});
  assert.equal(decoded.full_name,'Alex'); assert.equal(decoded.job_title,'Designer');
  assert.equal(decoded.card_template,'linen'); assert.equal(decoded.department_id,'design');
  assert.equal(decoded.email,data.email); assert.equal(decoded.channel_visibility?.email,false);
  assert.equal(decoded.event_details?.event_name,'Summit');
  assert.deepEqual(decoded.artwork_settings,{focal_x:72,overlay_strength:24});
  assert.equal(JSON.stringify(encoded.meta).includes(data.email),false);
});
test('status-only edits preserve contacts and metadata', () => {
  const previous={id:'card',name:'Alex',template_id:'folio',channels:[{type:'email',value:'alex@example.test',hidden:true}],meta:{employee_id:'A1',location:'London'}};
  const encoded=employeeToRecord({is_active:false},previous);
  assert.equal(encoded.channels[0].value,'alex@example.test'); assert.equal(encoded.channels[0].hidden,true);
  assert.equal(encoded.meta.location,'London'); assert.equal(encoded.template_id,'folio');
});
test('flat public RPC with filtered channels cannot recreate hidden contact values', () => {
  const decoded=employeeFromRecord({id:'card',name:'Alex',channels:[],meta:{email:'do-not-expose@example.test'}});
  assert.equal(decoded.email,''); assert.equal(decoded.full_name,'Alex');
});
test('CSV preserves quotes, hash characters and newlines and neutralizes formulas', () => {
  const csv=csvDocument([['Name','Note'],['Alex #1','He said "Hi"\nThen left'],['=1+1',null]]);
  assert.ok(csv.includes('"Alex #1"')); assert.ok(csv.includes('"He said ""Hi""\nThen left"'));
  assert.ok(csv.includes('"\'=1+1",""')); assert.ok(csv.startsWith('\uFEFF'));
});
test('public event links encode identifiers as one path segment', () => {
  assert.ok(publicPageUrl('event','summit/#1').endsWith('/event/summit%2F%231'));
});
