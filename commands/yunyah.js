const { MessageFlags, SlashCommandBuilder } = require("discord.js");
const yunyah = require("../data/yunyah.json");
const { sendAs } = require("../util");

module.exports = {
  data: new SlashCommandBuilder().setName("yunyah").setDescription("is unigory part of zutto mayonaka cinama universe"),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    return sendAs(interaction, {
      content: yunyah[Math.floor(Math.random() * yunyah.length)],
      username: "yunyah",
      avatarURL: interaction.client.user.defaultAvatarURL,
    });
  },
};
