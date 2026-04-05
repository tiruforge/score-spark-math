
CREATE TABLE public.level_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  difficulty text NOT NULL DEFAULT 'easy',
  level_number integer NOT NULL DEFAULT 1,
  score integer NOT NULL DEFAULT 0,
  month_year text NOT NULL,
  completed_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX level_progress_unique ON public.level_progress (user_id, difficulty, level_number, month_year);

ALTER TABLE public.level_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own level progress"
  ON public.level_progress FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own level progress"
  ON public.level_progress FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.monthly_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  difficulty text NOT NULL,
  month_year text NOT NULL,
  reward_coins integer NOT NULL DEFAULT 0,
  claimed_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX monthly_rewards_unique ON public.monthly_rewards (user_id, difficulty, month_year);

ALTER TABLE public.monthly_rewards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own rewards"
  ON public.monthly_rewards FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can claim their own rewards"
  ON public.monthly_rewards FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
