const { EmbedBuilder, SlashCommandBuilder } = require("discord.js");
const { colour } = require("../config.json");
const { getAuthorData } = require("../util");

module.exports = {
  data: new SlashCommandBuilder().setName("donate").setDescription("Find out how to donate to ZUTOMAYO ZONE!"),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(colour)
      .setAuthor(getAuthorData(interaction))
      .setTitle("Donate")
      .setDescription(
        `If you'd like to support the ZONE by finanically funding giveaways, **check out our __[Ko-fi](https://ko-fi.com/uniguri)__**!`,
      );

    return interaction.reply({ embeds: [embed] });
  },
};
