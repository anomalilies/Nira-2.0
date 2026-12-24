const { EmbedBuilder, SlashCommandBuilder } = require("discord.js");
const { colour, invite, ownerId } = require("../config.json");
const { getAuthorData } = require("../util");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("contact")
    .setDescription("Get support in using Nira, and suggest new features."),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(colour)
      .setAuthor(getAuthorData(interaction))
      .setTitle("Support")
      .setDescription(
        `Need support in using <@!${
          interaction.client.user.id
        }>?\nContact <@!${ownerId}> through DMs, or **through the support server found below**:`,
      )
      .addFields({ name: "Discord Server", value: `[Link](https://discord.gg/${invite})` })
      .setThumbnail(interaction.client.user.displayAvatarURL());

    return interaction.reply({ embeds: [embed] });
  },
};
