const { SlashCommandBuilder } = require("discord.js");
const { emojis } = require("../config.json");
const { emoji, stripIndents } = require("../util");

module.exports = {
  data: new SlashCommandBuilder().setName("kirbpog").setDescription("Poggers."),
  async execute(interaction) {
    return interaction.reply(stripIndents`
      ${emoji(interaction.client, emojis.kirbsucc, "😮")} <:poggers:764300262290358282>
      <:kirbful:757290594618966146>
      <:kirbpog:764299282664521729>
    `);
  },
};
