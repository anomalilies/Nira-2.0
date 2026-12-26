const { EmbedBuilder, MessageFlags, SlashCommandBuilder } = require("discord.js");
const { colour } = require("../config.json");
const db = require("../db");
const { getAuthorData } = require("../util");

module.exports = {
  needsDatabase: true,
  anywhere: true,
  data: new SlashCommandBuilder().setName("fishytimer").setDescription("Check when you can next fish."),
  async execute(interaction) {
    const next = db.nextFish(await db.getStats(interaction.user.id));
    const embed = new EmbedBuilder()
      .setColor(colour)
      .setAuthor(getAuthorData(interaction))
      .setTitle(next ? "Hold Up!" : "Good News! ✨")
      .setDescription(next ? `You can fish again <t:${next}:R>.` : "You can fish right now!");
    return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
