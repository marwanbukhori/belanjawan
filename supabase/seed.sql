-- supabase/seed.sql

-- Global default categories (household_id null). Selected by all households.
insert into public.categories (household_id, name, name_ms, kind, zakat_treatment, icon) values
  (null, 'Groceries',       'Barangan dapur',  'expense', 'none', '🛒'),
  (null, 'Dining',          'Makan luar',      'expense', 'none', '🍽️'),
  (null, 'Transport',       'Pengangkutan',    'expense', 'none', '🚗'),
  (null, 'Petrol',          'Petrol',          'expense', 'none', '⛽'),
  (null, 'Utilities',       'Utiliti',         'expense', 'none', '💡'),
  (null, 'Rent / Mortgage', 'Sewa / Pinjaman', 'expense', 'none', '🏠'),
  (null, 'Medical',         'Perubatan',       'expense', 'none', '💊'),
  (null, 'Education',       'Pendidikan',      'expense', 'none', '📚'),
  (null, 'Insurance',       'Insurans',        'expense', 'none', '🛡️'),
  (null, 'Lifestyle',       'Gaya hidup',      'expense', 'none', '🎟️'),
  (null, 'Donations',       'Sumbangan',       'expense', 'exempt', '🎁'),
  (null, 'Zakat',           'Zakat',           'expense', 'exempt', '🕌'),
  (null, 'Other expense',   'Lain-lain',       'expense', 'none', '🧾'),
  (null, 'Salary',          'Gaji',            'income', 'income', '💼'),
  (null, 'Other income',    'Pendapatan lain', 'income', 'income', '💰');
