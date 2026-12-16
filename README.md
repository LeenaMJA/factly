# Factly

Factly is a responsive social site and an installable Progressive Web App. It uses React, Vinext, a Cloudflare Worker and D1 through Sites. It requires a live connection for content and social actions. The service worker caches only the offline screen and public brand assets.

## First visit

After signup, the interest quiz opens on a first visit to Home. The first step chooses favorite topics. The second chooses which question to answer first. The For you feed alternates between these topics and other discoveries. Following and Popular keep their usual ordering. Open Feed preferences or the account menu to retake the quiz.

Signed-in preferences are private to the account and sync across devices. Skipping saves an empty list. The question itself is only used to lead the current feed. Quiz photo credits are in `public/interests/credits.json`.

## Appearance

On desktop, open **More → Customize** or use the account menu. On a phone, tap the palette. Preview paper color, ink, pattern, reading font, text size, spacing and photo layout. **Save changes** stores these on the signed-in account. Close the editor to discard a preview. **Reset** previews the original look and takes effect after saving. Opening a fact always shows its full photo.

Only the current member receives their settings. The server validates each option against `app/appearance/settings.ts`. Members without saved settings start with ivory paper and poppy ink.

## Accounts and review

The signup page is public. Visitors authenticate with ChatGPT, then choose a display name, a unique handle and an avatar. Existing automatically created profiles require confirmation once and keep their history. Only registered members can load the quiz, shared posts or the social API. The server maps the private Site identity to a random public profile ID. Bookmarks, pending submissions and returned work are private to the member, except that the reviewer can see pending submissions. Comments and bios are unverified community text.

Set the secret environment variable `FACTLY_EDITOR` to the reviewer's authenticated email before publishing. The reviewer visits **More → Review queue** on desktop or **Review queue** in the account menu on mobile, opens the submitted link, verifies authorship, date, evidence and context, and adds a note. Publish only if the source supports the whole claim. Use **Send back** to request changes. People can suggest corrections via the menu on a fact. The reviewer can withdraw a fact and its discussion.

The example posts in `app/facts.json` link to their sources and include the photo credits. The ten fictional starter profiles, reactions and comments in `app/starter.ts` illustrate a populated feed. Portrait credits are in `public/people/credits.json`. DM Sans and Fraunces are self-hosted under the SIL Open Font License. See `public/font-license.txt` and `public/fraunces-license.txt`.

## Local setup

Use Node.js 22.13 or later and npm. From the extracted app directory, run the following once for a fresh checkout. The local database is separate from production.

```sh
npm run install:ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_colossal_epoch.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_nebulous_mac_gargan.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0002_thankful_caretaker.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0003_sudden_james_howlett.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0004_clever_deathstrike.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0005_reading_shelf.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0006_title_discussions.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0007_member_appearance.sql
npm run dev -- --hostname 127.0.0.1
```

The dev server offers simulated ChatGPT sign-in on loopback. For local reviewer tests, put `FACTLY_EDITOR=seedy@sites.test` in an ignored `.dev.vars` file before starting dev. Never use that address for the production reviewer. A production deployment requires Sites' trusted sign-in gateway. The Worker expects the gateway to strip untrusted identity headers and supply the actual signed-in visitor's identity.

Run `npx tsc --noEmit` for type checking. To change the schema, modify `db/schema.ts`, run `npm run db:generate`, and apply only the new migration files in order. Do not replay migrations.

## Sharing and installation

