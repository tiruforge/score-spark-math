
CREATE OR REPLACE FUNCTION public.add_user_coins(p_amount integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_amount < 0 OR p_amount > 500 THEN
    RAISE EXCEPTION 'Invalid coin amount';
  END IF;
  
  UPDATE profiles 
  SET total_coins = total_coins + p_amount 
  WHERE user_id = auth.uid();
END;
$$;
