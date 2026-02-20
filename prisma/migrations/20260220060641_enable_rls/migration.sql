-- Enable Row Level Security (RLS)
alter table public.locations enable row level security;
alter table public.events enable row level security;
alter table public.seats enable row level security;

-- Create policies
create policy "Public read access" on public.locations for select using (true);
create policy "Public read access" on public.events for select using (true);
create policy "Public read access" on public.seats for select using (true);