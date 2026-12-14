"""Offline OFacT qualification. See README for pinned checkout and limits."""
import asyncio
import json
import subprocess
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from pathlib import Path

from ofact.twin.agent_control_v2.utils.simulation_clock import SimulationClock


def require(condition, message):
    if not condition:
        raise ValueError(message)


def scenario(starts, staff):
    source = f"import {{scenario}} from './scenario.mjs';console.log(JSON.stringify(scenario({starts},{staff})))"
    return json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', source], cwd=Path(__file__).parent))


async def replay(plan):
    clock = SimulationClock(datetime(2026, 1, 1), tick_duration=timedelta(minutes=1))
    clock.register('audit')
    events = defaultdict(list)
    totals = defaultdict(Counter)
    for op in plan['operations']:
        start, end = op['startMin'], op['endMin']
        require(0 <= start < end <= plan['horizon']['totalHours'] * 60, 'outside horizon')
        require(end - start == op['durationMin'], 'bad duration')
        for t, sign in [(start, 1), (end, -1)]:
            events[t].append((sign, op))
    running = {}
    for tick in sorted(events):
        require(await clock.wait('audit', wake_tick=tick) == tick, 'clock drift')
        for sign, op in sorted(events[tick], key=lambda pair: pair[0]):
            machine = op['machineId']
            if sign == 1:
                require(machine not in running, 'resource overlap ' + machine)
                running[machine] = op['opId']
            else:
                require(running.pop(machine) == op['opId'], 'mismatched release')
                totals[op['stage']].update(op['kitIds'])
    expected = Counter(f"KIT-{i:03d}" for i in range(1, plan['starts'] + 1))
    require(not running and len(totals) == 15 and all(v == expected for v in totals.values()), 'kit imbalance')
    return dict(ticks=len(events), gross=sum(totals['INSPECTION'].values()), end=clock.current_tick)


async def independent_cure(plan):
    # Re-dispatch from moulding completions alone. No original cure timestamps used.
    ready = defaultdict(dict)
    for op in plan['operations']:
        if op['stage'] in ('FRAME_MOULDING', 'FORK_MOULDING'):
            for kit in op['kitIds']:
                ready[kit][op['stage']] = op['endMin']
    require(len(ready) == plan['starts'] and all(len(x) == 2 for x in ready.values()), 'missing halves')
    arrivals = sorted(max(x.values()) for x in ready.values())
    capacity = plan['constraints']['autoclaveBatchCapacity']
    require(plan['constraints']['autoclaveCount'] == 1, 'single vessel only')
    clock = SimulationClock(datetime(2026, 1, 1), tick_duration=timedelta(minutes=1))
    clock.register('vessel')
    end = 0
    for i in range(0, len(arrivals), capacity):
        start = max(end, arrivals[i:i+capacity][-1])
        day, minute = divmod(start, 1440)
        if minute + 15 > 17*60:
            day += 1
        start = max(start, day*1440 + 8*60)
        end = await clock.wait('vessel', wake_tick=start + 165)
    return end


def run(coro):
    try:
        return asyncio.run(coro)
    finally:
        SimulationClock.deactivate()


if __name__ == '__main__':
    for starts, staff in [(316, 16), (316, 15), (316, 14), (330, 16)]:
        plan = scenario(starts, staff)
        result = dict(starts=starts, staff=staff, feasible=plan['feasible'],
                      saleable=plan['production']['projectedSaleableFrames'],
                      kWh=plan['energy']['totalElectricalKwh'])
        if plan['feasible']:
            result.update(run(replay(plan)))
            result['independentCureEnd'] = run(independent_cure(plan))
            result['vaosCureEnd'] = max(op['endMin'] for op in plan['operations'] if op['stage']=='AUTOCLAVE')
        print(json.dumps(result), flush=True)
