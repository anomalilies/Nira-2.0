const { EmbedBuilder, SlashCommandBuilder } = require("discord.js");
const { colour, emojis } = require("../config.json");
const { emoji, getAuthorData, oneLine } = require("../util");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("dearmrf")
    .setDescription("Write your own personal letter to Mr. F.")
    .addStringOption((option) => option.setName("message").setDescription("Your message to Mr. F.").setMaxLength(1024).setRequired(true)),

  async execute(interaction) {
    const message = interaction.options.getString("message");

    const author = getAuthorData(interaction);
    const embed = new EmbedBuilder()
      .setColor(colour)
      .setAuthor(author)
      .addFields(
        { name: "Dear Mr. F,", value: message },
        {
          name: "Your Response",
          value: oneLine`Mr. F, I have no idea what **${author.name}** is saying, but something 
          tells me you best pay really close attention! ${emoji(interaction.client, emojis.wince, "😬")}`,
        },
      );

    return interaction.reply({ embeds: [embed] });
  },
};
