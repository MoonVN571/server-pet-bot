# Operations

Railway deploys every push to `main` with the settings in `railway.json`.

## First live check

- [ ] The log shows `Logged in as ...` and no emoji upload error
- [ ] `/setup`, `/adopt` and `/pet` work, and the card shows the picture
- [ ] Feed and Pet buttons update the card; a second click reports the cooldown
- [ ] `/event` posts an event and the button completes it
- [ ] Switching to personal mode and back keeps the shared pet
- [ ] Commands appear in Vietnamese for a Vietnamese Discord client

## When something breaks

| Log message | Meaning | Action |
| --- | --- | --- |
| `Missing environment variables` | Not configured | Set them in Railway > Variables |
| `Could not connect to MongoDB` | Wrong URI, or the server refuses the connection | Check the user, `authSource` and the firewall |
| `Could not log in to Discord` | Wrong or reset token | Update `DISCORD_TOKEN` |
| `Could not rename the channel` | Missing Manage Channels | Grant it in the pet channel |
| `Could not upload the custom emojis` | Discord refused the upload | The bot keeps working with standard emojis and retries on the next start |

## Rolling back to v1

v2 moves the settings out of the pet documents, so v1 cannot read migrated data. Back up the database before relying on a rollback.
