-- ===========================================================================
-- Mecandria POS - Seed data (PostgreSQL)
-- ---------------------------------------------------------------------------
-- Recommended path: run "python -m app.seed" from backend/ (it hashes passwords
-- using your configured .env values and is idempotent).
--
-- This file is a plain-SQL alternative. The password hashes below are bcrypt
-- hashes of the DEFAULT demo passwords:
--     Super Admin : admin@mecandria.com   / Admin@123
--     Cashier     : cashier@mecandria.com / Cashier@123
-- CHANGE THESE PASSWORDS after first login (or edit before running this file).
--
--   psql -U mecandria_pos -d mecandria_pos -f database/seed.sql
-- ===========================================================================

INSERT INTO users (name, email, password_hash, role, is_active) VALUES
    ('Super Admin', 'admin@mecandria.com',
     '$2b$12$cNl3mZLpVJa.7aVKgLDX8.cAWpNIj1J4wEfJAocMWfUkNi91KnuWm', 'super_admin', TRUE),
    ('Demo Cashier', 'cashier@mecandria.com',
     '$2b$12$gCjkkbvJRn6Datz1ewFaMerh7mxrEngGm6Tv2P31oZ7PhOFEq9Rw2', 'cashier', TRUE)
ON CONFLICT (email) DO NOTHING;

INSERT INTO products (name, description, price, image_url, is_active) VALUES
    ('Butter Croissant', 'Flaky, buttery French-style croissant baked fresh each morning.', 90.00,
     'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=80', TRUE),
    ('Sourdough Loaf', 'Naturally leavened sourdough with a crisp crust and soft crumb.', 180.00,
     'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&q=80', TRUE),
    ('Chocolate Truffle Cake', 'Rich chocolate sponge layered with silky truffle ganache (per slice).', 150.00,
     'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&q=80', TRUE),
    ('Vanilla Cupcake', 'Soft vanilla cupcake topped with swirled buttercream frosting.', 70.00,
     'https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=600&q=80', TRUE),
    ('Glazed Donut', 'Classic ring donut with a sweet sugar glaze.', 60.00,
     'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&q=80', TRUE),
    ('Chocolate Chip Cookies', 'Chewy cookies loaded with Belgian chocolate chips (pack of 4).', 120.00,
     'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=600&q=80', TRUE),
    ('Blueberry Muffin', 'Moist muffin bursting with real blueberries.', 85.00,
     'https://images.unsplash.com/photo-1607958996333-41aef7caefaa?w=600&q=80', TRUE),
    ('Artisan Baguette', 'Crusty traditional baguette, perfect with soups and spreads.', 75.00,
     'https://images.unsplash.com/photo-1549931319-a545dcf3bc73?w=600&q=80', TRUE)
ON CONFLICT DO NOTHING;
