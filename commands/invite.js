const { SlashCommandBuilder } = require("discord.js");
const { guildId, invite } = require("../config.json");

module.exports = {
  data: new SlashCommandBuilder().setName("invite").setDescription("Get the invite link to Nira's home server."),
  async execute(interaction) {
    return interaction.reply(`https://discord.gg/${interaction.client.guilds.cache.get(guildId)?.vanityURLCode ?? invite}`);
  },
};
