const { EmbedBuilder, SlashCommandBuilder } = require("discord.js");
const { colour } = require("../config.json");
const riddles = require("../data/riddles.json");
const { getAuthorData } = require("../util");

module.exports = {
  data: new SlashCommandBuilder().setName("riddle").setDescription("Really lousy riddles."),

  async execute(interaction) {
    const i = Math.floor(Math.random() * riddles.length);

    const embed = new EmbedBuilder()
      .setColor(colour)
      .setAuthor(getAuthorData(interaction))
      .setDescription(riddles[i].riddle)
      .addFields({
        name: "Answer",
        value: `||${riddles[i].answer}||`,
      });

    return interaction.reply({ embeds: [embed] });
  },
};
