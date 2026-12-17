# Operations

Railway deploys every push to `main` with the settings in `railway.json`.

## First live check

- [ ] The log shows `Logged in as ...`, then `Custom emojis are ready`
- [ ] `/couple invite` pings the other person, who can accept
- [ ] Both choose the same animal and a name, and the pet appears with its picture
- [ ] Feed and Pet update the panel; a second click reports the cooldown privately
- [ ] Gate, Wardrobe, Quests, Activity and Rename open
- [ ] `.pet` works, and so does mentioning the bot
- [ ] `.dev coins 1000` changes the fund, and `.dev event` starts an event two people can win
- [ ] Leaving sends a direct message, and both can return

## Log messages

| Message | Meaning | Action |
| --- | --- | --- |
| `Missing environment variables` | Not configured | Set them in Railway > Variables |
| `Could not connect to MongoDB` | Wrong URI, or the server refuses the connection | Check the user, `authSource` and the firewall |
| `Could not log in to Discord` | Wrong or reset token | Update `DISCORD_TOKEN` |
| `Message Content Intent is off` | Prefix commands are disabled | Turn it on in the Developer Portal and restart |
| `Could not upload the custom emojis` | Discord refused the upload | Standard emojis are used; the bot retries on the next start |

## Rolling back

v4 uses its own collections, so v3 still finds its old data. Pets raised with v4 are invisible to it.
