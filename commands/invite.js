const { SlashCommandBuilder } = require("discord.js");
const { invite } = require("../config.json");

module.exports = {
  homeOnly: true,
  data: new SlashCommandBuilder().setName("invite").setDescription("Get the invite link to this server."),
  async execute(interaction) {
    return interaction.reply(`https://discord.gg/${interaction.guild.vanityURLCode ?? invite}`);
  },
};
