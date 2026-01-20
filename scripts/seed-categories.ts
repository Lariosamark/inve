// scripts/seed-categories.ts
import { createClient } from '@supabase/supabase-js';

const categories = [
  { name: 'Access Point' },
  { name: 'Router' },
  { name: 'Network Box' },
  { name: 'UTP' }
];

async function seedCategories() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { error } = await supabase
    .from('categories')
    .upsert(categories, { onConflict: 'name' });

  if (error) {
    console.error('Error seeding categories:', error);
  } else {
    console.log('Categories seeded successfully');
  }
}

seedCategories();