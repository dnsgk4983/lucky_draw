-- Apply to the existing Lucky Draw schema before deploying updated sources.
-- Existing live events retain the connection-based policy. This migration is
-- atomic and fails closed if the installed RPCs do not match the expected rules.
BEGIN;

ALTER TABLE public.events ADD COLUMN IF NOT EXISTS registration_phase text
    NOT NULL DEFAULT 'live' CHECK (registration_phase IN ('live', 'preregister', 'event_day'));

DO $migration$
DECLARE
    names text[] := ARRAY[
        'public.join_event(uuid,text,text)',
        'public.disconnect_participant(text)',
        'public.expire_participants()',
        'public.start_draw(uuid,uuid)',
        'public.execute_draw(uuid)',
        'public.get_due_scheduled_events()',
        'public.start_scheduled_draw(uuid)'
    ];
    additions text[] := ARRAY[
        '''registration_phase'', v_event.registration_phase',
        'registered_event.registration_phase',
        'policy_event.registration_phase',
        'v_event.registration_phase = ''preregister''',
        'v_event.registration_phase <> ''live''',
        'e.registration_phase = ''live''',
        'v_event.registration_phase <> ''live'''
    ];
    definition text;
    revised text;
    i integer;
BEGIN
    FOR i IN 1..array_length(names, 1) LOOP
        definition := pg_get_functiondef(names[i]::regprocedure);
        IF position(additions[i] IN definition) > 0 THEN
            CONTINUE;
        END IF;

        CASE i
            WHEN 1 THEN
                revised := replace(definition,
                    'IF v_participant.status = ''disconnected''',
                    'IF v_event.registration_phase = ''live'' AND v_participant.status = ''disconnected''');
                IF revised = definition THEN
                    RAISE EXCEPTION 'join_event reconnect rule differs from expected';
                END IF;
                definition := revised;
                revised := replace(definition,
                    '''event_status'', v_event.status,',
                    '''event_status'', v_event.status, ''registration_phase'', v_event.registration_phase,');
                IF revised = definition THEN
                    RAISE EXCEPTION 'join_event response differs from expected';
                END IF;
            WHEN 2 THEN
                revised := replace(definition,
                    'WHEN status = ''active'' THEN ''disconnected''',
                    'WHEN status = ''active'' AND EXISTS (SELECT 1 FROM public.events AS registered_event WHERE registered_event.id = participants.event_id AND registered_event.registration_phase = ''live'') THEN ''disconnected''');
            WHEN 3 THEN
                revised := replace(definition,
                    'WHERE p.status = ''active''',
                    'WHERE p.status = ''active'' AND EXISTS (SELECT 1 FROM public.events AS policy_event WHERE policy_event.id = p.event_id AND policy_event.registration_phase = ''live'')');
                IF revised = definition THEN
                    RAISE EXCEPTION 'expire_participants heartbeat rule differs from expected';
                END IF;
                definition := revised;
                revised := replace(definition,
                    'WHERE p.event_id = e.id',
                    'WHERE p.event_id = e.id AND e.registration_phase = ''live''');
                -- Keep accurate connected counts for offline-media recovery, without making a participant ineligible.
                IF revised = definition THEN
                    RAISE EXCEPTION 'expire_participants grace rule differs from expected';
                END IF;
                definition := revised;
                revised := replace(definition,
                    'RETURN QUERY',
                    'UPDATE public.participants AS p SET is_connected = false, connection_id = NULL
                     WHERE p.is_connected = true AND p.last_seen_at + interval ''30 seconds'' <= clock_timestamp()
                     AND EXISTS (SELECT 1 FROM public.events AS policy_event WHERE policy_event.id = p.event_id AND policy_event.registration_phase <> ''live'');
                     RETURN QUERY');
            WHEN 4 THEN
                revised := regexp_replace(definition,
                    'AND p.is_connected = true\s+AND p.last_seen_at >\s+clock_timestamp\(\) - INTERVAL ''30 seconds''',
                    'AND (v_event.registration_phase <> ''live'' OR (p.is_connected = true AND p.last_seen_at > clock_timestamp() - INTERVAL ''30 seconds''))');
                IF revised = definition THEN
                    RAISE EXCEPTION 'start_draw eligibility rule differs from expected';
                END IF;
                definition := revised;
                revised := replace(definition,
                    'IF v_event.status NOT IN (',
                    'IF v_event.registration_phase = ''preregister'' OR (v_event.registration_phase = ''event_day'' AND v_event.status <> ''closed'') THEN
                        RAISE EXCEPTION ''INVALID_EVENT_STATUS'';
                     END IF;
                     IF v_event.status NOT IN (');
            WHEN 5 THEN
                revised := regexp_replace(definition,
                    'AND p.is_connected = true\s+AND p.last_seen_at >\s+v_executed_at - INTERVAL ''30 seconds''',
                    'AND (v_event.registration_phase <> ''live'' OR (p.is_connected = true AND p.last_seen_at > v_executed_at - INTERVAL ''30 seconds''))');
            WHEN 6 THEN
                revised := replace(definition,
                    'WHERE e.status IN (''open'', ''closed'')',
                    'WHERE ((e.status = ''closed'' AND e.registration_phase = ''event_day'') OR (e.status IN (''open'', ''closed'') AND e.registration_phase = ''live''))');
            WHEN 7 THEN
                revised := replace(definition,
                    'IF v_event.status NOT IN (''open'', ''closed'')',
                    'IF v_event.status NOT IN (''open'', ''closed'')
                        OR (v_event.registration_phase <> ''live'' AND (v_event.registration_phase <> ''event_day'' OR v_event.status <> ''closed''))');
        END CASE;

        IF revised = definition OR position(additions[i] IN revised) = 0 THEN
            RAISE EXCEPTION 'Existing RPC policy differs from baseline: %', names[i];
        END IF;
        EXECUTE revised;
    END LOOP;
END;
$migration$;

COMMIT;