[Factly](https://factly-social.chippersundae2.chatgpt.site) is open for registration. The GitHub repository stores the source separately from the deployed app. An install does not change access permissions. Select **Get the app** from the site navigation for installation instructions.

The current implementation loads the community dataset in one request. For large public audiences, add query pagination, spam controls and moderation staffing before promotion.

## Owner analytics and protection

Open /dashboard or choose Owner dashboard from the account menu. The only administrator is the registered ChatGPT account matching the server secret FACTLY_EDITOR. This is the same person who reviews submissions. Keep this variable restricted to the site owner. The HTML route and the data API authorize independently on the server. Do not grant additional reviewer access through this setting. Anonymous visitors can play a single promotional challenge. The member feed still requires registration.

Append ?via=instagram, ?via=tiktok, ?via=club or ?via=friends to the site link. These optional tags survive sign-in. The dashboard attributes completed signups to the tag carried at registration, without a third-party pixel. It cannot authenticate the origin of copied links or measure ad impressions. Earlier members have no invented registration timestamps. Totals include the owner once registered. Illustrative profiles and sample activity are excluded.

The activity table stores one row per member per UTC date with an opening or a positive action. No text, bookmark targets, IP addresses, identities from the auth gateway or interest selections are copied into analytics. Counts reflect successful likes, saves, comments, reposts, follows and submissions, including actions subsequently undone. The background refresh does not record visits. Last active is the first visible visit of the day or a more recent action. First-day and first-week ratios count people whose respective windows ended within the selected period. Repeat use means saving or commenting on at least two UTC dates within 168 hours of registration.

Writes require same-origin JSON and have an 8 KiB cap. D1 applies per-account minute limits for submissions (3), discussion and correction requests (8 combined), profile settings (10), registrations (8), openings (20) and other social actions (60). A 429 carries Retry-After. Limits are per signed-in identity, not a global traffic firewall. The main feed still loads the community dataset in one request. Monitor Worker limits and paginate the feed before a large acquisition campaign.

## Group trivia

Open /#trivia or use the trophy tab. Create an invite-only group, list a group for other registered players, or use a code or /#invite/CODE link. Players can re-open groups from My groups, including a match in progress. Each group supports 12 members. New players can join between games. Groups marked open appear in the directory for a day after their latest update. Leaving transfers hosting to the next member and removes the departing player’s score. The last departure closes the group.

Hosts choose one of eight topics or Mixed, and Easy, Medium, Hard or Mixed difficulty. A mixed topic round visits five different topics. A mixed difficulty round covers all three levels. Group listings and lobbies show the choices. Rematches keep them and skip the last five questions.

The server picks five questions from the sourced library in `app/trivia/library.json`. Keep IDs stable because active rounds reference them. Each topic and difficulty pair needs at least ten distinct prompts for a full round and a fresh rematch. Options list the correct choice first in the source. Difficulty tags are editorial judgments. The original `questions.json` supports rounds already in progress when group settings launched. Groups without settings default to Mixed for both. The Worker shuffles options and scores one point per correct answer. No answer key goes to the client before all players have answered or the 30-second deadline passes. A versioned conditional update protects concurrent answers. The host advances after the reveal. Another member can advance five seconds after the deadline if necessary. If a lobby is inactive for a minute, a member can start. The latest game replaces the previous one. Owner analytics count submitted answers without copying the choices.

## Books

Open /#books to search by title, author or genre. Each entry in `app/books/catalog.ts` uses a Project Gutenberg ID to link to the edition behind its fact. The bookmark saves a title to My shelf. Each member can set a status of Want to read, Reading or Finished. Only that signed-in member can access their shelf through the app. Book choices and progress stay out of the feed and dashboard. Play book trivia opens /#trivia/new-books with Books selected.

## Discussions

Open /#discuss or choose Discuss on a book. Signed-in members can search discussions, start one about any book or movie and return to their own conversations under Mine. A title and its adaptation have separate discussions. Matching ignores case, apostrophes, extra spaces and common hyphens. Include the year in the title to distinguish film remakes. The prompts in `app/discuss/starters.ts` are editorial suggestions. Only real messages contribute to the counts.

Discussion posts are visible to every registered member and stay separate from reviewed facts and private reading shelves. The current thread refreshes about every five seconds while visible. Signed-in readers can reveal spoiler text. Replies inherit the warning, and previews and alerts omit the hidden text. The owner can review reports under Notifications, dismiss a report or remove the message. Members can delete their own messages. Replies remain after a parent disappears. If the last message disappears, custom titles leave the directory. The dashboard includes discussion posts under comments and reactions under likes.

## Integration tests

Use a disposable local database with all migrations above. Run the built worker on port 8795 with the same persistence path used for those migrations. The tests use local fixture identities.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js dev --config dist/server/wrangler.json --local --persist-to .wrangler/state --ip 127.0.0.1 --inspector-port 0 --port 8795 --var FACTLY_EDITOR:qa-owner@sites.test
```

In a second terminal, run each test from the project folder.

- `node tests/trivia.local.cjs` checks registration, invites, concurrent answers, host transfer and a real 30-second timeout.
- `node tests/settings.local.cjs` plays a full game and rematch for all 36 combinations and checks privacy, scoring, sources, question variety and group discovery.
- `node tests/books.local.cjs` checks sign-in, shelf isolation, validation, status changes and removal.
- `node tests/discussions.local.cjs` checks member access, separate book and movie threads, replies, spoiler handling, likes, notifications and moderation.
- `node tests/appearance.local.cjs` checks defaults, access, persistence, privacy across accounts, invalid choices and reset.
