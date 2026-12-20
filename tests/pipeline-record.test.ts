import test from 'node:test';
import assert from 'node:assert/strict';
import { pipelineRecordCSV } from '../src/apps/perception/pipeline-record';
import { pipelineResultAnchor } from '../src/apps/perception/pipeline-lesson';

function rows(csv:string){
 // The last field is quoted JSON; none of the preceding fields contain commas.
 const [head,...lines]=csv.trimEnd().split('\r\n');
 const keys=head.split(',');
 return lines.map(line=>{
  const parts=line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  assert.equal(parts.length,keys.length);
  return Object.fromEntries(keys.map((k,i)=>[k,parts[i]]));
 });
}

test('F001 CSV marks future stages pending and does not expose their computed results',()=>{
 const data=rows(pipelineRecordCSV(0,'replace',{delay:3}));
 assert.equal(data.length,8);
 assert.equal(data[0].data_kind,'synthetic_teaching');
 assert.equal(data[0].raw_points,'111');
 assert.match(data[0].settings_json,/""delay"":3/);
 for(const row of data.slice(1)){
  assert.equal(row.state,'pending');
  for(const key of ['reason','pose_id','route_version','publish_attempts','effective_consumptions','acknowledged'])assert.equal(row[key],'');
 }
});

test('F001 CSV shows a version rejection and holds delivery at zero',()=>{
 const during=rows(pipelineRecordCSV(pipelineResultAnchor(6),'replace',{}));
 assert.equal(during[5].state,'blocked');
 assert.equal(during[5].route_version,'V18');
 assert.equal(during[5].proof_version,'V17');
 assert.equal(during[5].reason,'mismatch');
 assert.equal(during[6].state,'pending');
 const data=rows(pipelineRecordCSV(1,'replace',{}));
 assert.equal(data[6].state,'skipped');
 assert.equal(data[7].state,'skipped');
 assert.equal(data[7].effective_consumptions,'0');
});

test('F001 CSV keeps the retry in recovery rather than copying its final count back into delivery',()=>{
 const data=rows(pipelineRecordCSV(1,'restart',{}));
 assert.equal(data[6].publish_attempts,'1');
 assert.equal(data[7].publish_attempts,'2');
 assert.equal(data[7].receiver_arrivals,'2');
 assert.equal(data[7].effective_consumptions,'1');
 assert.equal(data[7].acknowledged,'true');
});
