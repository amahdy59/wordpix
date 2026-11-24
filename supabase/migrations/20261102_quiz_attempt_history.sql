-- Prepared locally; hosted application and hosted integration tests are pending.
create or replace function public.merge_specialist_state(a jsonb,b jsonb)
returns jsonb language plpgsql immutable set search_path='' as $$
declare result jsonb; field text; evidence jsonb;
begin
  result:=case when (a->>'updatedAt')::timestamptz > (b->>'updatedAt')::timestamptz then b||a else a||b end;
  -- Reviews may honestly lower status. Earned stage/score evidence is retained separately.
  foreach field in array array['bestScorePercent','quizBestScore','sessions'] loop
    if a ? field or b ? field then result:=jsonb_set(result,array[field],to_jsonb(greatest(coalesce((a->>field)::numeric,0),coalesce((b->>field)::numeric,0)))); end if;
  end loop;
  foreach field in array array['completedStages','checklistCompleted'] loop
    if a ? field or b ? field then
      select coalesce(jsonb_agg(value order by value),'[]'::jsonb) into evidence from (
        select distinct value from jsonb_array_elements(coalesce(a->field,'[]'::jsonb)||coalesce(b->field,'[]'::jsonb))
      ) entries;
      result:=jsonb_set(result,array[field],evidence);
    end if;
  end loop;
  -- Attempts are immutable identities. Preserve concurrent histories and superseded sessions.
  foreach field in array array['quizHistory','archivedQuizAttempts'] loop
    select coalesce(jsonb_agg(value order by value->>'attemptId'),'[]'::jsonb) into evidence from (
      select distinct on (value->>'attemptId') value from jsonb_array_elements(
        coalesce(a->field,'[]'::jsonb)||coalesce(b->field,'[]'::jsonb)||
        case when field='archivedQuizAttempts' and a ? 'quizAttempt' and b ? 'quizAttempt'
          and a->'quizAttempt'->>'attemptId' is distinct from b->'quizAttempt'->>'attemptId'
          then jsonb_build_array(case when result->'quizAttempt'=a->'quizAttempt' then b->'quizAttempt' else a->'quizAttempt' end)
          else '[]'::jsonb end
      ) where jsonb_typeof(value)='object' and value->>'attemptId' is not null
      order by value->>'attemptId',coalesce(value->>'updatedAt',value->>'completedAt') desc
    ) attempts;
    if evidence<>'[]'::jsonb then result:=jsonb_set(result,array[field],evidence); end if;
  end loop;
  if a ? 'targetEvidence' or b ? 'targetEvidence' then
    select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) into evidence from (
      select distinct on (key) key,value from (
        select key,value from jsonb_each(coalesce(a->'targetEvidence','{}'::jsonb))
        union all select key,value from jsonb_each(coalesce(b->'targetEvidence','{}'::jsonb))
      ) all_evidence order by key,(value->>'updatedAt')::timestamptz desc
    ) latest;
    result:=jsonb_set(result,'{targetEvidence}',evidence);
  end if;
  return result;
end;
$$;
