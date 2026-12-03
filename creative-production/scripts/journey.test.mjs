import test from 'node:test';
import assert from 'node:assert/strict';
import { cameraAt, project, fitAsset, envelope, journeyTrack, FRAMES } from '../src/spatial.ts';
import { makeJourneyScore } from './journey-score.mjs';

test('camera passes exact authored keyframes and remains continuous near them', () => {
  for (const {frame,x,y,zoom} of journeyTrack) {
    assert.deepEqual(cameraAt(frame), {x,y,zoom});
    if (frame > 0 && frame < FRAMES-1) {
      const before=cameraAt(frame-.01), after=cameraAt(frame+.01);
      assert.ok(Math.hypot(after.x-before.x,after.y-before.y)<.01);
      assert.ok(Math.abs(after.zoom-before.zoom)<.0001);
    }
  }
  assert.deepEqual(cameraAt(-100),cameraAt(0));
  assert.deepEqual(cameraAt(99999),cameraAt(FRAMES-1));
});

test('depth projection produces parallax and a centered camera focus', () => {
  const camera={x:100,y:960,zoom:1};
  assert.deepEqual(project({x:100,y:960},0,camera),{x:540,y:960,scale:1});
  const point={x:500,y:1200};
  const far=project(point,300,camera),near=project(point,-200,camera);
  assert.ok(near.scale>far.scale);
  assert.ok(near.x>far.x);
  assert.ok(near.y>far.y);
  assert.throws(()=>project(point,-1400,camera),/Invalid projection/);
});

test('asset fit preserves native proportions and stays within requested bounds', () => {
  const a=fitAsset(716,1298,720,1090);
  assert.ok(a.width<=720 && a.height<=1090);
  assert.ok(Math.abs(a.width/a.height-716/1298)<1e-9);
  assert.throws(()=>fitAsset(0,100,400,600),/Invalid asset/);
});

test('motion envelope fades cleanly and is bounded', () => {
  assert.equal(envelope(0,10,80),0);
  assert.equal(envelope(50,10,80),1);
  assert.equal(envelope(80,10,80),0);
  for(let f=0;f<100;f++)assert.ok(envelope(f,10,80)>=0 && envelope(f,10,80)<=1);
});

test('journey scratch score has deterministic PCM and bounded peak', () => {
  const audio=makeJourneyScore(2,8000);
  assert.deepEqual(audio,makeJourneyScore(2,8000));
  assert.equal(audio.toString('ascii',0,4),'RIFF');
  assert.equal(audio.readUInt32LE(24),8000);
  assert.equal(audio.readUInt32LE(40),32000);
  let peak=0,squares=0;
  for(let i=44;i<audio.length;i+=2){
    const sample=audio.readInt16LE(i)/32767;
    peak=Math.max(peak,Math.abs(sample));squares+=sample*sample;
  }
  assert.ok(peak<=.861);
  assert.ok(Math.sqrt(squares/16000)>.07);
  assert.throws(()=>makeJourneyScore(1000),/Invalid score settings/);
});
