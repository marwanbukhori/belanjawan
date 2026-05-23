-- 0009_category_icons.sql
-- Migrate category icon column from legacy emoji strings to PascalCase lucide icon names.
-- Safe to re-run (WHERE clause guards against double-conversion).

UPDATE public.categories
SET icon = CASE icon
  WHEN '🛒'  THEN 'ShoppingCart'
  WHEN '🍽️'  THEN 'UtensilsCrossed'
  WHEN '🚗'  THEN 'Car'
  WHEN '⛽'  THEN 'Fuel'
  WHEN '💡'  THEN 'Zap'
  WHEN '🏠'  THEN 'Home'
  WHEN '💊'  THEN 'Stethoscope'
  WHEN '📚'  THEN 'BookOpen'
  WHEN '🛡️'  THEN 'Shield'
  WHEN '🎟️'  THEN 'Ticket'
  WHEN '🎁'  THEN 'Gift'
  WHEN '🕌'  THEN 'HandCoins'
  WHEN '🧾'  THEN 'Receipt'
  WHEN '💼'  THEN 'Briefcase'
  WHEN '💰'  THEN 'PiggyBank'
  ELSE icon
END
WHERE icon IN (
  '🛒', '🍽️', '🚗', '⛽', '💡', '🏠', '💊', '📚',
  '🛡️', '🎟️', '🎁', '🕌', '🧾', '💼', '💰'
);
