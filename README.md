# Remix of Pixel-Perfect Screenshot

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://streetwise-contact-finder.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/526189c5-c427-4198-a5e8-e541b5941f8c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Discord approvals for agent email drafts

From the Lead Finder, **Avvia agenti** scans the selected province across all towns and categories using the existing free PagineGialle and OpenStreetMap sources. It handles up to 20 new leads whose listings do not show a website per run, uses the existing capped email lookup, creates missing preview copy on this explicit click, checks the preview at mobile and desktop widths, and can switch that lead to another sector design when it detects horizontal overflow. It then prepares email drafts and posts them to the CRM queue and the configured Discord channel. It never sends an email without an individual approval.

Preview QA is deliberately measurable (missing preview content, missing viewport/headline, and horizontal overflow); it is not an AI judgment of visual taste or an independent fact-check of every generated sentence. Existing/manual design choices are not overwritten.

Configure these server-side environment variables (never expose them in browser code):

- `DISCORD_BOT_TOKEN`: bot token with permission to send messages in the approval channel.
- `DISCORD_APPLICATION_ID` and `DISCORD_PUBLIC_KEY`: values from the Discord Developer Portal.
- `DISCORD_APPROVAL_CHANNEL_ID`: private channel where drafts are posted.
- `DISCORD_CRM_USER_ID`: Supabase user UUID allowed to receive and approve drafts.
- `DISCORD_APPROVAL_USER_ID`: Discord user ID allowed to use the buttons.

Set the application's **Interactions Endpoint URL** to `https://<app-host>/api/public/discord/interactions`, apply migration `0013_discord_agent_approvals`, and install the bot in the server containing the private channel. The endpoint verifies Discord's Ed25519 signatures; approvals are restricted to the configured Discord user, CRM user, channel, and original pending message.
