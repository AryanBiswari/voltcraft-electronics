import { pool } from './pool';

async function main() {
  // 1. Add image_urls column idempotently
  await pool.query(
    `ALTER TABLE products ADD COLUMN IF NOT EXISTS image_urls JSONB NOT NULL DEFAULT '[]'::jsonb`
  );
  console.log('Column products.image_urls ensured.');

  // 2. Inspect active products
  const res = await pool.query<{ slug: string; name: string; image_url: string }>(
    `SELECT slug, name, image_url FROM products WHERE is_active = TRUE ORDER BY created_at DESC LIMIT 10`
  );
  console.log('Active products:');
  for (const row of res.rows) {
    console.log(`- ${row.slug} | ${row.name} | ${row.image_url}`);
  }

  // 3. Seed demo multi-angle gallery images for the monitor & featured items
  const demoGalleries: Record<string, string[]> = {
    '27-inch-ips-qhd-165hz-monitor': [
      'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1547119957-637f8679db1e?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=1000&q=80',
    ],
    'wireless-mechanical-keyboard-75': [
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=1000&q=80',
    ],
    '1tb-nvme-pcie-gen4-ssd': [
      'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80',
    ],
  };

  for (const [slug, urls] of Object.entries(demoGalleries)) {
    const updated = await pool.query(
      `UPDATE products SET image_urls = $1::jsonb WHERE slug = $2 RETURNING slug`,
      [JSON.stringify(urls), slug]
    );
    if (updated.rowCount && updated.rowCount > 0) {
      console.log(`Seeded ${urls.length} demo gallery angles for: ${slug}`);
    }
  }

  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
