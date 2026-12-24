const { MessageFlags, SlashCommandBuilder } = require("discord.js");
const { emojis } = require("../config.json");

module.exports = {
  data: new SlashCommandBuilder().setName("stabstabstab").setDescription(emojis.fencing),
  async execute(interaction) {
    return interaction.reply({ content: `pokepokepoke ${emojis.fencing}`, flags: MessageFlags.Ephemeral });
  },
};
