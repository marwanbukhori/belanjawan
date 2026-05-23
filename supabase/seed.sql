-- supabase/seed.sql

-- Global default categories (household_id null). Selected by all households.
insert into public.categories (household_id, name, name_ms, kind, zakat_treatment, icon) values
  (null, 'Groceries',       'Barangan dapur',  'expense', 'none',   'ShoppingCart'),
  (null, 'Dining',          'Makan luar',      'expense', 'none',   'UtensilsCrossed'),
  (null, 'Transport',       'Pengangkutan',    'expense', 'none',   'Car'),
  (null, 'Petrol',          'Petrol',          'expense', 'none',   'Fuel'),
  (null, 'Utilities',       'Utiliti',         'expense', 'none',   'Zap'),
  (null, 'Rent / Mortgage', 'Sewa / Pinjaman', 'expense', 'none',   'Home'),
  (null, 'Medical',         'Perubatan',       'expense', 'none',   'Stethoscope'),
  (null, 'Education',       'Pendidikan',      'expense', 'none',   'BookOpen'),
  (null, 'Insurance',       'Insurans',        'expense', 'none',   'Shield'),
  (null, 'Lifestyle',       'Gaya hidup',      'expense', 'none',   'Ticket'),
  (null, 'Donations',       'Sumbangan',       'expense', 'exempt', 'Gift'),
  (null, 'Zakat',           'Zakat',           'expense', 'exempt', 'HandCoins'),
  (null, 'Other expense',   'Lain-lain',       'expense', 'none',   'Receipt'),
  (null, 'Salary',          'Gaji',            'income',  'income', 'Briefcase'),
  (null, 'Other income',    'Pendapatan lain', 'income',  'income', 'PiggyBank');
