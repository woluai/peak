# Peak — Social Plan

Draft, 2026-12-21. The accounts, database and privacy rules behind the social screens: the Following feed, posts,
sharing, profiles and people. Signing in (§2) is built but not live; nothing else here is. The screens are the picked mocks in
`src/mocks/screens/socialfeed.tsx` and `socialpeople.tsx`.

Ground rules:

- **Peak works fully without an account.** Social is something you turn on.
- **"Only me" means it never leaves the device.** The server holds only what someone chose to share.
- **What you see in the share preview is exactly what is sent.** Nothing is uploaded that the preview doesn't show.
- **No rankings** (SPEC Decision #9). No friends league, no "faster than", no percentiles or Peak Score in a post.
  The feed is newest first.

## 1. Where it runs

The server side goes in **unified-api**, as a new `src/modules/peak`, with tables in **unified-db**. base-api is not
used: its account routes moved into unified-api (`src/account`) in December 2026.

`src/account/shares` already solves half of this and is the pattern to copy: access checked on every load, reports,
operator takedown, and people search with a daily limit that survives restarts.

Signing in is Peak's only account traffic today. It sends nothing from the log.

## 2. Accounts

**People log in with their Wolu account, on Wolu's own login screen inside Peak.** One button in Settings, "Log in with
Wolu", opens a copy of the phone app's screen: email, password, or a new account with a link to confirm it.

The password goes straight to Wolu and isn't kept. Wolu answers with a full account session, which can create API keys
and change the plan. So Peak swaps it at once for a token issued to Peak (OAuth with PKCE), which can't, and ends the
full session. Other devices stay signed in.

Under it are two ways that need no password in Peak. Both give the same token issued to Peak, and never a full session:

- **Sign in with browser** opens Wolu's website, which asks before it lets Peak in. On an iPhone that's a sheet over the
  app, with Safari's saved logins.
- **Sign in with QR code** shows a code for a phone that's signed in to Wolu. That phone names Peak and asks. On an
  iPhone it takes a second phone.

Typing a Wolu password into an app is fine here because Peak is Wolu's own. Apps by other people should offer only
these two: `signInWithBrowser` and `signInWithQr` in uni-sdk. Peak has its own copy of both, because uni-sdk would run in
the page, which never gets a token.

What it took (built 2026-12-26, how to run it is in the README):

| Where | Change |
|---|---|
| unified-db | `20261226210000_oauth_peak_client.sql`: one `oauth_clients` row, id `peak`. Its first return address is only part of the exchange, and nothing is sent there; the browser comes back to the second |
| unified-db, unified-api | `20261227120000_qr_login_apps.sql` and `account/qrLogin`: an app may ask for a QR code, and gets a token for itself |
| Peak | `src/components/WoluLogin.tsx`: the screen, with its own colours and font. It's a copy of `apps/mobile/src/pages/AuthPage.vue` in UnifiedApp, so change both together |
| Peak | `src-tauri/plugins/wolu-account`: logs in, swaps the session, refreshes one call at a time (refresh tokens rotate, and reusing an old one signs the person out). Tokens stay in the system keychain and never reach the page |
| unified-api | `modules/usage`: Peak counts as one of Wolu's own apps, so it may read the plan's whole use. Any other app sees only its own |

**To go live:** unified-api deployed first, then the migration on production. Without the migration logging in fails after
the password; without the deploy the plan always reads $0.00 used. For the iPhone to offer a saved
wolu.ai password by itself, wolu.ai's `apple-app-site-association` has to list Peak and Peak needs the matching entitlement.

Known limit: Wolu tokens have no scopes. A stolen Peak token could also spend the person's AI allowance and reach
their other Wolu data under `/api/v1`. That is why the keychain matters, and why signing out revokes the token.

**Turning on social** is a separate step after signing in. It asks for:

- a name (filled in with the first name only) and a handle (3–20 letters, digits or `_`)
- an optional "training for" line, blank by default and never filled from a weight goal
- "Can people find you by name?", with neither answer preselected

No photos: profiles use initials, as in the mocks.

**Leaving:**

- **Turn off social** deletes the profile, posts, likes, comments, follows and blocks at once. Workouts on the device stay.
- **Delete account** doesn't exist anywhere in Wolu yet. Apple requires it inside any app that lets people create an
  account (guideline 5.1.1(v)), so it must exist before Peak goes to the App Store. Peak lets people create one now. It belongs in unified-api for all
  of Wolu. The Peak tables below already delete themselves with the account.

Sign in with Apple is not needed: guideline 4.8 exempts apps that use only the company's own accounts.

## 3. What a post contains

A post is a small copy built on the device, field by field. A stored `Session` is **never** sent, because it carries
bodyweight, height, body composition and private notes. The server refuses any field it doesn't know. Numbers go in kg, km and minutes, and
each reader sees their own units. The title and caption are the only free text.

```ts
type PostSnapshot = {
  v: 1;
  type: "Gym" | "Cardio" | "Sport" | "Mobility";
  title: string;                                   // up to 80 characters
  minutes: number | null;
  cardio?: { noun: string; km: number | null; secPerKm: number | null };
  lifts?: { exerciseId: string; name: string; bodyweight: boolean; sets: { kg: number | null; reps: number }[] }[];
  volumeKg?: number;                               // weighted lifts only
  best?: Best;                                     // the ★ line, as numbers: engine/feed.ts, plus "added weight"
  earlier?: { km: number | null; min: number }[];  // bars for past runs, only ones already shared
};
```

| Never sent | Why |
|---|---|
| Bodyweight, height, age, body fat | Private, and stored inside every session |
| Peak Score, percentiles, goals, plan, sleep, food | Private; percentiles also turn posts into a ranking |
| Notes, effort ratings, rest times, heart rate | Notes are private; heart rate is health data |
| Start time and place | Shows when someone is away from home. Posts show the day |
| Peak's own ids for workouts, sets and routines | They contain the time they were made. A shared workout gets a new random id |

**Bodyweight can leak through sums, so three numbers change in a post.** For pull-ups, dips and similar,
`sessionDetail.ts` adds bodyweight into the volume, the estimated 1RM and the muscle split. Anyone who knows the reps
could work the weight back out. So in a post:

- volume counts weighted lifts only
- a best on a bodyweight lift reads as added weight and reps ("+20 kg × 5"), never an estimated 1RM
- muscle shares are not sent; the follower's app draws the body map from the sets

Last session's set outlines appear only if that earlier workout was shared too. The one exception to "nothing from an
unshared workout" is the "up from 12.0 km" part of a best, and the preview shows it.

**A recorded run has a route now** (`src/data/runs.ts`), and it stays on the phone. Before a post carries one, the start
and end are cut off **on the device before upload**, so the server never holds them. That cut isn't written yet. A run
logged by hand has no route and leads with distance and pace, then the past-runs bars.

**Save as routine** copies the exercises, sets and rep counts into the reader's own routines, on their device.
Weights are left out and start from the reader's numbers. The author isn't told.

## 4. Who can see what

| | You | Approved follower | Any other Peak member | Not signed in |
|---|---|---|---|---|
| Workout kept as Only me | on your device | – | – | – |
| Post, likes, comments | yes | yes | – | – |
| Weekly bars, bests, workout list | yes | yes, from shared posts only | – | – |
| Follower and following counts | yes | yes | – | – |
| Who follows you | yes | – | – | – |
| Name, handle, "training for" | yes | yes | if you're findable, or they have your link | name only, on your invite page |

The weekly bars count shared workouts only and say so. Counting private ones would reveal them.

- **Following needs approval, always**, including through an invite link, since links get forwarded. Declining is
  silent: the other person keeps seeing "Requested".
- **When a follow ends, access ends on the next request**, and that person's likes and comments on your posts are
  deleted. This is the same whether they unfollow, you remove them, or someone blocks.
- **Blocking is silent and works both ways.** Each looks like they don't exist to the other, including in comments
  on a mutual friend's post.
- **You can delete** your own comments, and any comment on your own post.
- **Going back to Only me** deletes the post from the server with its likes and comments, after a confirmation.
- **Editing or deleting a workout** updates or deletes its post, and only its own: a best on another post stays as it
  was when shared. If the phone is offline, the change waits and
  retries, and the post shows "Removing…" until the server confirms.
- **Search** matches name or handle for findable people only, never email, so nobody can test whether an address
  has an account.

## 5. Database

Seven tables. No client reads them directly: row security is on with no policies, and all access goes through
unified-api. There is no audience column, because a private workout is never uploaded.

```sql
CREATE TABLE public.peak_profiles (
  user_id      uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  handle       text NOT NULL UNIQUE CHECK (handle ~ '^[a-z0-9_]{3,20}$'),
  name         text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 40),
  training     text CHECK (length(training) <= 60),
  findable     boolean NOT NULL,            -- asked at setup, so no default
  invite_code  text NOT NULL UNIQUE CHECK (invite_code ~ '^[A-Za-z0-9]{16}$'),
  suspended_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.peak_follows (
  follower_id uuid NOT NULL REFERENCES public.peak_profiles(user_id) ON DELETE CASCADE,
  author_id   uuid NOT NULL REFERENCES public.peak_profiles(user_id) ON DELETE CASCADE,
  status      text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'accepted', 'declined')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, author_id),
  CHECK (follower_id <> author_id)
);
CREATE INDEX peak_follows_author_idx ON public.peak_follows (author_id, status);

CREATE TABLE public.peak_blocks (
  blocker_id uuid NOT NULL REFERENCES public.peak_profiles(user_id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.peak_profiles(user_id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
CREATE INDEX peak_blocks_blocked_idx ON public.peak_blocks (blocked_id);

CREATE TABLE public.peak_posts (
  id          uuid PRIMARY KEY,             -- random, made on the device; never the workout's own id
  author_id   uuid NOT NULL REFERENCES public.peak_profiles(user_id) ON DELETE CASCADE,
  workout_day date NOT NULL,
  caption     text CHECK (length(caption) <= 500),
  snapshot    jsonb NOT NULL CHECK (octet_length(snapshot::text) <= 32768),
  removed_at  timestamptz,                  -- operator takedown; posting again doesn't undo it
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX peak_posts_author_idx ON public.peak_posts (author_id, created_at DESC, id DESC);

CREATE TABLE public.peak_likes (
  post_id    uuid NOT NULL REFERENCES public.peak_posts(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES public.peak_profiles(user_id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
CREATE INDEX peak_likes_user_idx ON public.peak_likes (user_id);

CREATE TABLE public.peak_comments (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    uuid NOT NULL REFERENCES public.peak_posts(id) ON DELETE CASCADE,
  author_id  uuid NOT NULL REFERENCES public.peak_profiles(user_id) ON DELETE CASCADE,
  body       text NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 500),
  removed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX peak_comments_post_idx ON public.peak_comments (post_id, created_at);
CREATE INDEX peak_comments_author_idx ON public.peak_comments (author_id);

-- Keeps a copy of what was reported, so deleting the original doesn't erase the evidence.
CREATE TABLE public.peak_reports (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid REFERENCES public.peak_profiles(user_id) ON DELETE SET NULL,
  reported_id uuid REFERENCES public.peak_profiles(user_id) ON DELETE SET NULL,
  kind        text NOT NULL CHECK (kind IN ('post', 'comment', 'profile')),
  target_id   uuid NOT NULL,
  reason      text NOT NULL CHECK (length(reason) BETWEEN 1 AND 1000),
  content     jsonb NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
CREATE INDEX peak_reports_open_idx ON public.peak_reports (created_at) WHERE resolved_at IS NULL;

CREATE FUNCTION public.peak_blocked(a uuid, b uuid) RETURNS boolean
LANGUAGE sql STABLE SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM peak_blocks
                 WHERE (blocker_id = a AND blocked_id = b) OR (blocker_id = b AND blocked_id = a));
$$;

-- THE access rule. Every post read, like and comment goes through it.
CREATE FUNCTION public.peak_can_see(p_viewer uuid, p_author uuid) RETURNS boolean
LANGUAGE sql STABLE SET search_path = public, pg_temp AS $$
  SELECT coalesce(p_viewer = p_author, false) OR (
    (SELECT count(*) = 2 FROM peak_profiles
     WHERE user_id IN (p_viewer, p_author) AND suspended_at IS NULL)
    AND EXISTS (SELECT 1 FROM peak_follows
                WHERE follower_id = p_viewer AND author_id = p_author AND status = 'accepted')
    AND NOT peak_blocked(p_viewer, p_author));
$$;

-- One post list: the Following feed, or one person's posts when p_author is given.
CREATE FUNCTION public.peak_feed(p_viewer uuid, p_author uuid, p_before timestamptz, p_before_id uuid, p_limit integer)
RETURNS SETOF public.peak_posts
LANGUAGE sql STABLE SET search_path = public, pg_temp AS $$
  SELECT p.* FROM peak_posts p
  WHERE p.author_id IN (SELECT author_id FROM peak_follows WHERE follower_id = p_viewer AND status = 'accepted'
                        UNION SELECT p_viewer)
    AND (p_author IS NULL OR p.author_id = p_author)
    AND peak_can_see(p_viewer, p.author_id)
    AND p.removed_at IS NULL
    AND (p_before IS NULL OR (p.created_at, p.id) < (p_before, p_before_id))
  ORDER BY p.created_at DESC, p.id DESC
  LIMIT least(greatest(p_limit, 1), 50);
$$;

-- However a follow ends (unfollow, removal, block, leaving), the likes and comments go with it.
-- SECURITY DEFINER, or deleting an account from a role without rights on these tables fails.
CREATE FUNCTION public.peak_follow_ended() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  DELETE FROM peak_likes l USING peak_posts p
    WHERE p.id = l.post_id AND p.author_id = OLD.author_id AND l.user_id = OLD.follower_id;
  DELETE FROM peak_comments c USING peak_posts p
    WHERE p.id = c.post_id AND p.author_id = OLD.author_id AND c.author_id = OLD.follower_id;
  RETURN NULL;
END;
$$;
CREATE TRIGGER peak_follow_ended AFTER DELETE ON public.peak_follows
  FOR EACH ROW EXECUTE FUNCTION public.peak_follow_ended();

-- A block ends both follows.
CREATE FUNCTION public.peak_block_added() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  DELETE FROM peak_follows
    WHERE (follower_id = NEW.blocker_id AND author_id = NEW.blocked_id)
       OR (follower_id = NEW.blocked_id AND author_id = NEW.blocker_id);
  RETURN NULL;
END;
$$;
CREATE TRIGGER peak_block_added AFTER INSERT ON public.peak_blocks
  FOR EACH ROW EXECUTE FUNCTION public.peak_block_added();

-- Server only. Supabase opens new tables and functions to clients by default.
DO $$
DECLARE t text; f text;
BEGIN
  FOREACH t IN ARRAY ARRAY['peak_profiles', 'peak_follows', 'peak_blocks', 'peak_posts', 'peak_likes',
                           'peak_comments', 'peak_reports'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO service_role', t);
  END LOOP;
  FOREACH f IN ARRAY ARRAY['peak_blocked(uuid, uuid)', 'peak_can_see(uuid, uuid)',
                           'peak_feed(uuid, uuid, timestamptz, uuid, integer)',
                           'peak_follow_ended()', 'peak_block_added()'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO service_role', f);
  END LOOP;
END $$;
```

This SQL was run on 2026-12-21 in a throwaway Postgres 15 with Supabase's default permissions, against 27 checks:
who can and can't see a post, paging, what unfollowing, blocking, suspension and account deletion remove, and that
clients can't touch any of it. It hasn't been run in unified-db. The migration ships with those checks as a pgTAP test, and the seven tables join the "clients have no access" list
in `tests/client_grants.test.sql`.

## 6. Server

Routes under `/api/v1/peak`, in the usual `index` / `service` / `schema` files:

| Route | Does |
|---|---|
| `GET`, `PUT`, `DELETE /me` | Your profile; turn social on, edit it, turn it off |
| `POST /me/invite-code` | Replace the invite link, so the old one stops working |
| `GET /people?q=`, `GET /people/:id`, `GET /invites/:code` | Search, a profile, who an invite is from |
| `PUT`, `DELETE /people/:id/follow` | Ask to follow; unfollow or withdraw |
| `GET /requests`, `PUT /requests/:id`, `DELETE /followers/:id` | See, accept or decline requests; remove a follower |
| `GET /blocks`, `PUT`, `DELETE /blocks/:id` | Blocked people |
| `GET /feed`, `GET /posts/:id`, `GET /people/:id/posts` | Read posts |
| `PUT`, `DELETE /posts/:id` | Share, update or unshare. The device makes the id, so repeating is safe; an id that belongs to someone else is a 404 |
| `PUT`, `DELETE /posts/:id/like` | Like |
| `GET`, `POST /posts/:id/comments`, `DELETE /comments/:id` | Comments |
| `POST /reports` | Report a post, comment or person |
| `/operator/peak/...` | Open reports, dismiss, remove, suspend (operators only) |

Rules every route follows:

1. **Only Peak's own token** (`oauthClientId === "peak"`). API keys, agents and other apps get 403.
2. **The user id comes from the token**, never from the request.
3. **No access looks the same as not found** (404), so nobody can probe for private posts, blocks or suspensions.
4. **Checking and writing are one statement.** A like or comment is inserted only where `peak_can_see` holds, so a
   follow that ends mid-request can't slip one in.
5. **Comments are filtered by reader**: hidden if removed, if the writer is suspended, or if the two have blocked
   each other. Counts use the same filter.
6. **Limits that survive restarts.** The existing limiter counts per server, so it is only a first line. Also count
   rows in the last day: 30 posts, 200 comments. At most 50 follow requests waiting. Search uses the shared daily
   cap (`share_lookup_bump`).
7. **Responses are `private, no-store`**, and post and comment text never goes into logs.
8. **A takedown sticks.** A removed post can't be updated or shared again under its id. Someone suspended who turns social
   off loses their content, but an emptied, suspended profile row stays so they can't simply start over.

## 7. Reports and moderation

Apple requires all four for apps with user posts (guideline 1.2), so they ship with the first version:

- **Filter:** a blocked-word check on names, handles, titles, captions and comments, on the server. Links stay plain text.
- **Report:** on every post, comment, profile and follow request. Reporting a person doesn't need access to their
  posts, because an abusive name in a request has to be reportable. Reporting also offers to block.
- **Block:** from the same menu.
- **Contact:** a published address, shown in Peak's settings.

Reports go to the operator pages. Someone has to read them; Apple asks for "timely responses".

## 8. In Peak

- **`src/social/`**: sign-in, the API client, and `toSnapshot(session)`, the only code that builds a post. The share
  preview draws from its result, using the same card a follower sees.
- **`toSnapshot` gets the most important test:** two copies of a workout that differ only in bodyweight must produce
  identical posts.
- **One saved list** linking each shared workout to its post id, with pending changes retried when back online. Other people's posts are
  never written to disk.
- **Before showing other people's text:** set a content security policy (`tauri.conf.json` has none). The app
  itself loads nothing from outside.
- **Following / You:** You works offline as now. Following, offline, shows what was last loaded or says it needs a
  connection.
- **A dot on Today** when follow requests are waiting. No push notifications yet.

## 9. Build order

0. **Close the old account service.** `unified-base-api` still answers, and its code still lets any app's token
   approve a sign-in for another app. It shares unified-api's database, so that includes a token for Peak.
   unified-api fixed this on 2026-12-03 (`a5e8d18`); the old service never got it.
1. **Database:** the migration above, its test, and the `peak` sign-in row. First settle which dev project is real:
   unified-db's README and Makefile name different ones.
2. **Server:** `modules/peak` with tests, including reports, blocks and the operator routes.
3. **Web:** nothing. Logging in happens inside Peak.
4. **Peak, private side:** sign-in (built), turning social on, `toSnapshot`, the share screen.
5. **Peak, social side:** Following / You, posts and comments, Save as routine, profiles, People.
6. **Friends test it** on desktop or TestFlight.
7. **Before the App Store:** account deletion, contact address, privacy details.

Later, each on its own: push notifications, the invite page on wolu.ai (until then, Copy invite
link copies your handle).

## 10. Needs a decision

| Question | Recommendation |
|---|---|
| Do the first run posts carry a map? | Yes, once the start and end are cut off on the device |
| Who reads reports, and at what address? | You, at a new address just for this, checked daily |
| Minimum age for social? | 16. Peak checks the age already entered, and never sends it |
