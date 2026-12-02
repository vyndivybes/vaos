-- Separate current runnable assignment from held mission backlog; record verified checker output.
-- Preserve all mission/work-package statuses and authority boundaries. No extra cron slots.
ALTER TABLE vaos_private.digital_employee_activity_monitor ADD COLUMN held_work_count integer NOT NULL DEFAULT 0 CHECK (held_work_count>=0);
CREATE OR REPLACE FUNCTION vaos_private.refresh_digital_employee_activity_monitor()
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE v_count integer;
BEGIN
  -- Exact previously accepted verification evidence, not a fabricated online heartbeat.
  -- The periodic monitor runs after the handoff, event and work-package transaction commits.
  WITH checked_reviews AS (
    SELECT h.verified_by_agent_id AS agent_id, max(h.verified_at) AS proof_at
    FROM vaos_private.agent_handoffs h
    JOIN vaos_private.handoff_work_evidence v ON v.handoff_id=h.id
      AND v.author_agent_id=h.to_agent_id AND v.action_type=h.requested_job
    WHERE h.status='COMPLETED'
      AND h.mission_id NOT LIKE 'VAOS-QUAL-%'
      AND h.verified_by_agent_id<>h.to_agent_id AND h.verified_at<=now()
      AND h.verified_at>=now()-interval '90 days'
      AND v.created_at<=h.verified_at AND v.handoff_version=h.version-2
      AND v.report_sha256=encode(pg_catalog.sha256(convert_to(v.report::text,'UTF8')),'hex')
      AND v.evidence_id=any(h.evidence_refs)
      AND EXISTS (SELECT 1 FROM vaos_private.agent_handoff_events ev
        WHERE ev.handoff_id=h.id AND ev.outcome='VERIFY'
          AND ev.by_agent_id=h.verified_by_agent_id AND ev.created_at=h.verified_at
          AND ('REVIEWED:'||v.evidence_id)=any(ev.evidence_refs))
      AND EXISTS (SELECT 1 FROM vaos_private.work_packages w
        WHERE w.id=h.work_package_id AND w.mission_id=h.mission_id
          AND w.owner_agent_id=h.to_agent_id AND w.action_type=h.requested_job
          AND w.status='COMPLETED')
    GROUP BY h.verified_by_agent_id
  )
  UPDATE vaos_private.digital_employees e
    SET heartbeat_at=p.proof_at,updated_at=now()
    FROM checked_reviews p
    WHERE e.id=p.agent_id AND e.status='ACTIVE'
      AND (e.heartbeat_at IS NULL OR e.heartbeat_at<p.proof_at);
  WITH snapshot AS (
    SELECT e.id, e.status, e.heartbeat_at, wp.id AS wp_id, wp.mission_id,
           wp.status AS wp_status, wp.created_at AS wp_created_at,
           held.held_work_count,
           CASE
             WHEN e.status <> 'ACTIVE' THEN 'NOT_ACTIVE'
             WHEN wp.id IS NULL THEN 'IDLE'
             WHEN wp.mission_id LIKE 'VAOS-QUAL-%' THEN 'TEST_ONLY'
             WHEN wp.status = 'BLOCKED' THEN 'BLOCKED'
             WHEN wp.status = 'PLANNED' THEN 'PLANNED'
             WHEN wp.status = 'READY' THEN 'QUEUED'
             WHEN wp.status = 'IN_PROGRESS' AND
                  (e.heartbeat_at IS NULL OR e.heartbeat_at < wp.created_at)
               AND now() <= wp.created_at + interval '2 hours' THEN 'AWAITING_FIRST_WORK'
             WHEN wp.status = 'IN_PROGRESS' AND e.heartbeat_at >= wp.created_at
                  AND e.heartbeat_at >= now() - interval '2 hours' THEN 'RECENT_VERIFIED_WORK'
             WHEN wp.status = 'IN_PROGRESS' THEN 'STALE_WORK'
             ELSE 'IDLE'
           END AS observed
    FROM vaos_private.digital_employees e
    LEFT JOIN LATERAL (
      SELECT w.id, w.mission_id, w.status, w.created_at
      FROM vaos_private.work_packages w
      JOIN vaos_private.missions m ON m.id=w.mission_id AND m.status IN ('ACTIVE','PLANNED')
      WHERE w.owner_agent_id = e.id
        AND w.status IN ('PLANNED','READY','IN_PROGRESS','BLOCKED')
      ORDER BY CASE w.status WHEN 'IN_PROGRESS' THEN 1 WHEN 'BLOCKED' THEN 2
                            WHEN 'READY' THEN 3 ELSE 4 END,
               w.updated_at DESC, w.id
      LIMIT 1
    ) wp ON TRUE
    LEFT JOIN LATERAL (
      SELECT count(*)::integer AS held_work_count
      FROM vaos_private.work_packages w
      JOIN vaos_private.missions m ON m.id=w.mission_id AND m.status='HOLD'
      WHERE w.owner_agent_id=e.id AND w.status IN ('PLANNED','READY','IN_PROGRESS','BLOCKED')
        AND w.mission_id NOT LIKE 'VAOS-QUAL-%'
    ) held ON TRUE
  )
  INSERT INTO vaos_private.digital_employee_activity_monitor
    (employee_id, observation, checked_at, last_proven_work_at,
     work_package_id, mission_id, attention_required, held_work_count)
  SELECT id, observed, now(), heartbeat_at, wp_id, mission_id,
         observed IN ('BLOCKED','STALE_WORK') OR held_work_count>0, held_work_count
  FROM snapshot
  WHERE true
  ON CONFLICT (employee_id) DO UPDATE
    SET observation=excluded.observation,
        checked_at=excluded.checked_at,
        last_proven_work_at=excluded.last_proven_work_at,
        work_package_id=excluded.work_package_id,
        mission_id=excluded.mission_id,
        attention_required=excluded.attention_required,
        held_work_count=excluded.held_work_count;
  SELECT count(*) INTO v_count
  FROM vaos_private.digital_employee_activity_monitor
  WHERE attention_required;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION vaos_private.refresh_digital_employee_activity_monitor()
  FROM public, anon, authenticated, service_role;
