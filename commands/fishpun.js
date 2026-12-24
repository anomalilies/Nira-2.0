const { EmbedBuilder, SlashCommandBuilder } = require("discord.js");
const { colour, guildId } = require("../config.json");
const fishpuns = require("../data/fishpuns.json");
const { getAuthorData } = require("../util");

module.exports = {
  data: new SlashCommandBuilder().setName("fishpun").setDescription("Something seems fishy about this command..."),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(colour)
      .setAuthor(getAuthorData(interaction))
      .setTitle("Mr. Fish says...")
      .setDescription(fishpuns[Math.floor(Math.random() * fishpuns.length)])
      .setThumbnail("https://raw.githubusercontent.com/anomalilies/Nira-chan/main/Images/Fishy.jpg");

    if (interaction.guild?.id === guildId) {
      embed.setFooter({ text: "Mr. Fish ≠ Mr. Fis" });
    }

    return interaction.reply({ embeds: [embed] });
  },
};
