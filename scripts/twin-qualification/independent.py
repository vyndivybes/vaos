"""Independent OFacT scenario. Inputs are static recipes, never a VAOS schedule."""
import asyncio
import heapq
import json
import math
import subprocess
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path

from ofact.twin.agent_control_v2.utils.simulation_clock import SimulationClock
from ofact.twin.state_model import entities as ent, process_models as pm, processes as pr
from ofact.twin.state_model.model import StateModel

DAY, OPEN, CLOSE, DAYS = 1440, 480, 1020, 22
END = DAY * DAYS
EPOCH = datetime(2026, 1, 1)
ROUTE = {
    'COLD_STORAGE': (), 'PLY_CUTTING': ('COLD_STORAGE',), 'KITTING': ('PLY_CUTTING',),
    'FRAME_LAYUP': ('KITTING',), 'FORK_LAYUP': ('KITTING',),
    'FRAME_MOULDING': ('FRAME_LAYUP',), 'FORK_MOULDING': ('FORK_LAYUP',),
    'AUTOCLAVE': ('FRAME_MOULDING', 'FORK_MOULDING'), 'DEMOULDING': ('AUTOCLAVE',),
    'MACHINING': ('DEMOULDING',), 'SURFACE_PREP': ('MACHINING',),
    'PAINTING': ('SURFACE_PREP',), 'DRYING': ('PAINTING',),
    'ASSEMBLY': ('DRYING',), 'INSPECTION': ('ASSEMBLY',)
}


def inputs():
    script = """import {DEFAULT_STAGE_CONFIG, PRODUCTION_ENVELOPE}
        from '../../apps/web/lib/finite-capacity-energy.mjs';
        console.log(JSON.stringify([DEFAULT_STAGE_CONFIG, PRODUCTION_ENVELOPE]))"""
    stages, envelope = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', script], cwd=Path(__file__).parent))
    if len(stages) != len(ROUTE) or {s['stage'] for s in stages} != ROUTE.keys():
        raise ValueError('Recipe and process graph disagree')
    return {s['stage']: s for s in stages}, envelope


def native_model(recipe, count):
    kit = ent.EntityType('Frame and fork kit')
    parts = [ent.Part(f'KIT-{i+1:03}', kit) for i in range(count)]
    stations, processes, nodes = {}, {}, {}
    for name, spec in recipe.items():
        kind = ent.EntityType(name)
        machines = [ent.WorkStation(f'{name}-{i+1}', kind, buffer_stations={},
                                    capacity=spec['batchSize']) for i in range(spec['machineCount'])]
        stations[kind] = machines
        node = pm.EntityTransformationNode
        args = (kit, 1, node.TransformationTypes.MAIN_ENTITY, node.IoBehaviours.EXIST)
        root = node(*args)
        root.children = [node(*args, parents=[root])]
        nodes[name] = root
        seconds = 60 * (spec['setupMin'] + spec['processMin'])
        processes[name] = pr.Process(
            name, lead_time_controller=pr.ProcessTimeController(
                pm.SimpleSingleValueDistributedProcessTimeModel(seconds)),
            transition_controller=pr.TransitionController(pm.TransitionModel(machines, machines)),
            quality_controller=pr.QualityController(pm.SimpleBernoulliDistributedQualityModel()),
            transformation_controller=pr.TransformationController(pm.TransformationModel([root])),
            resource_controller=pr.ResourceController(pm.ResourceModel([pm.ResourceGroup([kind], [kind])])),
            external_identifications={'static_model': ['_' + name]})
    model = StateModel(entity_types=[kit, *stations], plant=None, parts={kit: parts},
                       obstacles=[], stationary_resources=stations, passive_moving_resources={},
                       active_moving_resources={}, entity_transformation_nodes=list(nodes.values()),
                       processes={pr.Process: list(processes.values()), pr.ValueAddedProcess: []},
                       process_executions=[], order_pool=[], customer_base=[], features=[], feature_clusters={})
    return model, processes, {k.name: v for k, v in stations.items()}, parts, nodes


def releases(count):
    # Release 180 kits at the start and 136 after freezer replenishment.
    base, extra = divmod(count, DAYS-2)
    return [d*DAY + OPEN for d in range(DAYS-2) for _ in range(base + (d < extra))]


