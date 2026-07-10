
-- Delete duplicate rows, keeping the earliest created for each (goal_id, date, task_title)
DELETE FROM public.daily_action_items a
USING public.daily_action_items b
WHERE a.goal_id = b.goal_id
  AND a.date = b.date
  AND a.task_title = b.task_title
  AND a.created_at > b.created_at;

-- Add unique index to prevent future duplicates
CREATE UNIQUE INDEX IF NOT EXISTS daily_action_items_goal_date_title_uidx
  ON public.daily_action_items (goal_id, date, task_title);
