const { MessageFlags, SlashCommandBuilder } = require("discord.js");
const emotes = require("../data/emotes.json");
const { getAuthorData, sendAs } = require("../util");

function uwuify(text) {
  text = text.trim();
  if (!text) return "uwu";

  emotes.forEach((emoteClass) => {
    emoteClass[0].forEach((pattern) => {
      text = text.replace(
        new RegExp(`\\b${pattern}\\b`, "gi"),
        () => emoteClass[1][Math.floor(Math.random() * emoteClass[1].length)],
      );
    });
  });

  text = text.replace(/(?!a?:\w+:\d+>*?)(r|l)(?![^<]*>)/g, "w");
  text = text.replace(/(?!a?:\w+:\d+>*?)(R|L)(?![^<]*>)/g, "W");
  text = text.replace(/(?!a?:\w+:\d+>*?)n([aeiou])(?![^<]*>)/g, "ny$1");
  text = text.replace(/(?!a?:\w+:\d+>*?)N([aeiou])(?![^<]*>)/g, "Ny$1");
  text = text.replace(/(?!a?:\w+:\d+>*?)N([AEIOU])(?![^<]*>)/g, "NY$1");
  text = text.replace(/(?!a?:\w+:\d+>*?)(ove)(?![^<]*>)/g, "uv");
  text = text.replace(/(?!a?:\w+:\d+>*?)(OVE)(?![^<]*>)/g, "UV");

  if (text[0].match(/[a-z]/i)) text = text[0] + "-" + text;
  if (text.at(-1).match(/[a-z]/i)) text = text + "~~";

  return text;
}

module.exports = {
  anywhere: true,
  data: new SlashCommandBuilder()
    .setName("uwu")
    .setDescription("Uwu-ify your message!")
    .addStringOption((option) =>
      option.setName("message").setDescription("What would you like to translate?").setRequired(true).setMaxLength(1000),
    ),
  async execute(interaction) {
    const content = uwuify(interaction.options.getString("message")).slice(0, 2000);
    const { name, iconURL } = getAuthorData(interaction);

    // Webhooks only work in the channels of servers Nira is in. In DMs, threads and other servers, she says it herself
    if (!interaction.inCachedGuild() || !interaction.channel?.fetchWebhooks) return interaction.reply(content);

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    return sendAs(interaction, { content, username: name, avatarURL: iconURL });
  },
};
