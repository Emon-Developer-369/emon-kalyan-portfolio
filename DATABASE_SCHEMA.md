# Database Schema — Supabase PostgreSQL

Schema defined in `supabase/migrations/001_initial_schema.sql` and `supabase/migrations/002_storage_buckets.sql`.

## Tables

### `public.profiles`
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | References `auth.users(id)` on delete cascade |
| `email` | `text` UNIQUE | Admin email |
| `display_name` | `text` | Default `'Emon Kalyan'` |
| `role` | `text` | `'admin'` or `'viewer'` |
| `created_at` | `timestamptz` | Auto-set |
| `updated_at` | `timestamptz` | Auto-updated via trigger |

### `public.contact_messages`
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | `gen_random_uuid()` |
| `name` | `text` | 2–100 trimmed chars |
| `email` | `text` | Valid email, <= 254 chars |
| `subject` | `text` | <= 200 chars |
| `message` | `text` | 10–3000 trimmed chars |
| `read_status` | `boolean` | Default `false` |
| `email_notification_status` | `text` | `'pending' \| 'sent' \| 'failed' \| 'skipped'` |
| `created_at` | `timestamptz` | Indexed descending |
| `updated_at` | `timestamptz` | Auto-updated via trigger |
| `deleted_at` | `timestamptz` | Nullable; used for soft delete |

Realtime is enabled (`replica identity full` + `supabase_realtime` publication).

### `public.notification_logs`
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | `gen_random_uuid()` |
| `message_id` | `uuid` FK | References `contact_messages(id)` on delete cascade |
| `recipient_email` | `text` | Destination address |
| `notification_type` | `text` | `'admin_notification' \| 'visitor_ack'` |
| `provider_message_id` | `text` | Resend email ID if accepted |
| `status` | `text` | `'pending' \| 'sent' \| 'failed' \| 'skipped'` |
| `error_message` | `text` | Provider error if failed (no secrets stored) |
| `created_at` | `timestamptz` | Auto-set |

### `public.site_settings`
| Column | Type | Notes |
|---|---|---|
| `key` | `text` PK | Setting identifier |
| `value` | `jsonb` | Non-secret JSON configuration |
| `is_public` | `boolean` | Public read toggle |
| `updated_at` | `timestamptz` | Auto-updated via trigger |

## Row Level Security (RLS)
- Helper `public.is_admin()` (`security definer`) checks `profiles.role = 'admin'` for `auth.uid()`.
- `contact_messages` and `notification_logs`: **no** anonymous read/update/delete; admin-only access. Public submissions enter exclusively through the `submit-contact` Edge Function.
- `profiles`: users can read/update own non-role fields; admins can read all.
- `site_settings`: public can read `is_public = true`; admins manage all.
