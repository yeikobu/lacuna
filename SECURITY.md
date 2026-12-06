# Security

Lacuna keeps people's accounts and the words they save, and gives the learner's AI assistant access to them. If
you find a way to get at someone else's data, to act as another user, or to get around the sign-in or an
assistant's access, please tell me privately first.

## How to report

**Don't open a public issue.** Use one of these instead, in Spanish or English:

- GitHub's private reporting: the repository's **Security** tab → **Report a vulnerability**.
- Email: [support@lacuna-app.com](mailto:support@lacuna-app.com).

Include what you found, the steps to reproduce it, and what someone could do with it. Screenshots or a short
script help. I'll confirm I got it within 7 days, keep you up to date, and credit you when it's fixed if you
want.

## Scope

In scope: the service at `lacuna-app.com` (the dashboard, its API, the `/mcp` endpoint assistants connect to, the
sign-in and the page an assistant opens to connect) and the code in this repository.

Out of scope: the assistants themselves (Claude, ChatGPT and others) and their providers' services, Google sign-in itself, the Cloudflare platform, denial of
service or traffic floods, social engineering, and reports from automated scanners with no demonstrated
impact.

## Testing in good faith

- Use only accounts you own. Never read, change or delete other people's data; if you reach some by accident,
  stop and tell me what you saw.
- Don't degrade the service for others: no floods, no automated scans at volume.
- Give me a reasonable time to fix a problem before you talk about it publicly.

I won't take action against research done in good faith that follows these rules.
