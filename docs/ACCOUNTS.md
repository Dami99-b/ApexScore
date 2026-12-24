# Turning accounts on

The app works without accounts: when the login server can't be reached, the sign-in page says so and offers the demo. To bring real accounts back, you need a running Supabase project.

Check the current one first. Any JSON reply means it is up:

```bash
curl "$VITE_SUPABASE_URL/auth/v1/settings" -H "apikey: $VITE_SUPABASE_PUBLISHABLE_KEY"
```

## 1. The project

- **Paused project:** open it in its dashboard and resume it. The URL, key and accounts stay the same, so go to step 2.
- **New project:** create one at [supabase.com](https://supabase.com/dashboard), then:
  1. Run the files in `supabase/migrations` in order, in the SQL editor or with `supabase db push`.
  2. Put the new project's URL and publishable key in `.env`, set `project_id` in `supabase/config.toml`, and push.

If the project was resumed, run the newest migration too. It adds the trigger that creates a profile for each new account, and running it twice does no harm.

## 2. Where links may return

Under **Authentication → URL Configuration**:

| Setting | Value |
|---|---|
| Site URL | `https://apexscore.vercel.app` |
| Redirect URLs | `https://apexscore.vercel.app/**` and `http://localhost:8080/**` |

Without these, Google sign-in and password reset links go to the wrong place.

## 3. Google sign-in

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create an OAuth client of type **Web application**. A deleted client can be restored there for 30 days.
2. Set its authorized redirect URI to `https://<project-ref>.supabase.co/auth/v1/callback`.
3. In Supabase, open **Authentication → Sign In / Providers → Google**, paste the client ID and secret, and switch it on.

Keep the client secret in Supabase only. It never belongs in this repository.

The Google button appears by itself once the provider is on, because the sign-in page asks the login server which methods are enabled. If Google shows `Error 401: deleted_client`, the client ID in Supabase belongs to a client that no longer exists.
