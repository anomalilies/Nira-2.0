// Custom emojis only work if the bot is in the server they belong to, so fall back to a plain one
function emoji(client, custom, fallback) {
  const id = custom.match(/:(\d+)>$/)?.[1];
  return !id || client.emojis.cache.has(id) ? custom : fallback;
}

// The name and picture of whoever ran a command, for the top or bottom of an embed
function getAuthorData(interaction) {
  const { member, user } = interaction;
  return {
    name: member?.displayName ?? member?.nick ?? user.displayName, // where Nira isn't a member, there's less to go on
    iconURL: (member?.displayAvatarURL ? member : user).displayAvatarURL(),
  };
}

function getFooterData(interaction) {
  const { name, iconURL } = getAuthorData(interaction);
  return { text: name, iconURL };
}

const join = (strings, values) => strings.reduce((out, s, i) => out + values[i - 1] + s);
const stripIndents = (s, ...v) => join(s, v).replace(/^[^\S\n]+/gm, "").trim();
const oneLine = (s, ...v) => join(s, v).replace(/\s*\n\s*/g, " ").trim();

// Post as someone else (their name and picture) through a webhook. Needs Manage Webhooks
async function sendAs(interaction, { content, username, avatarURL }) {
  const { channel, client } = interaction;
  if (!channel?.fetchWebhooks) return interaction.editReply(content); // threads can't have their own webhooks

  try {
    const webhooks = await channel.fetchWebhooks();
    const webhook =
      webhooks.find((w) => w.token && w.owner?.id === client.user.id) ??
      (await channel.createWebhook({ name: client.user.username }));
    await webhook.send({ content, username, avatarURL, allowedMentions: { parse: [] } });
  } catch (error) {
    console.error("Webhook message failed:", error.message);
    return interaction.editReply("I couldn't post that. I need the Manage Webhooks permission in this channel.");
  }
  await interaction.deleteReply();
}

module.exports = { emoji, getAuthorData, getFooterData, oneLine, sendAs, stripIndents };
