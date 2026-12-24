const { EmbedBuilder, SlashCommandBuilder } = require("discord.js");
const { colour } = require("../config.json");
const responses = require("../data/8ball.json");
const { getAuthorData } = require("../util");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("8ball")
    .setDescription("Ask Nira for advice to all of your life's woes.")
    .addStringOption((option) =>
      option.setName("query").setDescription("What do you want to ask Nira?").setMaxLength(1000).setRequired(true),
    ),
  async execute(interaction) {
    let query = interaction.options.getString("query");

    if (!query.endsWith("?")) {
      query = query.concat("?");
    }

    const author = getAuthorData(interaction);
    author.name = `${author.name} asked...`;

    const embed = new EmbedBuilder()
      .setColor(colour)
      .setAuthor(author)
      .setDescription(
        `> **${query}**\n\nNira-chan's magic 8-ball responds: **${
          responses[Math.floor(Math.random() * responses.length)]
        }**`,
      );

    return interaction.reply({ embeds: [embed] });
  },
};
