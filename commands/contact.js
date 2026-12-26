const { EmbedBuilder, SlashCommandBuilder } = require("discord.js");
const { colour, guildId, invite, ownerId, supportChannelId } = require("../config.json");
const { getAuthorData } = require("../util");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("contact")
    .setDescription("Get support in using Nira, and suggest new features."),
  async execute(interaction) {
    // In the home server, point to the support channel. Everywhere else, link to the server
    const home = interaction.guild.id === guildId;
    const where = home ? `ask in <#${supportChannelId}>.` : "**through the support server found below**:";

    const embed = new EmbedBuilder()
      .setColor(colour)
      .setAuthor(getAuthorData(interaction))
      .setTitle("Support")
      .setDescription(
        `Need support in using <@!${
          interaction.client.user.id
        }>?\nContact <@!${ownerId}> through DMs, or ${where}`,
      )
      .setThumbnail(interaction.client.user.displayAvatarURL());

    if (!home) embed.addFields({ name: "Discord Server", value: `[Link](https://discord.gg/${invite})` });

    return interaction.reply({ embeds: [embed] });
  },
};
