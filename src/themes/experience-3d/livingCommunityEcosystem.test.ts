import assert from 'node:assert/strict';
import test from 'node:test';
import { EXPERIENCE_3D_DESIGNS } from '../../types/experience3d';
import {
  WORLD_ECOSYSTEM_PROFILES,
  type CommunityRole,
} from './livingCommunityEcosystem';
import { computeLiveTickPulse } from '../living-worlds/liveBtcRobotExchangeTextures';

const REQUIRED_ROLES: CommunityRole[] = [
  'manager',
  'security',
  'sweeper',
  'file-carrier',
  'phone-user',
  'runner',
  'mechanic',
  'trader',
  'enjoying',
  'seated',
];

test('all 16 3D worlds have actor-only profiles (zero extra architecture) with sculpted multi-color robots, humans, and all 10 roles', () => {
  assert.equal(EXPERIENCE_3D_DESIGNS.length, 16);

  for (const design of EXPERIENCE_3D_DESIGNS) {
    const profile = WORLD_ECOSYSTEM_PROFILES[design.id];
    assert.ok(profile, `Missing community ecosystem profile for ${design.id}`);
    assert.ok(Number.isFinite(profile.floorY), `floorY finite for ${design.id}`);
    assert.ok(profile.actorScale > 0.5 && profile.actorScale < 2.0, `actorScale reasonable for ${design.id}`);

    // Verify pure actor-only profile (no extra kiosks/workstations/benches/cabinets altering world design)
    assert.equal('kiosks' in profile, false, `World ${design.id} must not add extra kiosks`);
    assert.equal('workstations' in profile, false, `World ${design.id} must not add extra desks`);
    assert.equal('benches' in profile, false, `World ${design.id} must not add extra benches`);
    assert.equal('mechanicStations' in profile, false, `World ${design.id} must not add extra cabinets`);

    const roles = new Set<CommunityRole>();
    let humanCount = 0;
    let robotCount = 0;
    const robotColors = new Set<number>();

    for (const actor of profile.actors) {
      roles.add(actor.role);
      if (actor.species === 'human') humanCount++;
      else {
        robotCount++;
        robotColors.add(((actor.colorIndex % 10) + 10) % 10);
      }
      assert.ok(Number.isFinite(actor.position[0]) && Number.isFinite(actor.position[1]));
      if (actor.path) {
        assert.ok(actor.path.length >= 3, `Path has >=3 points in ${design.id}`);
        for (const [px, pz] of actor.path) {
          assert.ok(Number.isFinite(px) && Number.isFinite(pz));
        }
      }
    }

    for (const reqRole of REQUIRED_ROLES) {
      assert.ok(
        roles.has(reqRole),
        `World ${design.id} is missing required friendly workplace role: ${reqRole}`,
      );
    }

    assert.ok(humanCount >= 10, `World ${design.id} should have >=10 humans (got ${humanCount})`);
    assert.ok(robotCount >= 12, `World ${design.id} should have >=12 multi-color robots (got ${robotCount})`);
    assert.ok(robotColors.size >= 8, `World ${design.id} should have >=8 robot colors (got ${robotColors.size})`);
  }
});

test('computeLiveTickPulse stays anchored closely to real spot price while cycling live tick directions', () => {
  const base = 94500.25;
  const dirs = new Set<number>();
  for (let b = 0; b < 30; b++) {
    const pulse = computeLiveTickPulse(base, 1, b);
    assert.ok(Math.abs(pulse.displayPrice - base) / base < 0.001, 'Tick stays within +/-0.1% of live spot');
    dirs.add(pulse.dir);
  }
  assert.ok(dirs.has(1), 'Should emit green uptick ticks');
  assert.ok(dirs.has(-1), 'Should emit red downtick ticks');
});