async def dispatch(recipe, count, staff, out_limit=2880):
    model, processes, stations, parts, nodes = native_model(recipe, count)
    durations = {s: int(p.get_estimated_process_lead_time() / 60) for s, p in processes.items()}
    clock = SimulationClock(EPOCH, tick_duration=timedelta(minutes=1))
    clock.activate()
    clock.register('factory')
    free = {s: list(v) for s, v in stations.items()}
    queue, pending, children, remaining = [], defaultdict(list), defaultdict(set), {}
    pull, held, finished, trace, executions = {}, set(), set(), [], []
    seq = 0
    def event(t, kind, payload):
        nonlocal seq
        seq += 1
        heapq.heappush(queue, (t, seq, kind, payload))

    # Fixed kit cohorts give paint and drying identical lots. Both moulds must finish before cure.
    for stage in ROUTE:
        size = stations[stage][0].capacity
        for first in range(0, count, size):
            job = (stage, tuple(range(first, min(first+size, count))))
            parents = set()
            for parent in ROUTE[stage]:
                width = stations[parent][0].capacity
                for i in job[1]:
                    start = i // width * width
                    parents.add((parent, tuple(range(start, min(start+width, count)))))
            remaining[job] = len(parents)
            for parent in parents:
                children[parent].add(job)
    for i, t in enumerate(releases(count)):
        event(t, 'release', i)
    for day in range(DAYS):
        event(day*DAY+OPEN, 'open', 0)
        if recipe['AUTOCLAVE']['continuousCycleException']:
            event(day*DAY+CLOSE-15, 'continuous-close', 0)
    available = staff
    while queue:
        t = await clock.wait('factory', wake_tick=queue[0][0])
        while queue and queue[0][0] == t:
            _, _, kind, value = heapq.heappop(queue)
            if kind == 'release':
                heapq.heappush(pending['COLD_STORAGE'], (value,))
            elif kind == 'labour':
                available += value
                if available > staff:
                    raise AssertionError(f'Labour pool exceeded staff ({available} > {staff})')
            elif kind == 'finish':
                job, machine = value
                stage, ids = job
                free[stage].append(machine)
                if stage == 'INSPECTION':
                    finished.update(ids)
                for successor in children[job]:
                    remaining[successor] -= 1
                    if remaining[successor] == 0:
                        heapq.heappush(pending[successor[0]], successor[1])
        minute = t % DAY
        if not OPEN <= minute < CLOSE or t >= END:
            continue
        # Give existing WIP priority over upstream starts at the same tick.
        for stage in reversed(ROUTE):
            spec, duration = recipe[stage], durations[stage]
            labour = spec['operatorsRequired']
            attended = spec['setupMin'] if spec.get('operatorOnlyDuringSetup') else duration
            required = spec['setupMin'] if spec['continuousCycleException'] else duration
            if minute + required > CLOSE or t + duration > END:
                continue
            while free[stage] and pending[stage] and available >= labour:
                ids = heapq.heappop(pending[stage])
                if stage == 'AUTOCLAVE' and any(t-pull[i][0] > out_limit or t > pull[i][2] for i in ids):
                    held.update(ids)
                    continue
                if stage == 'COLD_STORAGE':
                    pull_time = t
                    freezer_expiry = max(360*60, math.floor(528*0.65)*60) if pull_time < math.floor(528*0.4)*60 else (528+240)*60
                    lot = 0 if pull_time < math.floor(528*0.4)*60 else 1
                    for kit_id in ids:
                        pull[kit_id] = (pull_time, lot, freezer_expiry)
                machine = free[stage].pop(0)
                trace.append(dict(stage=stage, machineId=machine.name, startMin=t, endMin=t+duration,
                                  kitIds=[parts[i].name for i in ids], durationMin=duration,
                                  setupMin=spec['setupMin'], processMin=spec['processMin'],
                                  operatorsRequired=labour, operatorOnlyDuringSetup=bool(spec.get('operatorOnlyDuringSetup')),
                                  batchSize=len(ids), opId=f'OF-{len(trace)+1:05}'))
                executions.append(pr.ProcessExecution(
                    event_type=pr.ProcessExecution.EventTypes.PLAN, process=processes[stage],
                    executed_start_time=clock.to_datetime(t), executed_end_time=clock.to_datetime(t+duration),
                    parts_involved=[(parts[i], nodes[stage]) for i in ids],
                    resources_used=[(machine,)], main_resource=machine, origin=machine, destination=machine,
                    etn_specification=False))
                event(t+duration, 'finish', ((stage, ids), machine))
                if labour:
                    available -= labour
                    if available < 0:
                        raise AssertionError(f'Negative labour pool ({available})')
                    released = t + attended if attended else t + duration
                    event(released, 'labour', labour)
    model.add_process_executions(executions)
    clock.deactivate()
    if len(model.get_process_executions_list()) != len(trace):
        raise ValueError('OFacT execution count mismatch')
    return trace, finished, held


def simulate(count=316, staff=16, out_limit=2880):
    recipe, policy = inputs()
    if not 1 <= count <= policy['planningCeilingGrossStarts'] or staff < 1:
        raise ValueError('outside production envelope')
    try:
        trace, finished, held = asyncio.run(dispatch(recipe, count, staff, out_limit))
    finally:
        SimulationClock.deactivate()
    res = dict(starts=count, operators=staff, outLimitMin=out_limit, gross=len(finished), held=len(held),
               unfinished=count-len(finished)-len(held), productionAuthorized=False,
               projectedSaleable=math.floor(len(finished)*policy['baselineYieldRate']),
               operations=trace)
    res['audit'] = verify_schedule(res, recipe, out_limit)
    return res


