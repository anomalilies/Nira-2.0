const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder().setName("repo").setDescription("Get the link to Nira-chan's GitHub repository."),
  async execute(interaction) {
    return interaction.reply("https://github.com/anomalilies/Nira-chan");
  },
};
