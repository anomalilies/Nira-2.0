const { EmbedBuilder, SlashCommandBuilder } = require("discord.js");
const { colour, emojis } = require("../config.json");
const breadpuns = require("../data/breadpuns.json");
const { getAuthorData } = require("../util");

module.exports = {
  data: new SlashCommandBuilder().setName("breadpun").setDescription("Are you... Bready?"),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(colour)
      .setTitle("The Mighty Loaf says...")
      .setAuthor(getAuthorData(interaction))
      .setDescription(breadpuns[Math.floor(Math.random() * breadpuns.length)])
      .setThumbnail("https://cdn.discordapp.com/emojis/816811190034235423.png");
    return interaction.reply({ embeds: [embed] });
  },
};
