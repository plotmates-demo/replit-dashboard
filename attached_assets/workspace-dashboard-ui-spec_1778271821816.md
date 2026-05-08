# Workspace Dashboard UI Spec (PM Style)

## Product context

This dashboard is the first real internal analytics / operations surface for `workspace.plotmates.com`.

It is not a generic admin page. It should feel like a premium internal product for Plotmates: elegant, fast to scan, visually polished, and genuinely insightful.

The audience is a small number of authenticated and authorized internal users. The goal is to help them quickly understand search activity, usage patterns, and overall product health.

## Product goal

Create a first internal “health dashboard” for Plotmates search activity.

The experience should combine:
- operational usefulness
- clean analytics
- premium UI quality
- a sense of delight when first opened

Think “observability dashboard meets startup product quality”, not “boring backend admin panel”.

## Security / access constraints

This workspace app is only accessible to:
- authenticated users
- who are also explicitly authorized through `ALLOWED_ADMINS`

All existing security boundaries must remain intact.

The backend API token must remain server-side only and must never be exposed to end users.

## Data source

Use the attached workspace searches API spec.

You may compute lightweight derived metrics in the workspace app from the fetched API data. Do not require additional backend endpoints for v1 unless absolutely necessary.

## Default behavior

### Default time range
When the dashboard loads, default to:
- last 24 hours

### Time controls
Allow the user to switch to other useful ranges, for example:
- last 24h
- last 7d
- today
- yesterday
- custom range (if easy)

## Information architecture

The dashboard should have four main layers.

### 1. Top summary / KPI layer
At the top of the page, show a compact but visually strong summary of the selected period.

Recommended primary KPIs:
- unique users
- total searches
- unique searched addresses
- cache hit rate

Optional additional KPIs if useful:
- force refresh count
- repeated-search count
- average searches per user

These should feel polished and premium — not like raw metric labels.

### 2. Activity / trend layer
Below the KPI layer, show one or two visualizations that help users understand behavior over time.

Recommended options:
- searches over time (hourly/daily depending on range)
- unique users over time
- cache-hit vs non-cache-hit split over time

This should make it easy to spot bursts, quiet periods, and overall usage patterns.

### 3. Insight / highlights layer
Include a section that surfaces interesting patterns from the selected period.

Possible examples:
- most active users
- most searched addresses
- addresses searched repeatedly
- users who searched multiple different parcels
- unusual spikes in activity
- high force-refresh behavior

This section should feel insightful and “smart”, not gimmicky.

### 4. Search log table
Below the summary sections, show the full list of searches for the selected period.

This table should be:
- clean
- easy to scan
- filterable
- visually aligned with the rest of the dashboard

Recommended columns:
- timestamp
- user email
- address
- cache hit
- force refresh
- job id

## Filtering

Support the filters that are available in the API.

At minimum, support:
- time range
- email
- address
- pagination controls

Filtering should feel smooth and coherent with the dashboard experience.

## Interaction ideas

If practical, include small high-value interactions such as:
- clicking a user to filter the dashboard to that user
- clicking an address to filter to that address
- quick preset date-range chips/buttons
- hovering charts/cards to reveal richer detail

Do not overcomplicate v1, but do add a few touches that make the dashboard feel exploratory and alive.

## Design direction

The dashboard should stay aligned with the Plotmates design language already established in the workspace app.

Desired qualities:
- premium
- calm
- modern
- minimal
- polished
- data-rich without feeling cluttered

Avoid:
- enterprise ugliness
- dense raw tables as the primary experience
- excessive chart junk
- overly dark / hacker-style admin aesthetics unless it genuinely fits the Plotmates brand

## Visual tone

The user should feel something like:
- “this is a serious internal tool”
- “this product is thoughtful and high quality”
- “I can learn something immediately from this screen”

## Practical v1 guidance

For v1, it is better to do a few things very well than to build a crowded analytics wall.

Recommended v1 composition:
- one strong KPI row
- one strong trend chart area
- one insight/highlights section
- one polished searchable log table

## Extensibility

Structure the dashboard so it can later grow into:
- deeper user analytics
- search quality monitoring
- address/city/canton aggregations
- operational debugging tools
- exports or saved views

The first version should already feel like a foundation for a serious internal product.

## Success criteria

This dashboard is successful if:
- it is immediately understandable
- it feels polished enough to impress an internal stakeholder on first open
- it helps answer “how healthy is product activity?” in seconds
- it makes raw search logs feel useful and navigable
- it creates excitement for what the workspace product can become next
