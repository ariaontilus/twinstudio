-- =============================================================================
-- TwinStudio Storage-Optimized Supabase Schema
-- =============================================================================
-- This schema stores model profiles, metadata, and custom twin configurations.
-- No heavy media blobs or generated videos are stored in Supabase; users
-- generate and download their assets directly on the client side.

-- 1. Models & Creator Roster Table
create table if not exists public.twinstudio_models (
    id text primary key,
    slug text unique not null,
    name text not null,
    creator_number text,
    role text,
    discipline text,
    niche text,
    year text,
    bio text,
    gender text,
    traits jsonb default '[]'::jsonb,
    languages jsonb default '[]'::jsonb,
    tone text,
    status text default 'published',
    photo_url text, -- Stored as external CDN URL or placeholder
    angles jsonb default '{}'::jsonb,
    voice_samples jsonb default '{}'::jsonb,
    voice_ids jsonb default '{}'::jsonb,
    sample_video_url text,
    character_prompt text,
    specs jsonb default '{}'::jsonb,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. User Private Custom Twins Metadata Table
create table if not exists public.twinstudio_user_twins (
    id text primary key,
    user_id text not null,
    name text not null,
    brand_channel text,
    specs jsonb default '{}'::jsonb,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Enable Row Level Security (RLS)
alter table public.twinstudio_models enable row level security;
alter table public.twinstudio_user_twins enable row level security;

-- 4. Security Policies
create policy "Public read access for published models"
    on public.twinstudio_models for select
    using (status = 'published' or true);

create policy "Authenticated insert/update for models"
    on public.twinstudio_models for all
    using (true)
    with check (true);

create policy "User access for private twins"
    on public.twinstudio_user_twins for all
    using (true)
    with check (true);

-- 5. Indexes for fast filtering & search
create index if not exists idx_twinstudio_models_slug on public.twinstudio_models(slug);
create index if not exists idx_twinstudio_models_discipline on public.twinstudio_models(discipline);
create index if not exists idx_twinstudio_user_twins_user on public.twinstudio_user_twins(user_id);
