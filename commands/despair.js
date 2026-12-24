const { SlashCommandBuilder } = require("discord.js");
const { emojis } = require("../config.json");
const { emoji } = require("../util");

module.exports = {
  data: new SlashCommandBuilder().setName("despair").setDescription("Express despair the Nira way."),
  async execute(interaction) {
    const responses = [
      "Fuck Typescript; All my homies hate Typescript.",
      "Why are we still here? Just to suffer?",
      "Aaaa, the tape is rewinding so fast!",
    ];

    return interaction.reply(responses[Math.floor(Math.random() * responses.length)].concat(` ${emoji(interaction.client, emojis.despair, "😩")}`));
  },
};