def verify_schedule(result, recipe, out_limit=2880):
    """Independent sweep-line audit over OFacT operations: machine exclusivity, labour ceiling, precedence, expiry."""
    ops = result['operations']
    staff_limit = result['operators']
    if result['gross'] + result['held'] + result['unfinished'] != result['starts']:
        raise AssertionError('Kit conservation failed')

    # 1. Machine exclusivity
    by_machine = defaultdict(list)
    for op in ops:
        by_machine[op['machineId']].append((op['startMin'], op['endMin'], op['opId']))
    machine_overlaps = 0
    for mid, spans in by_machine.items():
        spans.sort()
        for prev, curr in zip(spans, spans[1:]):
            if curr[0] < prev[1]:
                machine_overlaps += 1

    # 2. Shared labour sweep-line
    deltas = []
    for op in ops:
        labour = op['operatorsRequired']
        if not labour:
            continue
        attended = op['setupMin'] if op['operatorOnlyDuringSetup'] else op['durationMin']
        end_t = op['startMin'] + (attended if attended else op['durationMin'])
        deltas.append((op['startMin'], 1, labour))
        deltas.append((end_t, 0, -labour))  # releases before acquisitions at identical tick
    deltas.sort()
    cur_staff = peak_staff = 0
    for _, _, d in deltas:
        cur_staff += d
        if cur_staff > peak_staff:
            peak_staff = cur_staff

    # 3. Stage precedence & 48h out-time at autoclave
    kit_stage_end = {}
    kit_pull = {}
    precedence_violations = 0
    expiry_violations = 0
    for op in ops:
        st = op['stage']
        for kid in op['kitIds']:
            if st == 'COLD_STORAGE':
                kit_pull[kid] = op['startMin']
            for parent in ROUTE[st]:
                p_end = kit_stage_end.get((kid, parent))
                if p_end is None or op['startMin'] < p_end:
                    precedence_violations += 1
            if st == 'AUTOCLAVE' and kid in kit_pull:
                if op['startMin'] - kit_pull[kid] > out_limit:
                    expiry_violations += 1
            kit_stage_end[(kid, st)] = op['endMin']

    # 4. Shift window check
    shift_violations = 0
    for op in ops:
        spec = recipe[op['stage']]
        minute = op['startMin'] % DAY
        req = spec['setupMin'] if spec['continuousCycleException'] else op['durationMin']
        if not (OPEN <= minute < CLOSE) or minute + req > CLOSE or op['endMin'] > END:
            shift_violations += 1

    if machine_overlaps or peak_staff > staff_limit or precedence_violations or expiry_violations or shift_violations:
        raise AssertionError(
            f'Constraint violation: machine_overlaps={machine_overlaps}, peak_staff={peak_staff}/{staff_limit}, '
            f'precedence={precedence_violations}, expiry={expiry_violations}, shift={shift_violations}'
        )
    return dict(
        operations=len(ops),
        peakSimultaneousOperators=peak_staff,
        operatorLimit=staff_limit,
        machineOverlaps=machine_overlaps,
        precedenceViolations=precedence_violations,
        expiryViolations=expiry_violations,
        shiftViolations=shift_violations,
        allConstraintsPassed=True,
    )


def vaos_baseline(count, staff):
    script = f"import {{scenario}} from './scenario.mjs'; console.log(JSON.stringify(scenario({int(count)}, {int(staff)})))"
    raw = subprocess.check_output(
        ['node', '--input-type=module', '-e', script],
        cwd=Path(__file__).parent,
    )
    return json.loads(raw)


def main():
    cases = [
        (316, 16, 2880, 'baseline_316_16op_48h'),
        (316, 15, 2880, 'tight_staff_316_15op_48h'),
        (316, 14, 2880, 'constrained_316_14op_48h'),
        (330, 16, 2880, 'ceiling_330_16op_48h'),
        (316, 16, 720, 'expiry_stress_316_16op_12h'),
    ]
    rows = []
    for count, staff, out_limit, label in cases:
        ofact_res = simulate(count, staff, out_limit)
        vaos_res = vaos_baseline(count, staff) if out_limit == 2880 else None
        rows.append(dict(
            label=label,
            starts=count,
            operators=staff,
            outLimitMin=out_limit,
            ofact=dict(
                gross=ofact_res['gross'],
                held=ofact_res['held'],
                unfinished=ofact_res['unfinished'],
                projectedSaleable=ofact_res['projectedSaleable'],
                audit=ofact_res['audit'],
            ),
            vaos=dict(
                gross=vaos_res['production']['scheduledGrossStarts'],
                projectedSaleable=vaos_res['production']['projectedSaleableFrames'],
                feasible=vaos_res['feasible'],
                totalKwh=vaos_res['energy']['totalElectricalKwh'],
            ) if vaos_res else None,
        ))
    print(json.dumps(dict(productionAuthorized=False, scenarios=rows), indent=2))


if __name__ == '__main__':
    main()


