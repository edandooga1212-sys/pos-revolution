-- ============================================================
-- POS Revolution — Initial Schema
-- Run this in your Supabase SQL editor to set up the database
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- BUSINESSES & LOCATIONS
-- ============================================================

create table businesses (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  type        text not null default 'cafe',
  timezone    text not null default 'UTC',
  currency    text not null default 'USD',
  settings    jsonb not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table locations (
  id          uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  name        text not null,
  address     text,
  phone       text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- USERS & ACCESS CONTROL
-- ============================================================

-- Note: Supabase auth.users handles passwords and login.
-- This table extends auth.users with profile info.

create table user_profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  avatar_url  text,
  created_at  timestamptz not null default now()
);

create table user_business_access (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null references businesses(id) on delete cascade,
  role        text not null check (role in ('owner', 'manager', 'viewer')),
  created_at  timestamptz not null default now(),
  unique (user_id, business_id)
);

-- ============================================================
-- PRODUCTS
-- ============================================================

create table categories (
  id          uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  name        text not null,
  color       text,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create table products (
  id          uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  category_id uuid references categories(id) on delete set null,
  name        text not null,
  description text,
  image_url   text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table product_variants (
  id          uuid primary key default uuid_generate_v4(),
  product_id  uuid not null references products(id) on delete cascade,
  name        text not null,           -- e.g. "Small", "Large", or "Standard"
  sku         text,
  price       numeric(10,2) not null,
  cost        numeric(10,2),
  created_at  timestamptz not null default now()
);

create table product_barcodes (
  id                  uuid primary key default uuid_generate_v4(),
  product_variant_id  uuid not null references product_variants(id) on delete cascade,
  barcode             text not null,
  type                text not null default 'EAN13',
  unique (barcode)
);

-- Modifier groups = questions on the order form (e.g. "Milk type?")
create table modifier_groups (
  id              uuid primary key default uuid_generate_v4(),
  product_id      uuid not null references products(id) on delete cascade,
  name            text not null,
  required        boolean not null default false,
  min_selections  integer not null default 0,
  max_selections  integer not null default 1,
  created_at      timestamptz not null default now()
);

-- Modifier options = the answers (e.g. "Oat milk +$0.60")
create table modifier_options (
  id                uuid primary key default uuid_generate_v4(),
  group_id          uuid not null references modifier_groups(id) on delete cascade,
  name              text not null,
  price_adjustment  numeric(10,2) not null default 0,
  sort_order        integer not null default 0
);

-- ============================================================
-- STAFF
-- ============================================================

create table roles (
  id          uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  name        text not null,
  permissions jsonb not null default '{}',
  created_at  timestamptz not null default now()
);

create table staff (
  id          uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  name        text not null,
  pin         text not null,           -- Hashed PIN for POS login
  role_id     uuid references roles(id) on delete set null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- SALES
-- ============================================================

create table transactions (
  id              uuid primary key default uuid_generate_v4(),
  location_id     uuid not null references locations(id),
  staff_id        uuid references staff(id) on delete set null,
  total           numeric(10,2) not null,
  tax             numeric(10,2) not null default 0,
  discount        numeric(10,2) not null default 0,
  payment_method  text not null check (payment_method in ('cash', 'card', 'other')),
  status          text not null default 'completed' check (status in ('completed', 'refunded', 'voided')),
  created_at      timestamptz not null default now()
);

create table transaction_line_items (
  id                  uuid primary key default uuid_generate_v4(),
  transaction_id      uuid not null references transactions(id) on delete cascade,
  product_variant_id  uuid not null references product_variants(id),
  quantity            integer not null default 1,
  unit_price          numeric(10,2) not null,
  -- Frozen snapshot of modifiers at time of purchase — never changes
  modifiers_snapshot  jsonb not null default '[]',
  subtotal            numeric(10,2) not null
);

-- ============================================================
-- SUPPLIERS & INVENTORY
-- ============================================================

create table suppliers (
  id            uuid primary key default uuid_generate_v4(),
  business_id   uuid not null references businesses(id) on delete cascade,
  name          text not null,
  contact_name  text,
  email         text,
  phone         text,
  created_at    timestamptz not null default now()
);

create table inventory_items (
  id              uuid primary key default uuid_generate_v4(),
  business_id     uuid not null references businesses(id) on delete cascade,
  name            text not null,
  unit            text not null default 'unit',   -- kg, L, each, etc.
  current_stock   numeric(10,3) not null default 0,
  reorder_point   numeric(10,3) not null default 0,
  supplier_id     uuid references suppliers(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Links a product variant to the ingredients it uses
create table product_recipes (
  product_variant_id  uuid not null references product_variants(id) on delete cascade,
  inventory_item_id   uuid not null references inventory_items(id) on delete cascade,
  quantity_used       numeric(10,4) not null,
  primary key (product_variant_id, inventory_item_id)
);

create table reorder_rules (
  id                  uuid primary key default uuid_generate_v4(),
  inventory_item_id   uuid not null references inventory_items(id) on delete cascade,
  min_stock           numeric(10,3) not null,
  reorder_qty         numeric(10,3) not null,
  auto_order          boolean not null default false,
  unique (inventory_item_id)
);

create table purchase_orders (
  id          uuid primary key default uuid_generate_v4(),
  supplier_id uuid not null references suppliers(id),
  status      text not null default 'draft' check (status in ('draft', 'sent', 'received')),
  total       numeric(10,2) not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table purchase_order_items (
  id                  uuid primary key default uuid_generate_v4(),
  purchase_order_id   uuid not null references purchase_orders(id) on delete cascade,
  inventory_item_id   uuid not null references inventory_items(id),
  quantity            numeric(10,3) not null,
  unit_cost           numeric(10,2) not null
);

-- ============================================================
-- INDEXES (for fast lookups on common queries)
-- ============================================================

create index on products (business_id);
create index on products (category_id);
create index on product_variants (product_id);
create index on transactions (location_id);
create index on transactions (created_at);
create index on transaction_line_items (transaction_id);
create index on inventory_items (business_id);
create index on staff (business_id);

-- ============================================================
-- UPDATED_AT TRIGGER (auto-updates the updated_at column)
-- ============================================================

create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_businesses_updated_at
  before update on businesses
  for each row execute function update_updated_at();

create trigger trg_products_updated_at
  before update on products
  for each row execute function update_updated_at();

create trigger trg_inventory_updated_at
  before update on inventory_items
  for each row execute function update_updated_at();

create trigger trg_purchase_orders_updated_at
  before update on purchase_orders
  for each row execute function update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- Businesses are fully isolated — users can only see their own data
-- ============================================================

alter table businesses             enable row level security;
alter table locations              enable row level security;
alter table user_profiles          enable row level security;
alter table user_business_access   enable row level security;
alter table categories             enable row level security;
alter table products               enable row level security;
alter table product_variants       enable row level security;
alter table product_barcodes       enable row level security;
alter table modifier_groups        enable row level security;
alter table modifier_options       enable row level security;
alter table roles                  enable row level security;
alter table staff                  enable row level security;
alter table transactions           enable row level security;
alter table transaction_line_items enable row level security;
alter table suppliers              enable row level security;
alter table inventory_items        enable row level security;
alter table product_recipes        enable row level security;
alter table reorder_rules          enable row level security;
alter table purchase_orders        enable row level security;
alter table purchase_order_items   enable row level security;

-- Helper function: returns all business IDs the current user can access
create or replace function my_business_ids()
returns setof uuid as $$
  select business_id from user_business_access where user_id = auth.uid();
$$ language sql security definer stable;

-- Businesses: only show businesses the user has access to
create policy "users can view their businesses"
  on businesses for select using (id in (select my_business_ids()));

create policy "owners can update their business"
  on businesses for update using (
    id in (select business_id from user_business_access where user_id = auth.uid() and role = 'owner')
  );

-- Locations
create policy "users can view locations"
  on locations for select using (business_id in (select my_business_ids()));

create policy "managers can manage locations"
  on locations for all using (
    business_id in (
      select business_id from user_business_access
      where user_id = auth.uid() and role in ('owner', 'manager')
    )
  );

-- User profiles
create policy "users can view and update own profile"
  on user_profiles for all using (id = auth.uid());

-- User business access
create policy "users can view their own access"
  on user_business_access for select using (user_id = auth.uid());

-- Categories, products, variants, modifiers
create policy "users can view categories"
  on categories for select using (business_id in (select my_business_ids()));
create policy "managers can manage categories"
  on categories for all using (
    business_id in (select business_id from user_business_access where user_id = auth.uid() and role in ('owner', 'manager'))
  );

create policy "users can view products"
  on products for select using (business_id in (select my_business_ids()));
create policy "managers can manage products"
  on products for all using (
    business_id in (select business_id from user_business_access where user_id = auth.uid() and role in ('owner', 'manager'))
  );

create policy "users can view variants"
  on product_variants for select using (
    product_id in (select id from products where business_id in (select my_business_ids()))
  );
create policy "managers can manage variants"
  on product_variants for all using (
    product_id in (
      select id from products where business_id in (
        select business_id from user_business_access where user_id = auth.uid() and role in ('owner', 'manager')
      )
    )
  );

-- Transactions
create policy "users can view transactions"
  on transactions for select using (
    location_id in (select id from locations where business_id in (select my_business_ids()))
  );
create policy "managers can manage transactions"
  on transactions for all using (
    location_id in (
      select id from locations where business_id in (
        select business_id from user_business_access where user_id = auth.uid() and role in ('owner', 'manager')
      )
    )
  );

-- Staff
create policy "users can view staff"
  on staff for select using (business_id in (select my_business_ids()));
create policy "managers can manage staff"
  on staff for all using (
    business_id in (select business_id from user_business_access where user_id = auth.uid() and role in ('owner', 'manager'))
  );

-- Suppliers and inventory
create policy "users can view suppliers"
  on suppliers for select using (business_id in (select my_business_ids()));
create policy "managers can manage suppliers"
  on suppliers for all using (
    business_id in (select business_id from user_business_access where user_id = auth.uid() and role in ('owner', 'manager'))
  );

create policy "users can view inventory"
  on inventory_items for select using (business_id in (select my_business_ids()));
create policy "managers can manage inventory"
  on inventory_items for all using (
    business_id in (select business_id from user_business_access where user_id = auth.uid() and role in ('owner', 'manager'))
  );
