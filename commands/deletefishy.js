const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, MessageFlags, SlashCommandBuilder } = require("discord.js");
const { colour } = require("../config.json");
const db = require("../db");
const { getAuthorData } = require("../util");

module.exports = {
  needsDatabase: true,
  anywhere: true,
  data: new SlashCommandBuilder().setName("deletefishy").setDescription("Delete your fishing data."),
  async execute(interaction) {
    const embed = new EmbedBuilder().setColor(colour).setAuthor(getAuthorData(interaction));

    if (!(await db.getStats(interaction.user.id))) {
      embed.setTitle("Hold Up!").setDescription("You've never fished before!");
      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("yes").setLabel("Yes").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId("no").setLabel("No").setStyle(ButtonStyle.Secondary),
    );
    embed
      .setTitle("Request Data Deletion")
      .setDescription("Are you sure you'd like to delete your fishy data, including anything you've unlocked for `/dressup`?\nYou won't be able to recover this!");
    const message = await interaction.reply({ embeds: [embed], components: [row], flags: MessageFlags.Ephemeral });

    const click = await message.awaitMessageComponent({ time: 60000 }).catch(() => null);
    if (click?.customId === "yes") {
      await db.deleteStats(interaction.user.id);
      embed.setTitle("Data Deletion Successful").setDescription("To create new data, simply run `/fishy` again!");
    } else {
      embed.setTitle("Cancelled Command").setDescription("No changes made.");
    }
    const result = { embeds: [embed], components: [] };
    return click ? click.update(result) : interaction.editReply(result);
  },
};
