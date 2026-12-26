const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  onlyIn: "1246888288191774750", // Maurice
  data: new SlashCommandBuilder().setName("uncle").setDescription("Check when Abrar's uncle is next stealing his bed."),
  async execute(interaction) {
    const days = Math.floor(Math.random() * 12) + 1;
    return interaction.reply(`Abrar's uncle is coming in ${days} day${days > 1 ? "s" : ""}.`);
  },
};
